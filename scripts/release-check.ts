/**
 * Release Package verification (SYS-34, SYS-37, SYS-38, SYS-40).
 *
 * Every check reads the shipped release files as text and returns readable problems instead of
 * throwing, so the command can report every broken part of the release in one run.
 */

export interface TrackedFile {
  readonly path: string;
  readonly content: string;
}

/** Reads CRLF text the same as LF text, so a Windows checkout is checked the same way. */
function normalizeLineEndings(text: string): string {
  return text.replaceAll('\r\n', '\n');
}

const NODE_24_IMAGE = /^node:24(?:-|$)/;

interface NamedSetting {
  readonly name: string;
  readonly expected: string;
}

interface ExpectedSetting extends NamedSetting {
  readonly pattern: RegExp;
}

const CONTAINER_ENV_SETTINGS: readonly ExpectedSetting[] = [
  { name: 'HOST', expected: '0.0.0.0', pattern: /(?:^|\s)HOST=0\.0\.0\.0(?=\s|$)/m },
  { name: 'PORT', expected: '3000', pattern: /(?:^|\s)PORT=3000(?=\s|$)/m },
  { name: 'DATA_DIR', expected: '/data', pattern: /(?:^|\s)DATA_DIR=\/data(?=\s|$)/m },
];

const COMPOSE_ENV_SETTINGS: readonly NamedSetting[] = [
  { name: 'HOST', expected: '0.0.0.0' },
  { name: 'PORT', expected: '3000' },
  { name: 'DATA_DIR', expected: '/data' },
];

interface HealthCheckSetting {
  readonly name: string;
  readonly expected: string;
  readonly pattern: RegExp;
}

const HEALTH_CHECK_SETTINGS: readonly HealthCheckSetting[] = [
  { name: 'interval', expected: '30s', pattern: /--interval=(\S+)/ },
  { name: 'timeout', expected: '5s', pattern: /--timeout=(\S+)/ },
  { name: 'start period', expected: '10s', pattern: /--start-period=(\S+)/ },
  { name: 'retries', expected: '3', pattern: /--retries=(\S+)/ },
];

function dockerfileLines(dockerfile: string): readonly string[] {
  return dockerfile.split('\n');
}

function readBaseImages(dockerfile: string): readonly string[] {
  return dockerfileLines(dockerfile)
    .map((line) => /^FROM\s+(\S+)/i.exec(line)?.[1])
    .filter((image): image is string => image !== undefined);
}

function readInstructionText(dockerfile: string, instruction: string): string {
  const pattern = new RegExp(`^${instruction}\\b`, 'i');
  return dockerfileLines(dockerfile)
    .filter((line) => pattern.test(line))
    .join('\n');
}

/** The HEALTHCHECK instruction together with its continuation lines, or null when absent. */
function readHealthCheckText(dockerfile: string): string | null {
  const lines = dockerfileLines(dockerfile);
  const start = lines.findIndex((line) => /^HEALTHCHECK\b/i.test(line));
  if (start === -1) {
    return null;
  }
  const collected: string[] = [];
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (index > start && !line.startsWith(' ') && !line.startsWith('\t')) {
      break;
    }
    collected.push(line);
  }
  return collected.join('\n');
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

/** The trimmed lines under a YAML key whose value is a block on the following lines. */
function yamlSection(text: string, key: string): readonly string[] {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => new RegExp(`^\\s*${key}:\\s*$`).test(line));
  if (start === -1) {
    return [];
  }
  const baseIndent = indentOf(lines[start] ?? '');
  const collected: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    if (indentOf(line) <= baseIndent) {
      break;
    }
    collected.push(trimmed);
  }
  return collected;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function readYamlList(text: string, key: string): readonly string[] {
  return yamlSection(text, key)
    .map((line) => /^-\s*(.+)$/.exec(line)?.[1])
    .filter((item): item is string => item !== undefined)
    .map(unquote);
}

function readYamlMapping(text: string, key: string): ReadonlyMap<string, string> {
  const entries = new Map<string, string>();
  for (const line of yamlSection(text, key)) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/.exec(line);
    if (match !== null) {
      entries.set(match[1] ?? '', unquote(match[2] ?? ''));
    }
  }
  return entries;
}

function findHealthCheckProblems(dockerfile: string): readonly string[] {
  const healthCheck = readHealthCheckText(dockerfile);
  if (healthCheck === null) {
    return ['The Dockerfile does not declare a HEALTHCHECK probe'];
  }
  const problems: string[] = [];
  for (const setting of HEALTH_CHECK_SETTINGS) {
    const found = setting.pattern.exec(healthCheck)?.[1] ?? null;
    if (found !== setting.expected) {
      problems.push(
        `The Dockerfile health check ${setting.name} must be ${setting.expected}, found ${found ?? 'nothing'}`,
      );
    }
  }
  if (!healthCheck.includes('/api/health')) {
    problems.push('The Dockerfile health check path must be /api/health');
  }
  return problems;
}

