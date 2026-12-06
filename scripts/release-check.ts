/* eslint-disable @typescript-eslint/no-unused-vars -- Phase 6 stubs keep the approved Phase 5 signatures until Phase 7 fills them in. */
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

const NOT_IMPLEMENTED = 'The release check is not implemented yet';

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

/** Checks the root package and guide against the direct-install route. */
export function checkDirectInstallRelease(_packageJson: string, _guide: string): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Checks the licence file for the MIT grant, warranty disclaimer, and copyright holder. */
export function checkLicence(_licence: string): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Checks the tracked example settings for the four documented non-secret settings. */
export function checkExampleSettings(_exampleSettings: string): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}

/** Scans every tracked file for a committed environment file, private key, secret, or credential URL. */
export function findTrackedSecretProblems(_files: readonly TrackedFile[]): readonly string[] {
  throw new Error(NOT_IMPLEMENTED);
}
