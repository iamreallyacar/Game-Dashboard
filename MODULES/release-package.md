# Release Package

Component: Release Package in `ARCHITECTURE.md`

## MODULES

- `dockerfile`: Declares the two-stage Node.js 24 image that builds every workspace, copies the built server and browser app into the runtime stage, runs as the unprivileged `node` user, sets the container settings, and probes health. Public.
- `compose-file`: Declares the compose service that builds the image, publishes one host port, mounts the host data folder, and passes the host settings into the container. Public.
- `env-example`: Holds the tracked example settings with only non-secret values. Public.
- `licence-file`: Holds the tracked MIT licence text and the copyright holder. Public.
- `guide`: Documents the direct-install and container routes, the host data folder, the configuration, and the health probe. Public.
- `release-check`: Checks the shipped release artifacts and every tracked file against the M6 requirements, normalizes line endings, scans tracked environment file contents, and returns readable problems. Public.
- `release-hygiene`: Checks every tracked path for a retired internal README and every tracked non-test source file (excluding `*.test.ts`, `*.spec.ts`, and `tests/`) for a retired legacy spec-ID comment, with `findRetiredContentProblems(files: readonly TrackedFile[]): readonly string[]`, and returns one readable problem per match. Private.
- `release-check-cli`: Reads the repository root from an argument or the current directory, loads the shipped files and the tracked file list, prints every problem, and exits nonzero when any check fails. Private.

`dockerfile`, `compose-file`, `env-example`, `licence-file`, and `guide` already exist and already satisfy their M6 contracts. M6 adds `release-check` and `release-check-cli` as new verification code plus the tests listed below; it changes no shipped artifact and no runtime behavior.

M7 adds `release-hygiene`, makes `release-check` normalize CRLF and scan the contents of a tracked `.env`, and retires the seven legacy internal READMEs and the retired legacy spec-ID comments from the tracked sources. `release-check-cli` runs the hygiene check with the other release checks. No shipped artifact or runtime behavior changes.

## PUBLIC INTERFACE

### checkContainerRelease

Signature: `checkContainerRelease(dockerfile: string, composeFile: string, guide: string): readonly string[]`
Serves: SYS-34, SYS-37
Uses: None
Does: Checks the image, the compose mapping, and the hosting guide against the container route, and returns one readable problem for each missing or wrong part.
Edge cases:

- Node.js 24 base image, a build stage that runs the workspace build, copied server and browser builds, `USER node`, container `HOST=0.0.0.0`, `PORT=3000`, `DATA_DIR=/data`, and an `apps/server/dist/index.js` command -> returns no problem
- Health check with interval 30 seconds, timeout 5 seconds, start period 10 seconds, retries 3, and a probe of `/api/health` -> returns no problem
- Compose service with one published port, the host data folder mounted at `/data`, the optional host settings file, and the container settings as environment overrides -> returns no problem
- Guide with `docker compose up -d --build` and the data-folder ownership step -> returns no problem
- Missing or different base image, build step, copied browser or server build, unprivileged user, container setting, or server command -> one problem naming the part
- Health check with a different interval, timeout, start period, retry count, or probe path -> one problem naming the setting
- Compose service without a build, with a second published port, without the data folder mount, or with the data folder mounted somewhere other than `/data` -> one problem naming the part
- Guide without the container start command or the data-folder ownership step -> one problem naming the omitted step
- Empty input string -> one problem for each missing contract part
- CRLF line endings in the Dockerfile, compose file, or guide -> read as ordinary lines, so every check sees the same values

Errors:

- None -> every problem is returned as a value and the check never throws

### checkDirectInstallRelease

Signature: `checkDirectInstallRelease(packageJson: string, guide: string): readonly string[]`
Serves: SYS-37
Uses: None
Does: Checks the root package and the guide against the direct-install route, and returns one readable problem for each missing or wrong part.
Edge cases:

- Package with `engines.node` of `>=24`, a `build` script, and a `start` script -> returns no problem
- Engine missing or below Node.js 24 -> one problem naming the engine
- `build` or `start` script missing -> one problem naming the script
- Guide with Node.js 24 or newer, `npm run build`, and `npm start` -> returns no problem
- Guide missing the Node.js version, the build step, or the start step -> one problem naming the omitted step
- Empty input string -> one problem for each missing contract part
- CRLF package or guide -> read as ordinary lines with the same results

Errors:

- None -> every problem is returned as a value and the check never throws

### checkLicence

Signature: `checkLicence(licence: string): readonly string[]`
Serves: SYS-38
Uses: None
Does: Checks the licence file for the MIT permission grant, the warranty disclaimer, and a copyright line naming the holder.
Edge cases:

- MIT text with a non-empty copyright holder -> returns no problem
- Missing the permission grant, the warranty disclaimer, or the copyright holder -> one problem naming the missing part
- Empty input string -> one problem for each missing part
- Copyright line with a blank holder -> one problem naming the holder

Errors:

- None -> every problem is returned as a value and the check never throws

### checkExampleSettings

Signature: `checkExampleSettings(exampleSettings: string): readonly string[]`
Serves: SYS-40
Uses: None
Does: Checks that the tracked example settings hold exactly `HOST`, `PORT`, `DATA_DIR`, and `SAVE_SLOTS_PER_GAME` with non-empty non-secret values.
Edge cases:

- The four documented settings with their documented values -> returns no problem
- Unknown setting, repeated setting, missing setting, or empty value -> one problem naming the setting
- Secret-like setting name such as `PASSWORD`, `SECRET`, `TOKEN`, or `API_KEY` -> one problem naming the setting
- Comment and blank lines -> ignored
- CRLF setting lines -> read without their carriage returns, so every setting keeps its key and value
- Empty input string -> one problem for each missing setting