function findComposeProblems(composeFile: string): readonly string[] {
  const problems: string[] = [];

  const hasBuild = /^\s*build:\s*\S+/m.test(composeFile);
  if (!hasBuild) {
    problems.push('The compose service needs a build that points at the repository');
  }

  const ports = readYamlList(composeFile, 'ports');
  if (ports.length !== 1) {
    problems.push(
      `The compose service must publish exactly one port, found ${String(ports.length)}`,
    );
  } else if (!(ports[0] ?? '').endsWith(':3000')) {
    problems.push('The compose service published port must map to container port 3000');
  }

  const volumes = readYamlList(composeFile, 'volumes');
  if (volumes.length === 0) {
    problems.push('The compose service must mount the host data folder at /data');
  } else if (!volumes.some((volume) => volume.endsWith(':/data'))) {
    problems.push(
      `The compose service data folder must be mounted at /data, found ${volumes.join(', ')}`,
    );
  }

  const environment = readYamlMapping(composeFile, 'environment');
  for (const setting of COMPOSE_ENV_SETTINGS) {
    if (environment.get(setting.name) !== setting.expected) {
      problems.push(
        `The compose service environment must set ${setting.name} to ${setting.expected}`,
      );
    }
  }

  return problems;
}

function findGuideProblems(guide: string): readonly string[] {
  const problems: string[] = [];
  if (!/docker\s+compose\s+up\b/.test(guide)) {
    problems.push('The hosting guide is missing the docker compose start command');
  }
  if (!/chown\s+1000:1000\s+data\b/.test(guide)) {
    problems.push(
      'The hosting guide is missing the data folder ownership step (chown 1000:1000 data)',
    );
  }
  return problems;
}

/** Checks the container image, compose mapping, and hosting guide against the container route. */
export function checkContainerRelease(
  dockerfile: string,
  composeFile: string,
  guide: string,
): readonly string[] {
  dockerfile = normalizeLineEndings(dockerfile);
  composeFile = normalizeLineEndings(composeFile);
  guide = normalizeLineEndings(guide);
  const problems: string[] = [];

  const baseImages = readBaseImages(dockerfile);
  if (baseImages.length === 0) {
    problems.push('The Dockerfile needs a Node.js 24 base image');
  } else if (!baseImages.every((image) => NODE_24_IMAGE.test(image))) {
    problems.push(`Every Dockerfile base image must be Node.js 24, found ${baseImages.join(', ')}`);
  }

  if (!/^RUN\s+npm run build\b/m.test(dockerfile)) {
    problems.push('The Dockerfile build stage must run npm run build');
  }
  if (!/^COPY\b.*apps\/server\/dist/m.test(dockerfile)) {
    problems.push('The runtime stage must copy the built server from the build stage');
  }
  if (!/^COPY\b.*apps\/web\/dist/m.test(dockerfile)) {
    problems.push('The runtime stage must copy the built browser app from the build stage');
  }
  if (!/^USER\s+node\b/m.test(dockerfile)) {
    problems.push('The runtime stage must run as the unprivileged user node');
  }
  for (const setting of CONTAINER_ENV_SETTINGS) {
    if (!setting.pattern.test(dockerfile)) {
      problems.push(
        `The Dockerfile container settings must set ${setting.name}=${setting.expected}`,
      );
    }
  }
  const command = readInstructionText(dockerfile, 'CMD');
  if (!command.includes('apps/server/dist/index.js')) {
    problems.push('The Dockerfile server command must run apps/server/dist/index.js');
  }

  problems.push(...findHealthCheckProblems(dockerfile));
  problems.push(...findComposeProblems(composeFile));
  problems.push(...findGuideProblems(guide));

  return problems;
}

interface PackageReleaseFields {
  readonly engine: string | null;
  readonly buildScript: string | null;
  readonly startScript: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStringField(value: unknown, key: string): string | null {
  if (!isRecord(value)) {
    return null;
  }
  const field = value[key];
  return typeof field === 'string' ? field : null;
}

function readPackageReleaseFields(packageJson: string): PackageReleaseFields | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(packageJson);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
  if (!isRecord(parsed)) {
    return null;
  }
  return {
    engine: readStringField(parsed['engines'], 'node'),
    buildScript: readStringField(parsed['scripts'], 'build'),
    startScript: readStringField(parsed['scripts'], 'start'),
  };
}

function requiresNode24(engineRange: string): boolean {
  const major = /(\d+)/.exec(engineRange)?.[1];
  return major !== undefined && Number(major) >= 24;
}

