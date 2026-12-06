import { describe, expect, it } from 'vitest';
import { checkContainerRelease } from '../../../scripts/release-check.js';

const VALID_DOCKERFILE = [
  'FROM node:24-slim AS build',
  'WORKDIR /app',
  'COPY . .',
  'RUN npm ci',
  'RUN npm run build',
  '',
  'FROM node:24-slim',
  'WORKDIR /app',
  'ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data',
  'RUN mkdir /data && chown node:node /data',
  'USER node',
  'EXPOSE 3000',
  'HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \\',
  '  CMD node -e "fetch(\'http://127.0.0.1:3000/api/health\')"',
  'COPY --from=build /app/apps/server/dist apps/server/dist',
  'COPY --from=build /app/apps/web/dist apps/web/dist',
  'CMD ["node", "apps/server/dist/index.js"]',
].join('\n');

const VALID_COMPOSE = [
  'services:',
  '  game-dashboard:',
  '    build: .',
  '    image: game-dashboard',
  '    restart: unless-stopped',
  '    ports:',
  "      - '${PORT:-3000}:3000'",
  '    volumes:',
  "      - '${DATA_DIR:-./data}:/data'",
  '    env_file:',
  '      - path: .env',
  '        required: false',
  '    environment:',
  '      HOST: 0.0.0.0',
  '      PORT: 3000',
  '      DATA_DIR: /data',
].join('\n');

const VALID_GUIDE = [
  '# Hosting guide',
  '',
  '## Docker route',
  '',
  '1. Create the data folder and give it to user id 1000:',
  '   `mkdir -p data` then `sudo chown 1000:1000 data`.',
  '2. Build and start the game with `docker compose up -d --build`.',
].join('\n');

function problemsFrom(
  dockerfile: string = VALID_DOCKERFILE,
  composeFile: string = VALID_COMPOSE,
  guide: string = VALID_GUIDE,
): readonly string[] {
  return checkContainerRelease(dockerfile, composeFile, guide);
}

function expectOneProblem(problems: readonly string[], pattern: RegExp): void {
  expect(problems).toHaveLength(1);
  expect(problems[0] ?? '').toMatch(pattern);
}

describe('release-check container route (SYS-34, SYS-37)', () => {
  it('release-check_accepts_a_Node_24_two_stage_image_an_unprivileged_user_the_container_settings_the_built_artifacts_and_the_documented_health_probe', () => {
    expect(problemsFrom()).toEqual([]);
  });

  it('release-check_reports_a_missing_or_different_base_image_build_step_copied_artifact_unprivileged_user_container_setting_or_server_command', () => {
    const cases: readonly (readonly [string, string, RegExp])[] = [
      [
        'base image',
        VALID_DOCKERFILE.replace(
          'FROM node:24-slim\nWORKDIR /app\nENV',
          'FROM node:22-slim\nWORKDIR /app\nENV',
        ),
        /base image|node.?24/i,
      ],
      ['build step', VALID_DOCKERFILE.replace('RUN npm run build\n', ''), /build/i],
      [
        'server build copy',
        VALID_DOCKERFILE.replace('COPY --from=build /app/apps/server/dist apps/server/dist\n', ''),
        /server/i,
      ],
      [
        'browser build copy',
        VALID_DOCKERFILE.replace('COPY --from=build /app/apps/web/dist apps/web/dist\n', ''),
        /browser/i,
      ],
      ['unprivileged user', VALID_DOCKERFILE.replace('USER node\n', ''), /user/i],
      [
        'container setting',
        VALID_DOCKERFILE.replace('DATA_DIR=/data', 'DATA_DIR=/var/data'),
        /DATA_DIR/,
      ],
      [
        'server command',
        VALID_DOCKERFILE.replace(
          'CMD ["node", "apps/server/dist/index.js"]',
          'CMD ["node", "apps/server/dist/main.js"]',
        ),
        /command|apps\/server\/dist\/index\.js/i,
      ],
    ];

    for (const [, dockerfile, pattern] of cases) {
      expectOneProblem(problemsFrom(dockerfile), pattern);
    }
  });

  it('release-check_reports_a_health_probe_with_a_different_interval_timeout_start_period_retry_count_or_probe_path', () => {
    const cases: readonly (readonly [string, RegExp])[] = [
      [VALID_DOCKERFILE.replace('--interval=30s', '--interval=20s'), /interval/i],
      [VALID_DOCKERFILE.replace('--timeout=5s', '--timeout=4s'), /timeout/i],
      [VALID_DOCKERFILE.replace('--start-period=10s', '--start-period=5s'), /start.?period/i],
      [VALID_DOCKERFILE.replace('--retries=3', '--retries=5'), /retries|retry/i],
      [
        VALID_DOCKERFILE.replace(
          'http://127.0.0.1:3000/api/health',
          'http://127.0.0.1:3000/health',
        ),
        /health|path/i,
      ],
    ];

    for (const [dockerfile, pattern] of cases) {
      expectOneProblem(problemsFrom(dockerfile), pattern);
    }
  });

  it('release-check_accepts_a_compose_service_with_one_published_port_the_host_data_folder_at_data_and_the_host_settings', () => {
    expect(problemsFrom()).toEqual([]);
  });

  it('release-check_reports_a_compose_service_without_a_build_a_second_published_port_or_the_host_data_folder_mount', () => {
    const withoutBuild = VALID_COMPOSE.replace('    build: .\n', '');
    expectOneProblem(problemsFrom(VALID_DOCKERFILE, withoutBuild), /build/i);

    const secondPort = VALID_COMPOSE.replace(
      "      - '${PORT:-3000}:3000'",
      "      - '${PORT:-3000}:3000'\n      - '4000:4000'",
    );
    expectOneProblem(problemsFrom(VALID_DOCKERFILE, secondPort), /port/i);

    const withoutMount = VALID_COMPOSE.replace(
      "    volumes:\n      - '${DATA_DIR:-./data}:/data'\n",
      '',
    );
    expectOneProblem(problemsFrom(VALID_DOCKERFILE, withoutMount), /volume|data folder|mount/i);
  });

  it('release-check_reports_a_compose_data_folder_mounted_somewhere_other_than_data', () => {
    const wrongMount = VALID_COMPOSE.replace(
      "      - '${DATA_DIR:-./data}:/data'",
      "      - '${DATA_DIR:-./data}:/var/data'",
    );
    expectOneProblem(problemsFrom(VALID_DOCKERFILE, wrongMount), /\/data|data folder|mount/i);
  });

  it('release-check_reports_a_hosting_guide_without_the_container_start_command_or_the_data_folder_ownership_step', () => {
    const withoutStart = VALID_GUIDE.split('\n')
      .filter((line) => !line.includes('docker compose up -d --build'))
      .join('\n');
    expectOneProblem(problemsFrom(VALID_DOCKERFILE, VALID_COMPOSE, withoutStart), /compose|start/i);

    const withoutOwnership = VALID_GUIDE.split('\n')
      .filter((line) => !line.includes('chown 1000:1000 data'))
      .join('\n');
    expectOneProblem(
      problemsFrom(VALID_DOCKERFILE, VALID_COMPOSE, withoutOwnership),
      /chown|owner/i,
    );
  });

  it('release-check_reports_each_missing_container_part_for_empty_inputs', () => {
    const problems = problemsFrom('', '', '');
    expect(problems.length).toBeGreaterThanOrEqual(8);
    const text = problems.join('\n');
    expect(text).toMatch(/node|base image/i);
    expect(text).toMatch(/build/i);
    expect(text).toMatch(/health/i);
    expect(text).toMatch(/compose|port|volume/i);
  });
});