Errors:

- None -> every problem is returned as a value and the check never throws

### findTrackedSecretProblems

Signature: `findTrackedSecretProblems(files: readonly TrackedFile[]): readonly string[]`
Serves: SYS-40
Uses: None
Does: Scans every tracked file path and content for a committed environment file, a private key block, a secret-like assignment with a real value, or a credential URL, and returns one readable problem for each match, including the path and content problems of one tracked `.env`.
Edge cases:

- Tracked `.env` or another environment file -> one problem naming the path, and its contents are still scanned for the other secret shapes
- Tracked `.env` holding a secret-like assignment with a real value -> the path problem and the assignment problem, both naming the path
- `-----BEGIN ... PRIVATE KEY-----` block -> one problem naming the path
- Assignment to `PASSWORD`, `PASSWD`, `SECRET`, `TOKEN`, `API_KEY`, `PRIVATE_KEY`, `CLIENT_SECRET`, or `ACCESS_KEY` with a non-placeholder value -> one problem naming the path and key
- URL containing `user:password@` -> one problem naming the path
- `.env.example` with the documented non-secret settings, prose that mentions passwords, and test messages that mention a password -> returns no problem
- CRLF line endings -> each line is read without its carriage return, so every assignment and key block is still found
- No tracked files -> returns an empty list

Errors:

- None -> every problem is returned as a value and the check never throws

### TrackedFile

Fields:

- `path`: `string` - repository-relative tracked file path
- `content`: `string` - tracked file contents

## OWNED DATA

### Container image

```dockerfile
FROM node:24-slim AS build
RUN npm ci
RUN npm run build

FROM node:24-slim
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/server/dist/index.js"]
```

Holds the two-stage image recipe, the built browser and server artifacts copied into the runtime stage, the container settings, the unprivileged user, and the health probe (`SYS-34`, `SYS-37`).

### Compose mapping

```yaml
services:
  game-dashboard:
    build: .
    image: game-dashboard
    restart: unless-stopped
    ports:
      - '${PORT:-3000}:3000'
    volumes:
      - '${DATA_DIR:-./data}:/data'
    env_file:
      - path: .env
        required: false
    environment:
      HOST: 0.0.0.0
      PORT: 3000
      DATA_DIR: /data
```

Holds the one published host port, the host data folder mounted at `/data`, and the host settings passed into the container (`SYS-34`).

### Example settings file

```dotenv
HOST=0.0.0.0
PORT=3000
DATA_DIR=./data
SAVE_SLOTS_PER_GAME=10
```

Holds the tracked example settings with only non-secret values, while the real `.env` file stays untracked (`SYS-40`).

### Licence file

```text
MIT License

Copyright (c) 2026 iamreallyacar

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Holds the tracked MIT licence text and the copyright holder (`SYS-38`).

### Tracked release contents

```text
git ls-files
```

Holds every tracked path and its content, which the release check scans for secrets; `.env` and `data/` are untracked, and `.env.example` is tracked with non-secret values only (`SYS-40`).

## UNIT TESTS

- release-check: accepts a Node.js 24 two-stage image, an unprivileged runtime user, the container settings, the built server and browser artifacts, and the documented health probe
- release-check: reports a missing or different base image, build step, copied browser or server build, unprivileged user, container setting, or server command
- release-check: reports a health probe with a different interval, timeout, start period, retry count, or probe path
- release-check: accepts a compose service with one published port, the host data folder mounted at `/data`, and the host settings passed into the container
- release-check: reports a compose service without a build, a second published port, or the host data folder mount
- release-check: reports a compose data folder mounted somewhere other than `/data`
- release-check: reports a hosting guide without the container start command or the data-folder ownership step
- release-check: accepts package engines Node.js 24 or newer, a build script, a start script, and the direct-install guide steps
- release-check: reports a missing or older Node.js engine, a missing build or start script, or a guide without the direct-install steps
- release-check: accepts the MIT licence text with a copyright holder
- release-check: reports a licence without the MIT grant, warranty disclaimer, or copyright holder
- release-check: reports every missing part for empty package and licence inputs
- release-check: accepts the four non-secret example settings
- release-check: reports an unknown, repeated, empty, or secret-like example setting
- release-check: reports a tracked `.env`, a private key block, a secret-like assignment, or a credential URL
- release-check: ignores prose that mentions passwords, the example settings file, and test messages when no secret value is present
- release-check: reports a missing example setting and returns an empty list for no tracked files
- release-check: the shipped `Dockerfile`, `compose.yaml`, and `GUIDE.md` pass the container checks
- release-check: the shipped `package.json`, `GUIDE.md`, and `LICENSE` pass the direct-install and licence checks
- release-check: the shipped `.env.example` and every tracked file pass the settings and secret checks
- release-check-cli: prints each problem and exits nonzero for a failing fixture, and prints nothing and exits zero for a passing fixture
- release-check: reports the path of a tracked `.env` and also reports a secret-like assignment or private key block inside it, while a tracked `.env` with only non-secret settings reports only its path
- release-check: accepts CRLF Dockerfile, compose, guide, package, licence, and example settings text, and finds a secret-like assignment in a CRLF tracked file
- release-hygiene: reports every retired internal README path and one problem for a source file that still holds a retired `PS`, `PL`, `NG`, `BG`, or `DF` spec-ID comment
- release-hygiene: accepts V3 IDs, prose, and a word that merely contains a retired prefix, and reports no problem for an empty tracked file list
- release-hygiene: the shipped tracked files contain no retired internal README path
- release-hygiene: the shipped Web App source files contain no retired legacy spec-ID comment
- release-hygiene: the shipped Game Server source files contain no retired legacy spec-ID comment
- release-hygiene: the shipped game rule package source files contain no retired legacy spec-ID comment
