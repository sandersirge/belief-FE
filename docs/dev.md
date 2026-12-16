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
- [Tool versions](#tool-versions)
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
  - [Image scanning and SBOM](#image-scanning-and-sbom)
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

- **Node.js 24 LTS** (`../.gitlab-ci.yml` shows the exact version CI runs).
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
  nvm install 24
  nvm use 24
  ```

  On macOS/Linux use [nvm](https://github.com/nvm-sh/nvm) the same way
  (`nvm install 24 && nvm use 24`).

Then open a **new** terminal, upgrade npm and confirm the versions:

```powershell
npm install -g npm@12
node --version
npm --version
```

`node --version` should print `v24.x` and `npm --version` `12.x`.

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

The Content-Security-Policy rules (keep `inlineCritical` off, never loosen `script-src`) are in
[Containers and Kubernetes](#containers-and-kubernetes), under **Security headers**.

To build the production bundle into `dist/`:

```powershell
npm run build
```

To rebuild continuously in development mode without serving:

```powershell
npm run watch
```

## Tool versions

Dependency declarations are in `../package.json`, and exact versions are in `../package-lock.json`.
Renovate keeps changing those, so the docs do not repeat them.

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
$env:E2E_BASE_URL = "https://belief.kubernetes.devops.cs.ut.ee"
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
        helm["validate-helm<br/>lint, kubeconform, pluto"]
        docslint["docs-lint<br/>Prettier, markdownlint"]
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
        direction TB
        image["build-image<br/>manual on other branches"] --> scan["scan-image<br/>Trivy, SBOM"]
    end
    subgraph s5["log-check"]
        logscan["log-scan"]
    end
    subgraph s6["staging"]
        direction TB
        deploy["deploy-staging<br/>Helm"]:::mainOnly --> smoke["smoke-staging"]:::mainOnly
    end
    subgraph s7["production"]
        direction TB
        prod["deploy-production<br/>manual, same image"]:::mainOnly --> smokeprod["smoke-production"]:::mainOnly
    end
    subgraph s8["release"]
        direction TB
        restore["restore-staging<br/>after smoke-staging fails"]:::mainOnly
        rollback["rollback-staging<br/>rollback-production<br/>manual"]:::mainOnly
    end
    subgraph s9["post-log-check"]
        logscanfinal["log-scan-final<br/>runs even after a failure"]:::mainOnly
    end
    s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7 --> s8 --> s9
    classDef mainOnly stroke-width:3px,stroke-dasharray:6 3
```

Dashed boxes run only on protected `main` (a push or a manual "Run pipeline"). `validate-helm` runs on every
push, branches included. `secrets-scan` has `needs: []`, so it starts as soon as the pipeline does instead of
waiting for the earlier stages, and each smoke test waits for its own environment's deploy (`needs:`). The BE
pipeline has the same stages and job names.

**Docs-only pipelines.** A push that changes only Markdown (`*.md` anywhere, `docs/`) runs only `docs-lint`
(Prettier and markdownlint over every `*.md`, configured in `../.prettierrc` and `../.markdownlint-cli2.jsonc`).
The `workflow:` rules in `../.gitlab-ci.yml` decide this: on `main` a push is compared with the previous push,
on other branches with `main`; a manual "Run pipeline" always runs in full. A Markdown file inside a code folder
(`src/`, `helm/`, `e2e/`, ...) still counts as code, and a docs-only `main` pipeline has no rollback buttons.
Run the same check locally with `npx prettier@3.10.1 --check "**/*.md"` and `npx markdownlint-cli2@0.24.2`.

Node jobs share the `.node` template, which runs `npm ci`; jobs that run only on protected `main` use
`.on-main`. What the jobs run:

| Job                                        | Runs                                                                                                                                                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`                                    | The production build, checking that `dist/FE/browser/index.html` exists                                                                                                                            |
| `lint`                                     | `npm run lint`, `npm run format:check` and `npm run docs:coverage` (90 % TSDoc coverage)                                                                                                           |
| `type-check`                               | `npm run typecheck`                                                                                                                                                                                |
| `unit-tests`                               | `npm run test:coverage` (90 % gate); the Cobertura report feeds GitLab and the README badge (green from 50 %)                                                                                      |
| `e2e-tests`                                | Playwright, `@smoke` specs included, in Microsoft's image; reports kept a week. Bump its image tag in `../.gitlab-ci.yml` with every `@playwright/test` update                                     |
| `sast`, `secret_detection`, `secrets-scan` | GitLab's analyzers and gitleaks (see [Secrets detection](#secrets-detection))                                                                                                                      |
| `validate-helm`                            | Lints and renders the chart for staging and production, then kubeconform and Pluto (see [Containers and Kubernetes](#containers-and-kubernetes))                                                   |
| `docs-lint`                                | Prettier and markdownlint over every Markdown file                                                                                                                                                 |
| `build-image`                              | Buildah builds and pushes the image tagged with the short SHA (see [Containers and Kubernetes](#containers-and-kubernetes))                                                                        |
| `scan-image`                               | Trivy scans the pushed image, keeps a CycloneDX SBOM and a JSON report, and fails on a fixable CRITICAL finding, which blocks the deploy (see [Image scanning and SBOM](#image-scanning-and-sbom)) |
| `smoke-staging`, `smoke-production`        | `npm run smoke` against the staging or production address: `/api/health`, posts loading, console errors and uploaded images, read-only                                                             |

The deploy and rollback jobs (`deploy-staging`, `deploy-production`, `restore-staging`,
`rollback-staging`, `rollback-production`) are described in
[Containers and Kubernetes](#containers-and-kubernetes).

### Secrets detection

Secrets never live in the repository or in job output:

- **Storage.** `KUBECONFIG` is a protected GitLab File variable (Settings → CI/CD → Variables), scoped
  to the `staging` and `production` environments, so only the deploy, restore and rollback jobs of
  protected `main` pipelines receive it. No job runs `set -x` or prints the environment.
- **Before a commit.** The husky hook runs gitleaks on the staged changes (see
  [Run pre-commit checks](#run-pre-commit-checks)).
- **In the pipeline.** `secrets-scan` (test stage, gitleaks image,
  `needs: []` so it starts immediately) runs `gitleaks dir --redact --exit-code 1 .` over the
  checked-out tree and fails the pipeline on any finding, so the deploy never runs; `--redact` prints
  the file and rule but not the secret.
  `secret_detection` additionally feeds GitLab's security report but never fails a pipeline on its
  own.
- **In the job logs.** `log-scan` (own `log-check` stage, after the tests and before `staging`) runs
  `scripts/scan-job-logs.sh`: it downloads the log of every finished job in the pipeline through the
  GitLab API and runs gitleaks over them, so a secret printed in any log fails the pipeline and
  blocks the deploy. `log-scan-final` repeats this in the last stage, `post-log-check`, on `main` to cover the deploy and
  smoke logs. Logs are read as GitLab displays them, so a masked variable shows as
  `[MASKED]` and does not trigger it; only a value printed unmasked does. It needs `LOG_SCAN_TOKEN`,
  a project access token (Reporter, `read_api`) marked masked but not protected, so feature-branch
  pipelines can scan too.

A false positive (for example a deliberately fake password in a test) is allowed with an inline
`gitleaks:allow` comment on that line, which both the pre-commit hook and `secrets-scan` respect.
Use a `.gitleaksignore` fingerprint only for content that cannot carry a comment. A real leak is
never ignored: rotate the secret first, then remove it.

### Image scanning and SBOM

`scan-image` runs [Trivy](https://trivy.dev) on every image `build-image` pushes, the same job as in the
BE pipeline; the BE guide's
[Image scanning and SBOM](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/dev.md#image-scanning-and-sbom)
explains the tool choice, the SBOM and triage. What differs here:

- **What is in the image.** The final stage is `nginx/nginx-unprivileged:stable-alpine` plus the
  built static files. The Angular app's npm packages are compiled into the bundle and are not packages in
  the image, so `sbom.cdx.json` lists the Alpine packages and nginx.
- **A second SBOM for the npm packages.** `sbom-npm.cdx.json` comes from `package-lock.json` (`trivy fs`,
  without devDependencies): the packages whose code is in the bundle the browser runs. It is an
  inventory, so it fails nothing; updates for them come from Renovate (see
  [Dependency updates](#dependency-updates)).
- **Fixing a finding** in the image means a newer base image. Renovate pins the `Dockerfile` base image
  by digest (`pinDigests` in `renovate.json`), so each rebuilt `stable-alpine` image arrives as its own
  MR, where `scan-image` checks it; merging that MR is the usual fix. A long stretch without such MRs is
  a sign the image has stopped updating. The first scan found 5 fixable CRITICAL
  findings because the image had moved to `nginx/nginx-unprivileged` after 1.30.6 and the old
  `nginxinc/` name was never updated again; the `Dockerfile` now uses the new name.
- **What it finds now.** On 15 December 2026 (`scan-image` of
  [pipeline #100057](https://gitlab.cs.ut.ee/devops/teams/belief/FE/-/pipelines/100057), image `92d59fa6`,
  Alpine 3.24.4): no CRITICAL finding, so nothing blocks. Three HIGH findings are one BusyBox issue,
  CVE-2026-140044 (information disclosure in BusyBox's HTTP daemon), in `busybox`, `busybox-binsh` and
  `ssl_client` 1.37.0-r31, and one MEDIUM is `zlib` 1.3.2-r1 (CVE-2026-4738). Both have fixed Alpine
  packages (1.37.0-r32, 1.4-r0). The image never starts BusyBox's HTTP daemon, nginx serves the files, so the
  HIGH one is most likely not reachable (**P**). How we handle them: they arrive with the next rebuilt
  `stable-alpine` base image through Renovate, as above; if no such MR comes, bump the base image by hand.
- **Accepted findings** go in `.trivyignore`, with a reason, who decided and a review date.
- **In an incident**, when the scan blocks a fix that has to go out now: add the finding to
  `.trivyignore` with a review date a few days ahead and the incident's number, deploy, then fix the
  base image and remove the line. The same as in the BE guide.

## Containers and Kubernetes

The frontend also runs as a container: the `Dockerfile` builds the production bundle and serves it
with non-root Nginx on port 8080. `nginx/belief.conf` holds the security headers, proxies `/api/`,
`/api/ws/` and `/uploads/` to `belief-be:8000`, and falls back to `index.html`.

The application runs at <https://belief.kubernetes.devops.cs.ut.ee>, and the pipeline deploys it. The whole
architecture, configuration and pipeline setup are in the BE repo's
[Containers and Kubernetes](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/dev.md#containers-and-kubernetes).
The former VM deployment is [archived in belief-docs](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/archive/vm-deployment/README.md).

**Traffic.** The Helm-rendered Ingress sends all HTTPS traffic to the `belief-fe` Service, and Nginx serves
the files and proxies the backend's paths. Nginx redirects plain HTTP to HTTPS
using the `X-Forwarded-Proto` header that Traefik sets. The Ingress's
`cert-manager.io/cluster-issuer: letsencrypt-prod` annotation makes cert-manager create and renew the
certificate in the `belief-fe-tls` Secret.

**Browser caching.** Nginx sends `Cache-Control: no-cache` for `index.html` and other unhashed files, so
browsers revalidate them and a new deploy shows at once. Build files with a content hash in their name
are `public, max-age=31536000, immutable`. Responses from the backend get no added cache header.

**Proxy timeouts.** Nginx waits 2 s to connect to a backend pod (`/api/`, `/uploads/` and the WebSocket)
and, for `/api/` and `/uploads/`, 10 s between two reads of its answer, instead of its 60 s defaults; the
WebSocket keeps `proxy_read_timeout 1h`. The backend's own database limits end in a 503 before that: no
database work starts after 5 s of a request, and the last call is cut off by the statement timeout (2 s)
or the TCP timeout on a dead server (3 s), so about 8 s at worst (**P**; pool 2 s, connect 3 s, lock 1 s
and the rest in BE `docs/design.md`). The 10 s therefore only cut off a hung backend pod, with a 504; an
unreachable pod gives a 502 after 2 s. A 504 is counted where users see it, in the edge SLI from Traefik,
while the backend records the same request under its own status when it finally answers.

**Security headers.** `nginx/belief.conf` sets `Content-Security-Policy`, `X-Content-Type-Options`,
`X-Frame-Options` and `Referrer-Policy`. Two rules keep the XSS protection intact:

- **Never add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`**; it stays `'self'`. Angular only
  needs `'unsafe-inline'` in `style-src`, because it inserts component styles at runtime, and inline
  styles cannot run code.
- **Keep critical-CSS inlining off** (`inlineCritical: false` in `angular.json`): with it on, the
  production `index.html` would need inline code that the policy blocks.

Get the team's approval before changing the policy. To try a stricter policy,
temporarily rename the header to `Content-Security-Policy-Report-Only`, deploy it and check the browser
console through sign-in, posting, voting and live updates. There is no report collector.

**Building and pushing images.** The `build-image` CI job builds the `Dockerfile` with Buildah and
pushes to this project's GitLab registry, `registry.gitlab.cs.ut.ee/devops/teams/belief/fe`. Buildah
needs no Docker daemon or privileged container, which keeps the shared runners safe. The job runs
automatically on `main` and is a manual button on other branches. It logs in with the per-job
`CI_REGISTRY_USER` and `CI_REGISTRY_PASSWORD`, so no stored credential is needed.

**Tagging.** Each image is tagged with the commit's short SHA and never `latest`, so a manifest always
names one exact build. The deploy jobs pass the same tag to Helm with `--set image.tag=$CI_COMMIT_SHORT_SHA`;
production never rebuilds the image.

**Helm chart.** `helm/belief-fe/` packages the Deployment, Service and Ingress for both environments.
Shared settings live in `values.yaml`; `values-staging.yaml` and `values-prod.yaml` set only the
hostname and two replicas; the deploy jobs pass the namespace with `--namespace`. With more than
one replica the chart also adds a PodDisruptionBudget (`minAvailable: 1`), so a node drain keeps one
frontend pod serving. `validate-helm` (`static-analysis` stage, `../scripts/validate-helm.sh`) lints and renders both configurations on every push,
then checks them with kubeconform and scans deprecated APIs with Pluto. It has no build or cluster dependency. Helm, kubeconform and
Pluto are pinned and checked against their SHA-256 by `../scripts/install-deploy-tools.sh` (the same script and versions as BE).

**Graceful shutdown.** When a pod is terminated, Kubernetes first removes it from the Service, and the
preStop hook (`sleep 5`, `frontend.preStopSleepSeconds`) keeps Nginx running while Traefik stops sending
it new requests. Then Nginx gets `SIGQUIT`, the stop signal of the `nginx-unprivileged` base image, which
is a graceful stop: it closes idle connections and finishes in-flight requests, for at most 20 s
(`worker_shutdown_timeout` in `nginx/nginx.conf`). 5 s plus 20 s fits in the 30 s
`terminationGracePeriodSeconds`, so a rolling update should drop no requests (**P**; the BE repo's
[rolling-update check](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/dev.md#containers-and-kubernetes)
recorded 0 failed of 43 requests to `/` during a frontend restart on 2 December). The course's chaos pod
kill does not wait for the preStop hook (the kill logs `PreStopHook failed`).

**Requests and limits.** Each frontend pod requests 50m CPU and 32Mi memory, with limits of 200m and
128Mi (`frontend.resources` in `values.yaml`). Nginx serving static files and proxying `/api` needs
little CPU and a few MiB of memory, so the requests are small and the limits leave room for spikes
(**P**; no CPU or memory use under load is measured for the frontend). Two pods and one rollout pod use
0.6 CPU of limits, which fits the namespace's 4-CPU quota together with the backend's five 300m pods and
the database: 3.4 of 4 CPU (the arithmetic is in the BE repo's Autoscaling paragraph).

**Deploying from CI.** `deploy-staging` upgrades staging automatically after the image build and waits
for the rollout. `smoke-staging` then checks the staging hostname. `deploy-production` is
manual and requires both staging jobs to succeed; `smoke-production` then checks the production hostname. It uses the production environment scope and protected
production `KUBECONFIG`; the chart never receives secrets as Helm values. The production backend must be deployed
first, because frontend Nginx resolves `belief-be:8000` during startup and `/api` traffic has no separate
frontend-side backend address.

**Rollback.** Existing releases deploy with `--rollback-on-failure --wait --timeout 5m`, so a release
that does not get ready returns to its previous revision and the job fails; the first install into a
namespace omits the flag so a failure cannot uninstall the adopted objects (`--take-ownership
--force-conflicts`). If `smoke-staging` fails after a good rollout, `restore-staging` goes back one
revision. The manual `rollback-staging` and `rollback-production` jobs run `helm rollback belief-fe 0`.
A rollback does not undo database changes.

**Probes.** Nginx answers `/healthz` itself with `200 ok`, without the disk or the backend, and both the
liveness and readiness probes use it. The backend's and database's probes are in the BE repo's
[Containers and Kubernetes](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/dev.md#containers-and-kubernetes).

**Pulling from the private registry.** Pods authenticate with a read-only deploy token: Settings →
Repository → Deploy tokens, with the `read_registry` scope. Store it in a Kubernetes secret, referenced
by `imagePullSecrets` in the manifest. Never commit the token.

```bash
kubectl create secret docker-registry belief-gitlab-fe -n ns-belief-staging \
  --docker-server=registry.gitlab.cs.ut.ee \
  --docker-username='<deploy token username>' --docker-password='<deploy token>'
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
