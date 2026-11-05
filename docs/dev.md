# BELIEF Frontend Development Guide

## Table of contents

- [Prerequisites](#prerequisites)
  - [Install Node.js and npm](#install-nodejs-and-npm)
- [Clone and set up](#clone-and-set-up)
  - [Line endings](#line-endings)
- [Run the application](#run-the-application)
  - [Running alongside the backend](#running-alongside-the-backend)
    - [Local credentialed CORS checklist](#local-credentialed-cors-checklist)
    - [Production proxy and HTTPS checklist](#production-proxy-and-https-checklist)
- [Tooling status](#tooling-status)
- [Browse the API documentation](#browse-the-api-documentation)
- [Run tests](#run-tests)
- [Run code coverage](#run-code-coverage)
- [Run end-to-end tests](#run-end-to-end-tests)
- [Run smoke tests](#run-smoke-tests)
- [Run linting](#run-linting)
- [Run formatting](#run-formatting)
- [Run type checks](#run-type-checks)
- [Run pre-commit checks](#run-pre-commit-checks)
- [GitLab CI/CD](#gitlab-cicd)
  - [Secrets detection](#secrets-detection)
  - [Static VM deployment](#static-vm-deployment)
- [Containers and Kubernetes](#containers-and-kubernetes)
- [Dependency updates](#dependency-updates)
- [Development workflow](#development-workflow)
- [Troubleshooting](#troubleshooting)
  - [Command not found or a dependency is missing](#command-not-found-or-a-dependency-is-missing)
  - [The dev server starts but the page does not load](#the-dev-server-starts-but-the-page-does-not-load)
  - [End-to-end tests time out waiting for the server](#end-to-end-tests-time-out-waiting-for-the-server)
  - [Commit is rejected by the pre-commit hook](#commit-is-rejected-by-the-pre-commit-hook)
  - [Coverage fails the 90% threshold](#coverage-fails-the-90-threshold)
  - [Stale build or test behavior](#stale-build-or-test-behavior)

## Prerequisites

The bare minimum for a fresh machine; each item is installed once:

- **Node.js 24 LTS**, 24.22 or newer (CI runs `node:24.22.1`). Angular also
  accepts 22.22.3+ or 26+, but not Node 23 or 25.
- **npm 12** (pinned via the `packageManager` field in `../package.json`).
  npm ships with Node.js; upgrade the bundled one with `npm install -g npm@12`.
- **Git** (`winget install Git.Git` on Windows).
- A terminal such as PowerShell, cmd, or bash.

### Install Node.js and npm

Pick **one** of the following; don't mix them, or several `node` versions end
up competing on `PATH`.

- **Standalone installer** — download the 24.x LTS Windows Installer (`.msi`)
  from [nodejs.org](https://nodejs.org/en/download) and run it with the default
  options, which include npm and add both to `PATH`.
- **Chocolatey** — from an elevated PowerShell:

  ```powershell
  choco install nodejs-lts
  ```

- **nvm** (lets you switch Node versions per project) — on Windows install
  [nvm-windows](https://github.com/coreybutler/nvm-windows)
  (`winget install CoreyButler.NVMforWindows` or `choco install nvm`), then in
  a new elevated terminal:

  ```powershell
  nvm install 24.15.0
  nvm use 24.15.0
  ```

  On macOS/Linux use [nvm](https://github.com/nvm-sh/nvm) the same way
  (`nvm install 24 && nvm use 24`).

Then open a **new** terminal, upgrade npm and confirm the versions:

```powershell
npm install -g npm@12
node --version
npm --version
```

`node --version` should print `v24.15.0` or newer and `npm --version` `12.x`.

## Clone and set up

```powershell
cd C:\path\to\workspace
git clone https://gitlab.cs.ut.ee/devops/teams/belief/FE.git
cd FE

npm install
npx playwright install chromium
```

Run these PowerShell commands from the repository root. `npm install` installs application and
development dependencies and, through the `prepare` script, enables the local Git hooks — no separate
hook installation step is needed. `npx playwright install chromium` downloads the browser binary used
by end-to-end tests; it is required once per machine, not once per clone.

In CI, use `npm ci` instead of `npm install` so the exact versions in `../package-lock.json` are
installed.

### Line endings

`../.gitattributes` sets `* text=auto eol=lf`, so all text files are checked out and committed with
LF endings regardless of platform. On Windows this means Git normalises CRLF on commit — no local
`core.autocrlf` configuration is needed, and it keeps Prettier and the Linux CI runners from
disagreeing with local checkouts about whitespace. If an existing checkout still has CRLF files,
renormalise them once:

```powershell
git add --renormalize .
```

## Run the application

Start the development server with hot reload:

```powershell
npm start
```

Then open:

```text
http://localhost:4200
```

The page reloads automatically whenever a source file changes. Use the navbar's **Account** icon
for account actions. See [Application surface](design.md#application-surface) for interaction
behavior and [feed lifecycle](design.md#bidirectional-live-updates) for console diagnostics.

### Running alongside the backend

The backend must be running for feed loading and authenticated actions. Use the numbered
cross-repository walkthrough in
[belief-docs/docs/full-stack-setup.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/full-stack-setup.md).
The [shared API contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#verification-and-scope)
records the matching backend revision's verification scope, not proof of production deployment.

The backend base URL is not hard-coded — by default it comes from
`src/environments/environment.development.ts` (`apiBaseUrl: 'http://localhost:8000'`), which
Angular's `fileReplacements` swaps in for `npm start`. If the backend runs on a different host or
port, update that file. If the backend is not running, the app still loads but the feed shows its
loading/error state. See [design.md](design.md#api-endpoints) for endpoint paths.

#### Local credentialed CORS checklist

The canonical checklist is shared [Ports, URLs and CORS](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/full-stack-setup.md#ports-urls-and-cors).
Keep the FE browser hostname consistent with its configured API hostname; changing
`environment.development.ts` alone does not configure backend CORS or Origin validation.

#### Production proxy and HTTPS checklist

Coordinate with the BE/provisioning owner using the shared
[proxy and session integration](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#proxy-and-session-integration)
and [deployment checklist](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#deployment-checklist).
Protocol caveats, including missing-Origin handling and no CSRF-token protocol, are in
[contract limitations](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#deployment-requirements-and-remaining-limitations).

The production build disables Angular's critical-CSS inlining so the generated `index.html` does
not need inline `<script>` or `<style>` permission. Angular still inserts component styles into
runtime `<style>` elements, so the CSP needs `style-src 'self' 'unsafe-inline'`. Inline
styles cannot execute code; keep `script-src` strict and do not add `'unsafe-inline'` or
`'unsafe-eval'` to it. The policy is enforced by the BE Nginx templates; get
infrastructure approval before changing it, and keep inlineCritical disabled.

To build the production bundle into `dist/`:

```powershell
npm run build
```

To rebuild continuously in development mode without serving:

```powershell
npm run watch
```

## Tooling status

The following tooling is currently present and usable in local development:

| Tool                | Status                                                                             | Local usage                                                                          |
| ------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Angular CLI         | Pinned in `../package.json`                                                        | `npm start`, `npm run build`, `npx ng generate component <name> --type component`    |
| Vitest              | Runner for `@angular/build:unit-test`; config in `../angular.json`                 | `npm test`, `npm run test:ci`                                                        |
| Istanbul coverage   | `@vitest/coverage-istanbul`; thresholds in `../angular.json`                       | `npm run test:coverage`                                                              |
| Playwright          | Pinned in `../package.json`; config in `../playwright.config.ts`                   | `npm run e2e`, `npm run e2e:ui`, `npm run smoke`                                     |
| ESLint              | Config in `../eslint.config.mjs` (`angular-eslint` TS + template rules)            | `npm run lint`, `npm run lint:fix`                                                   |
| Prettier            | Config in `../.prettierrc`, ignores in `../.prettierignore`                        | `npm run format`, `npm run format:check`                                             |
| TypeScript compiler | Configs in `../tsconfig.app.json`, `../tsconfig.spec.json`, `../tsconfig.e2e.json` | `npm run typecheck`                                                                  |
| Husky + lint-staged | Hook in `../.husky/pre-commit`, config in `../package.json`                        | Runs automatically on `git commit`; `npx lint-staged` to run manually                |
| Compodoc 2          | Config in `../tsconfig.doc.json`; output in `../documentation/` (git-ignored)      | `npm run docs`, `npm run docs:serve`                                                 |
| GitLab CI/CD        | Configured in `../.gitlab-ci.yml`                                                  | CI runs build, lint/format, type-check, unit tests with coverage, and Playwright e2e |

Dependency declarations are in `../package.json`; exact resolutions are in `../package-lock.json`.
The currently resolved versions are:

- Runtime: Angular 22.1.5, RxJS 7.8.2, tslib 2.8.1; TypeScript 6.0.3 and Angular CLI/build 22.1.7.
- Tests: Vitest 4.1.11, jsdom 28.1.0, `@vitest/coverage-istanbul` 4.1.11, Playwright 1.63.0.
- Quality/docs: ESLint 9.39.5, angular-eslint 22.5.0, typescript-eslint 8.70.0,
  eslint-config-prettier 10.1.8, Prettier 3.9.6, Husky 9.1.7, lint-staged 17.5.1, Compodoc 2.0.0.

## Browse the API documentation

Follow the canonical [documentation and comments](conventions.md#documentation-and-comments)
and [file naming](conventions.md#file-and-symbol-naming) conventions.

The codebase is documented with TSDoc comments. Compodoc turns those into a browsable reference
covering every component, service, interface, route, and the module dependency graph.

Generate the documentation into `documentation/`:

```powershell
npm run docs
```

Generate it and serve it — this is the documentation web server:

```powershell
npm run docs:serve
```

Then open:

```text
http://127.0.0.1:8080
```

The generated output is ignored by Git, so it is always built from the current source rather than
committed and allowed to drift.

Compodoc also reports a **documentation coverage** percentage — the share of public API that carries
TSDoc. A **90% minimum** is enforced, and this check runs in CI as part of the `lint` job in the `static-analysis` stage:

```powershell
npm run docs:coverage
```

If it fails, add the missing TSDoc rather than lowering the threshold.

Note that this documents the frontend's own code. The backend's HTTP API has its own interactive
docs at `http://127.0.0.1:8000/docs` while the backend is running — see
[design.md](design.md#api-endpoints) for the endpoint list.

## Run tests

Run unit tests in watch mode (the default while developing):

```powershell
npm test
```

Run unit tests once and exit — the mode used by CI:

```powershell
npm run test:ci
```

Unit tests live beside the code they test as `src/**/*.spec.ts`, run in a jsdom environment, and use
the Jasmine-style `describe` / `it` / `expect` API together with Angular's `TestBed`.

## Run code coverage

```powershell
npm run test:coverage
```

Open `coverage\FE\index.html` in your browser for the HTML report. `coverage/FE/cobertura-coverage.xml`
is the Cobertura report used by GitLab. Coverage output is ignored by Git.

Coverage measures application code (`src/**/*.ts`), excluding spec files, type declarations, and
`src/belief-app.ts`, as configured on the `test` target in `../angular.json`. The project enforces a
**90% minimum** for statements, branches, functions, and lines; `npm run test:coverage` fails if
coverage drops below that.

## Run end-to-end tests

```powershell
npm run e2e
```

Playwright starts the development server itself (`npm start -- --port 4200`), waits for
`http://localhost:4200`, runs the specs in `e2e/`, and shuts the server down afterwards. If a dev
server is already running locally, it is reused.

`e2e/account.spec.ts` uses HTTP/WebSocket mocks for login, registration, logout failure, expiry,
reconnect and modal keyboard/focus flows. It measures centered branding, narrow-viewport bounds,
equal notification widths, long-message wrapping, non-overlap and brighter hover backgrounds.
Its narrow-screen screenshot is written under the ignored `test-results` directory.
Accessibility template lint and keyboard/layout/contrast checks are not a substitute for AXE:
AXE is not installed in this repository, so no automated AXE pass is claimed.

To debug interactively in the Playwright UI:

```powershell
npm run e2e:ui
```

To point the suite at an already-running application elsewhere, set `E2E_BASE_URL`. When this
variable is set, Playwright does **not** start a local dev server and tests run against the supplied
URL instead:

```powershell
$env:E2E_BASE_URL = "http://localhost:4300"
npm run e2e
```

If Playwright reports a missing browser, install it:

```powershell
npx playwright install chromium
```

## Run smoke tests

```powershell
npm run smoke
```

The smoke suite is the `@smoke`-tagged subset of the Playwright specs (`e2e/smoke.spec.ts`). It is a
small, fast, read-only sanity check that a running instance of the application came up correctly: the
shell is served, the root component is attached, and the page renders without console errors. It is
also included in the normal `npm run e2e` run.

To smoke-test a deployed environment rather than a local dev server, point it at that URL — no local
server is started:

```powershell
$env:E2E_BASE_URL = "https://belief-reddit-vm.cloud.ut.ee"
npm run smoke
```

Deployed runs also verify the public `/api/health` and `/api/posts` endpoints and, when posts contain
images, their same-origin `/uploads/` URLs and successful browser rendering. Local runs mock posts
and skip the deployed-only check. Keep the suite small, read-only, and fast as features grow.

## Run linting

```powershell
npm run lint
```

This lints TypeScript with `typescript-eslint` and `angular-eslint`, and lints HTML templates with
the `angular-eslint` template rules, including the accessibility rule set. To apply the fixes ESLint
can make automatically:

```powershell
npm run lint:fix
```

## Run formatting

Apply formatting:

```powershell
npm run format
```

Check formatting without changing files (the command used in CI):

```powershell
npm run format:check
```

Formatting preferences are configured in `../.prettierrc`, and `../.prettierignore` keeps generated
output out of scope. `eslint-config-prettier` is enabled so ESLint never reports formatting conflicts
against Prettier.

## Run type checks

```powershell
npm run typecheck
```

This type checks the application (`../tsconfig.app.json`), the unit tests
(`../tsconfig.spec.json`), and the Playwright suite (`../tsconfig.e2e.json`) without emitting output.

## Run pre-commit checks

Hooks are installed automatically by `npm install` through the `prepare` script. To install them
manually:

```powershell
npx husky
```

To run the staged-file checks by hand:

```powershell
npx lint-staged
```

Once installed, Git runs `lint-staged` before each commit: ESLint with `--fix` followed by Prettier
on staged `.ts`, `.js`, and `.mjs` files, and Prettier on staged `.html`, `.scss`, `.css`, `.json`,
`.md`, `.yml`, and `.yaml` files. It then runs a [gitleaks](https://github.com/gitleaks/gitleaks)
secret scan of the staged changes and rejects the commit if it finds a key, token or password
pattern. Unit tests, coverage, and type checks run separately and in CI.

The secret scan needs the `gitleaks` binary on your `PATH`; the hook stops with a pointer here if it
is missing. Install it once:

```powershell
winget install Gitleaks.Gitleaks
```

On macOS use `brew install gitleaks`; on Linux download a release from the gitleaks GitHub page. To
scan the staged changes by hand:

```powershell
gitleaks git --pre-commit --staged --redact --verbose
```

If the formatter or ESLint changes files, review and stage those changes, then retry the commit. Lint
errors that cannot be fixed automatically must be resolved before committing. After changing
dependencies, rerun `npm install`.

## GitLab CI/CD

Each box is a stage and runs after the one before it succeeds; jobs inside a stage run side by side.

```mermaid
flowchart TB
    subgraph s1["build"]
        build["build"]
    end
    subgraph s2["static-analysis"]
        direction TB
        lint["lint"]
        typecheck["type-check"]
    end
    subgraph s3["test"]
        direction TB
        unit["unit-tests"]
        e2e["e2e-tests"]
        sast["sast"]
        secretdetection["secret_detection"]
        secretsscan["secrets-scan"]
    end
    subgraph s4["docker"]
        image["build-image<br/>manual on other branches"]
    end
    subgraph s5["log-check"]
        logscan["log-scan"]
    end
    subgraph s6["deploy"]
        deploy["deploy-kubernetes"]:::mainOnly
    end
    subgraph s7["smoke"]
        smoke["smoke-kubernetes"]:::mainOnly
    end
    subgraph s8[".post"]
        logscanfinal["log-scan-final<br/>runs even after a failure"]:::mainOnly
    end
    s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7 --> s8
    classDef mainOnly stroke-width:3px,stroke-dasharray:6 3
```

Dashed boxes run only on protected `main`. `secrets-scan` has `needs: []`, so it starts as soon as the
pipeline does instead of waiting for the earlier stages.

`../.gitlab-ci.yml` runs on a GitLab runner. Node jobs share the `.node` template, which uses the
`node:24.22.2` image and `npm ci`, and caches npm's downloads in `.npm/` until `package-lock.json`
changes. Jobs that run only on protected `main` use the `.on-main` template:

- `build` — production Angular build, checking that it produces `dist/FE/browser/index.html`
- `static-analysis` — `lint` runs `npm run lint`, `npm run format:check`, then `npm run docs:coverage`
  (the 90% TSDoc documentation-coverage gate); `type-check` runs `npm run typecheck`
- `test` — `unit-tests` runs `npm run test:coverage` (the 90% gate applies here), publishes the
  `coverage/` directory as an artifact, and feeds the Cobertura report to GitLab for coverage
  annotations; `sast` and `secret_detection` run GitLab's built-in SAST and secret-scanning
  analyzers; `secrets-scan` runs gitleaks as a blocking check (see
  [Secrets detection](#secrets-detection)); `e2e-tests` runs Playwright in the official
  `mcr.microsoft.com/playwright:v1.63.0-noble` image (which ships the browser binaries) and uploads
  `playwright-report/` and `test-results/` as artifacts for one week. This run includes the
  `@smoke`-tagged specs, since they are part of the same suite.
- `docker` — `build-image` (image `quay.io/buildah/stable`, with `BUILDAH_ISOLATION=chroot` and
  `STORAGE_DRIVER=vfs`) builds the `Dockerfile` and pushes it to this project's container
  registry, tagged with `CI_COMMIT_SHORT_SHA`. It runs automatically on a protected `main`
  pipeline and is a manual button on other branches; see
  [Containers and Kubernetes](#containers-and-kubernetes).

The `deploy` stage's `deploy-kubernetes` applies the manifests (see
[Containers and Kubernetes](#containers-and-kubernetes)); `smoke-kubernetes` then runs
`E2E_BASE_URL=https://belief.kubernetes.devops.cs.ut.ee npm run smoke`. The VM jobs are **phasing out**:
they are disabled and kept in `../ci/vm-deploy.gitlab-ci.yml`, which the pipeline does not include, so
the SSH details below apply only if they are used again.
Local smoke runs mock the startup posts request. Deployed runs do not mock API requests and
check `/api/health`, posts loading, console errors, and same-origin uploaded images when present.
These checks are read-only and never create posts or votes.

Every one of these commands can be run locally as documented above.

The README's coverage badge is generated by GitLab from the `unit-tests` job's parsed result on
`main`: `https://gitlab.cs.ut.ee/devops/teams/belief/FE/badges/main/coverage.svg?job=unit-tests&min_good=50&min_acceptable=50&min_medium=50`.
GitLab's coverage badge normally uses four color bands (good/acceptable/medium/low); passing
`min_good=min_acceptable=min_medium=50` collapses that to effectively two colors split at the 50%
mark (GitLab auto-corrects the lower two to 49% and 48% since each threshold must sit below the
previous one) — green at 50%+, red below it. The same image URL can also be registered as a GitLab
**project badge** (Settings → General → Badges → Add badge, using that URL as the "Badge image URL"
and `https://gitlab.cs.ut.ee/devops/teams/belief/FE/-/commits/main` as the "Link") to additionally
show it on the project's Overview page, not just in the README.

When upgrading the `@playwright/test` dependency, bump the `mcr.microsoft.com/playwright:v<version>-noble`
image tag in `../.gitlab-ci.yml` to the matching version — Playwright requires the client and the
browser image to agree.

### Secrets detection

Secrets never live in the repository or in job output:

- **Storage.** The deploy secrets are GitLab CI/CD variables (Settings → CI/CD → Variables):
  `SSH_PRIVATE_KEY_B64` is protected, masked and hidden, so only protected `main` pipelines receive
  it and GitLab replaces its value with `[MASKED]` if it is ever printed. `SSH_KNOWN_HOSTS` is a
  file variable holding public host keys only; `SSH_DEPLOY_USER` and `FE_DEPLOY_ENABLED` are
  protected, non-secret settings.
- **Use.** `scripts/deploy-static.sh` decodes the key into a private temporary directory, passes it
  to `ssh`/`scp` with `-i`, and removes it on exit through a `trap`. It never runs `set -x` or
  prints the environment.
- **Before a commit.** The husky hook runs gitleaks on the staged changes (see
  [Run pre-commit checks](#run-pre-commit-checks)).
- **In the pipeline.** `secrets-scan` (test stage, image `zricethezav/gitleaks:v8.30.1`,
  `needs: []` so it starts immediately) runs `gitleaks dir --redact --exit-code 1 .` over the
  checked-out tree and fails the pipeline on any finding, so `deploy` never runs; `--redact` prints
  the file and rule but not the secret.
  `secret_detection` additionally feeds GitLab's security report but never fails a pipeline on its
  own.
- **In the job logs.** `log-scan` (own `log-check` stage, after the tests and before `deploy`) runs
  `scripts/scan-job-logs.sh`: it downloads the log of every finished job in the pipeline through the
  GitLab API and runs gitleaks over them, so a secret printed in any log fails the pipeline and
  blocks the deploy. `log-scan-final` repeats this in `.post` on `main` to cover the `deploy` and
  `smoke-tests` logs. Logs are read as GitLab displays them, so a masked variable shows as
  `[MASKED]` and does not trigger it; only a value printed unmasked does. It needs `LOG_SCAN_TOKEN`
  (see the variables table below).

A false positive (for example a deliberately fake password in a test) is allowed with an inline
`gitleaks:allow` comment on that line, which both the pre-commit hook and `secrets-scan` respect.
Use a `.gitleaksignore` fingerprint only for content that cannot carry a comment. A real leak is
never ignored: rotate the secret first, then remove it.

### Static VM deployment

Deployment uses `scripts/deploy-static.sh`, without Docker or service restarts. Its only privileged
operation is the Ansible-provisioned frontend activation helper, invoked with non-interactive sudo.
The host is
`belief-reddit-vm.cloud.ut.ee`. Production Angular requests use same-origin `/api`; local
`ng serve` keeps using `http://localhost:8000`.

**Before enabling deployment**, coordinate shared infrastructure prerequisites using
[deployment ownership](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#deployment-ownership)
and the [deployment checklist](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#deployment-checklist).
That guide owns service topology, proxy/session integration, persistent uploads, release-directory
permissions and activation-helper provisioning. FE never copies or changes uploads.

Set these GitLab **Settings → CI/CD → Variables** for the FE project:

| Variable              | Type / protection                              | Purpose                                                                                                                               |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `SSH_PRIVATE_KEY_B64` | Variable; protected, masked and hidden         | Existing GitLab-to-VM private key, base64-encoded on one line                                                                         |
| `SSH_KNOWN_HOSTS`     | File; protected                                | VM host-key entries verified against a trusted fingerprint                                                                            |
| `SSH_DEPLOY_USER`     | Variable; protected                            | Set to `centos`, the provisioned VM account authorized by the public key                                                              |
| `FE_DEPLOY_ENABLED`   | Variable; protected                            | Set to `true` only after access and directory permissions are confirmed                                                               |
| `LOG_SCAN_TOKEN`      | Variable; masked and hidden, **not** protected | Project access token (Reporter, `read_api`) used by `log-scan` to read job logs; unprotected so feature-branch pipelines can scan too |

Do not put secrets in the repository or enable `CI_DEBUG_TRACE` for deployment. The script decodes
the key into a temporary restricted file, verifies the host with `StrictHostKeyChecking=yes`,
and removes local temporary files on exit. It neither discovers host keys blindly nor logs the key.

Build artifacts contain only browser/static files (`dist/FE/browser/`), not the Angular build's
license metadata or any backend files. Deployment downloads that build artifact after all previous
stages succeed, creates `/var/www/belief-releases/<pipeline-id>-<job-id>-<commit-sha>/`, uploads and extracts
the bundle there, then runs `sudo -n /usr/local/sbin/belief-activate-frontend "$release"` to switch
`/var/www/belief` with an atomic symlink rename after validating the release and restoring SELinux
labels. Requests never
see a half-copied release. Existing releases are retained for rollback; cleanup is a separate
operator task, not a recursive deletion in the pipeline. A retry gets a new job ID and release
directory, so an incomplete previous attempt cannot block it.

The deploy job starts automatically after all earlier pipeline stages succeed for a push or
manually launched (`web`) pipeline on the protected default branch (`main`), provided
`FE_DEPLOY_ENABLED=true`. There is no **Play** step. The protected variable remains an explicit
deployment opt-in and should only be enabled after access and directory permissions are confirmed.
The public smoke job runs automatically after deployment.

To deploy without a code change, enable the protected variable and use **Build → Pipelines → Run
pipeline** on `main`; deployment and then public smoke checks start after the pipeline checks
succeed. Protect `main` against direct pushes so push-triggered deployments are post-merge runs.
Merge-request, feature-branch, tag, and scheduled pipelines do not include deployment jobs.
The `production-frontend` resource group serializes deployments; also enable GitLab's
**Prevent outdated deployment jobs** setting to prevent older pipelines replacing newer releases.

A smoke failure fails the pipeline but does not automatically roll back a release. Review the
Playwright artifacts and coordinate an atomic symlink rollback to a retained release with the
VM owner. FE jobs never change Nginx, TLS, systemd, PostgreSQL, backend code, or persistent uploads.
No live VM deployment is performed as part of implementing these repository changes.

## Containers and Kubernetes

The frontend also runs as a container: the `Dockerfile` builds the production bundle and serves it
with non-root Nginx on port 8080. `nginx/belief.conf` follows the VM's vhost: the same security
headers, `/api/`, `/api/ws/` and `/uploads/` proxied to `belief-be:8000`, and the `index.html`
fallback. Keep the two consistent when changing either.

The application runs at <https://belief.kubernetes.devops.cs.ut.ee>, and the pipeline deploys it. The
static VM deployment is **phasing out**: its CI jobs are in `ci/vm-deploy.gitlab-ci.yml`, which the
pipeline does not include, and `scripts/deploy-static.sh` stays for reference until it is removed. The whole architecture, configuration and pipeline setup are
in the BE repo's
[Containers and Kubernetes](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/dev.md#containers-and-kubernetes).

**Traffic.** The Ingress in `k8s/belief-fe-deployment.yaml` sends all HTTPS traffic to the `belief-fe`
Service, and Nginx serves the files and proxies the backend's paths. Its
`cert-manager.io/cluster-issuer: letsencrypt-prod` annotation makes cert-manager create and renew the
certificate in the `belief-fe-tls` Secret.

**Browser caching.** Nginx sends `Cache-Control: no-cache` for `index.html` and other unhashed files, so
browsers revalidate them and a new deploy shows at once. Build files with a content hash in their name
are `public, max-age=31536000, immutable`. Responses from the backend get no added cache header.

**Building and pushing images.** The `build-image` CI job builds the `Dockerfile` with Buildah and
pushes to this project's GitLab registry, `registry.gitlab.cs.ut.ee/devops/teams/belief/fe`. Buildah
needs no Docker daemon or privileged container, which keeps the shared runners safe. The job runs
automatically on `main` and is a manual button on other branches. It logs in with the per-job
`CI_REGISTRY_USER` and `CI_REGISTRY_PASSWORD`, so no stored credential is needed.

**Tagging.** Each image is tagged with the commit's short SHA and never `latest`, so a manifest always
names one exact build. The deploy job writes the tag into `k8s/belief-fe-deployment.yaml`; the tag
committed there is only the starting point for applying by hand.

**Deploying from CI.** On `main`, after the image is built, `deploy-kubernetes` applies `k8s/` as the
`cicd-serviceaccount` and waits for the rollout, and `smoke-kubernetes` runs the smoke suite against
the public address. The protected File variable `KUBECONFIG` holds the ServiceAccount's credentials.

**Pulling from the private registry.** Pods authenticate with a read-only deploy token: Settings →
Repository → Deploy tokens, with the `read_registry` scope. Store it in a Kubernetes secret, referenced
by `imagePullSecrets` in the manifest. Never commit the token.

```bash
kubectl create secret docker-registry belief-gitlab-fe -n ns-belief-staging \
  --docker-server=registry.gitlab.cs.ut.ee \
  --docker-username='<deploy token username>' --docker-password='<deploy token>'
```

**Manifests.** `k8s/belief-fe-deployment.yaml` holds the Deployment, Service and Ingress. To apply them by
hand, apply the backend first (BE repo), because Nginx exits at startup until `belief-be` resolves. Then:

```bash
kubectl apply -f k8s/ -n ns-belief-staging
```

## Dependency updates

Version bumps come from the self-hosted **Renovate** bot rather than by hand:

- every Monday, one `Belief (FE): Update all non-major dependencies` MR with all patch/minor npm
  and CI-image updates (ranges in `../package.json` are bumped and `../package-lock.json`
  regenerated);
- the Playwright CI image and `@playwright/test` always arrive together in a separate `Playwright`
  MR, so the e2e browser matches the test runner;
- a monthly lock-file refresh for indirect dependencies;
- major updates (e.g. TypeScript, Vitest, ESLint) wait on the **Dependency Dashboard** issue until
  someone ticks them.

Review these MRs like any other: let CI (unit, build, e2e) pass, then merge. The rules are in
`../renovate.json`; the runner, token and review checklist are in the shared
[dependency updates guide](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/dependency-updates.md).
Validate a changed `renovate.json` with
`npx --yes --package renovate@44.160.1 renovate-config-validator --strict`.

## Development workflow

Use the shared [branching workflow](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md)
for Git steps and branch/commit/MR naming. FE review checks are governed by
[Testing and quality gates](conventions.md#testing-and-quality-gates).

Run the relevant FE checks before review; the complete local sequence is:

```powershell
npm run format:check
npm run lint
npm run typecheck
npm run build
npm run test:coverage
npm run docs:coverage
npm run e2e
```

## Troubleshooting

### Command not found or a dependency is missing

Make sure dependencies are installed for the current checkout:

```powershell
node --version
npm --version
npm ls --depth=0
```

If the dependency tree is inconsistent, reinstall from the lockfile:

```powershell
npm ci
```

### The dev server starts but the page does not load

Check that the application is listening on the expected port and that nothing else occupies 4200:

```powershell
npm start -- --port 4300
```

### End-to-end tests time out waiting for the server

Playwright waits up to two minutes for `http://localhost:4200`. Start the server manually in a second
terminal and confirm it responds, then rerun the suite — the config reuses an existing local server:

```powershell
npm start
curl http://localhost:4200
```

### Commit is rejected by the pre-commit hook

The hook runs ESLint and Prettier on staged files. Inspect what changed, stage the fixes, and commit
again:

```powershell
git status
npx lint-staged
```

### Coverage fails the 90% threshold

Run the report and open the HTML output to find the uncovered lines:

```powershell
npm run test:coverage
start coverage\FE\index.html
```

Add the missing unit tests rather than lowering the threshold in `../angular.json`.

### Stale build or test behavior

Clear the Angular build cache:

```powershell
Remove-Item -Recurse -Force .angular\cache
```