/** Checks the root package and guide against the direct-install route. */
export function checkDirectInstallRelease(packageJson: string, guide: string): readonly string[] {
  packageJson = normalizeLineEndings(packageJson);
  guide = normalizeLineEndings(guide);
  const problems: string[] = [];
  const fields = readPackageReleaseFields(packageJson);
  if (fields === null) {
    problems.push('package.json engines.node must require Node.js 24 or newer');
    problems.push('package.json must define a build script');
    problems.push('package.json must define a start script');
  } else {
    if (fields.engine === null || !requiresNode24(fields.engine)) {
      problems.push('package.json engines.node must require Node.js 24 or newer');
    }
    if (fields.buildScript === null || fields.buildScript.trim() === '') {
      problems.push('package.json must define a build script');
    }
    if (fields.startScript === null || fields.startScript.trim() === '') {
      problems.push('package.json must define a start script');
    }
  }

  if (!/node(?:\.js)?\s*(?:v)?24\b/i.test(guide)) {
    problems.push('The hosting guide direct-install steps must require Node 24 or newer');
  }
  if (!/npm run build\b/.test(guide)) {
    problems.push('The hosting guide direct-install steps must run npm run build');
  }
  if (!/npm start\b/.test(guide)) {
    problems.push('The hosting guide direct-install steps must run npm start');
  }

  return problems;
}

/** Checks the licence file for the MIT grant, warranty disclaimer, and copyright holder. */
export function checkLicence(licence: string): readonly string[] {
  licence = normalizeLineEndings(licence);
  const problems: string[] = [];
  if (!/Permission is hereby granted/i.test(licence)) {
    problems.push('The licence is missing the MIT permission grant');
  }
  if (!/THE SOFTWARE IS PROVIDED "AS IS"/i.test(licence)) {
    problems.push('The licence is missing the warranty disclaimer');
  }
  if (!/Copyright \(c\) \d{4}[ \t]+\S/i.test(licence)) {
    problems.push('The licence must name a copyright holder after the copyright year');
  }
  return problems;
}

const EXPECTED_EXAMPLE_SETTINGS = ['HOST', 'PORT', 'DATA_DIR', 'SAVE_SLOTS_PER_GAME'] as const;
const SECRET_SETTING_NAME = /PASSWORD|PASSWD|SECRET|TOKEN|API_KEY|PRIVATE_KEY|ACCESS_KEY/;
const ENV_FILE_PATH = /(^|\/)\.env(\.[^/]+)?$/;
const PRIVATE_KEY_BLOCK = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const CREDENTIAL_URL = /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i;
const SECRET_ASSIGNMENT = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*[:=]\s*(.+?)\s*$/;

/** Checks the tracked example settings for the four documented non-secret settings. */
export function checkExampleSettings(exampleSettings: string): readonly string[] {
  exampleSettings = normalizeLineEndings(exampleSettings);
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const rawLine of exampleSettings.split('\n')) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    const separator = line.indexOf('=');
    if (separator === -1) {
      problems.push('The example settings file has a line that is not a KEY=VALUE setting');
      continue;
    }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (SECRET_SETTING_NAME.test(key)) {
      problems.push(`The example setting ${key} looks like a secret and must not be tracked`);
      continue;
    }
    if (!(EXPECTED_EXAMPLE_SETTINGS as readonly string[]).includes(key)) {
      problems.push(
        `The example setting ${key} is not one of ${EXPECTED_EXAMPLE_SETTINGS.join(', ')}`,
      );
      continue;
    }
    if (seen.has(key)) {
      problems.push(`The example setting ${key} appears more than once`);
      continue;
    }
    seen.add(key);
    if (value === '') {
      problems.push(`The example setting ${key} needs a value`);
    }
  }

  for (const key of EXPECTED_EXAMPLE_SETTINGS) {
    if (!seen.has(key)) {
      problems.push(`The example settings file is missing ${key}`);
    }
  }

  return problems;
}

function isPlaceholderSecretValue(rawValue: string): boolean {
  const value = rawValue
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();
  if (value === '') {
    return true;
  }
  if (/^[$<{]/.test(value)) {
    return true;
  }
  return /^(?:changeme|change-me|example|placeholder|redacted|todo|none|null|undefined|x{1,}|\*+)$/i.test(
    value,
  );
}

function findSecretProblemsInFile(file: TrackedFile): readonly string[] {
  const problems: string[] = [];
  if (ENV_FILE_PATH.test(file.path) && !file.path.endsWith('.example')) {
    problems.push(`Tracked environment file ${file.path} may contain passwords or secrets`);
  }
  const content = normalizeLineEndings(file.content);
  // Binary files cannot hold a readable assignment, and decoding them as text would only add noise.
  if (content.includes('\u0000')) {
    return problems;
  }

  if (PRIVATE_KEY_BLOCK.test(content)) {
    problems.push(`Tracked file ${file.path} contains a private key block`);
  }
  for (const line of content.split('\n')) {
    const match = SECRET_ASSIGNMENT.exec(line);
    if (match === null) {
      continue;
    }
    const key = match[1] ?? '';
    const value = match[2] ?? '';
    if (!SECRET_SETTING_NAME.test(key) || isPlaceholderSecretValue(value)) {
      continue;
    }
    problems.push(`Tracked file ${file.path} assigns a real value to ${key}`);
  }
  if (CREDENTIAL_URL.test(content)) {
    problems.push(`Tracked file ${file.path} contains a credential URL with an inline password`);
  }
  return problems;
}

/** Scans every tracked file for a committed environment file, private key, secret, or credential URL. */
export function findTrackedSecretProblems(files: readonly TrackedFile[]): readonly string[] {
  return files.flatMap(findSecretProblemsInFile);
}
