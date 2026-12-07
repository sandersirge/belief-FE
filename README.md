# BELIEF — Frontend (FE)

[![pipeline status](https://gitlab.cs.ut.ee/devops/teams/belief/FE/badges/main/pipeline.svg)](https://gitlab.cs.ut.ee/devops/teams/belief/FE/-/pipelines?ref=main)
[![coverage report](https://gitlab.cs.ut.ee/devops/teams/belief/FE/badges/main/coverage.svg?job=unit-tests&min_good=50&min_acceptable=50&min_medium=50&key_text=coverage)](https://gitlab.cs.ut.ee/devops/teams/belief/FE/-/commits/main)

Frontend application for the BELIEF project (a Reddit-like platform), built with Angular and
TypeScript.

## Table of contents

- [Tech Stack](#tech-stack)
- [Local Environment](#local-environment)
  - [Getting Started](#getting-started)
- [Documentation](#documentation)
- [AI Usage](#ai-usage)
- [Branching & Merge Strategy](#branching--merge-strategy)
- [Code Quality & Tooling](#code-quality--tooling)
- [CI/CD](#cicd)
- [Development Workflow](#development-workflow)
- [Current Status](#current-status)

## Tech Stack

- **Language/Framework:** Angular 22 + TypeScript 6
- **Architecture:** Single-page application built from standalone components with signal-based state
  and lazily loaded feature routes — see [design.md](docs/design.md) for details.
- **Repo structure:** Multi-repo — this repository contains the frontend only.
  - Backend: `belief-BE`
  - Shared/cross-repo docs: `belief-docs`
  - Infrastructure/deployment: Kubernetes, at <https://belief.kubernetes.devops.cs.ut.ee>; see the
    [shared deployment guide](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md)
    and [Containers and Kubernetes](docs/dev.md#containers-and-kubernetes)

## Local Environment

- **IDE:** WebStorm / VSCode

### Getting Started

Prerequisites: Node.js 24 LTS with npm 12, and Git. Install Node.js with the standalone
installer, Chocolatey (`choco install nodejs-lts`) or nvm — see
[dev.md](docs/dev.md#install-nodejs-and-npm) for each option.

```powershell
# Install application and development dependencies (also enables local Git hooks)
npm install

# Install the browser used by end-to-end tests (once per machine)
npx playwright install chromium

# Run the app locally
npm start
```

The app will be running at `http://localhost:4200`. Check it's working by opening:

```text
http://localhost:4200
```

You should see a public feed beneath the **Belief Reddit** brand. Use the **Account** icon to
register, log in, change your password or log out. Visitors can browse; post creation, voting and
owner privacy actions require authentication. See [design.md](docs/design.md) for FE architecture
and interaction behavior, and [conventions.md](docs/conventions.md) for contribution rules.

This frontend consumes the backend's API (`belief-BE`) — see the
[shared endpoint list](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#api-endpoints)
and [FE integration design](docs/design.md#authentication-and-realtime-contract).
To run both applications together locally, see
[belief-docs/docs/full-stack-setup.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/full-stack-setup.md).
The frontend emits no metrics; application metrics come from the backend (see the shared
[metrics and monitoring](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#metrics-and-monitoring)
notes).

For the generated frontend source reference, see [Browse the API documentation](docs/dev.md#browse-the-api-documentation).

## Documentation

Documentation is split by purpose:

| File                                  | Purpose                                                                                                                                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [README.md](README.md)                | Project overview, quick start, branching workflow, tooling summary, and current status.                                                                                                                                     |
| [design.md](docs/design.md)           | Frontend architecture, folder structure, routing, protocol mapping, session/feed lifecycle, visual behavior and extension points.                                                                                           |
| [dev.md](docs/dev.md)                 | Step-by-step clone and environment setup, running with hot reload, browser access, generated API docs, unit tests, coverage, end-to-end tests, linting, formatting, type checks, pre-commit hooks, CI, and troubleshooting. |
| [conventions.md](docs/conventions.md) | Canonical contribution rules for architecture, TypeScript/Angular, naming, TSDoc, tests, accessibility, quality gates, and workflow.                                                                                        |

Start with `docs/dev.md` when setting up a local environment, and `docs/design.md` when learning how
the frontend is structured. See `docs/conventions.md`
for the required contribution practices. Documentation and analysis that spans more than this one
repo lives in `belief-docs`: [API/auth/realtime contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md),
[full-stack setup](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/full-stack-setup.md),
[deployment integration](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md)
and [branching policy](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md).

## AI Usage

AI was used throughout this repository, by every team member, always with a person reviewing,
running and testing the result before it was committed.

**Tools.**

| Who                 | Tool                                                                |
| ------------------- | ------------------------------------------------------------------- |
| Sander Sirge        | Claude (Anthropic); from October 2026 Claude Code (Claude Opus 5.5) |
| Ralf Andreas Vendel | GitHub Copilot in auto mode (GPT-6)                                 |
| Georg Lumila        | GitHub Copilot in auto mode (GPT-6)                                 |
| Renovate bot        | No AI: automated dependency-update merge requests                   |

**Per area.** "Generated" means the AI wrote the first version from the developer's specification;
"assisted" means the developer wrote the change with AI suggestions and help.

| Area                               | Main files                                                                                                                            | People (from Git history) | AI use                                                                                                                                                                                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scaffold, dependencies, tooling    | `package.json`, `angular.json`, `tsconfig*.json`, `eslint.config.mjs`, `.prettierrc`, `.markdownlint-cli2.jsonc`, `.husky/pre-commit` | Sander, Georg             | Generated with Claude; gitleaks hook written with Claude Code; Georg's changes assisted by Copilot                                                                                                                                                                                                            |
| CI/CD pipeline                     | `.gitlab-ci.yml`                                                                                                                      | Sander, Ralf, Georg       | Generated with Claude; teammates' changes assisted by Copilot; `secrets-scan` written with Claude Code; the stage layout shared with BE, `smoke-production`, `restore-staging`, `rollback-production`, `docs-lint`, the docs-only pipelines and `scripts/install-deploy-tools.sh` written with GitHub Copilot |
| Containers and Kubernetes          | `Dockerfile`, `.dockerignore`, `nginx/`, `k8s/`, `helm/belief-fe/`                                                                    | Sander, Georg             | Written with Claude Code and GitHub Copilot, including the week 11 Nginx `/healthz` endpoint, week 13 Helm chart/prod deployment, and H5 staging HA/PDB/Nginx graceful shutdown                                                                                                                               |
| Application shell and routing      | `belief-shell.*`, `belief-app.ts`, `environments/`                                                                                    | Sander, Ralf, Georg       | Generated with Claude; Ralf's shell changes and Georg's wildcard redirect route assisted by Copilot                                                                                                                                                                                                           |
| Posts feed, form and voting        | `context/posts/` (`domain/`, `data-access/`, `state/`, `ui/`)                                                                         | Georg, Sander, Ralf       | Georg's first post form and like/dislike work and Ralf's title/image and authenticated feed rewrite assisted by Copilot; Sander's restructure and validation generated with Claude                                                                                                                            |
| Visual redesign and error toast    | `src/belief-app.scss`, `shared/ui/error-toast/`, post-form styles                                                                     | Sander                    | Generated with Claude from Sander's reference screenshot and written specification                                                                                                                                                                                                                            |
| Accounts, sign-in, password change | `context/auth/`                                                                                                                       | Ralf                      | Assisted by Copilot                                                                                                                                                                                                                                                                                           |
| Live updates (WebSocket)           | `context/posts/realtime/`                                                                                                             | Ralf                      | Assisted by Copilot                                                                                                                                                                                                                                                                                           |
| Feed paging ("load more")          | `context/posts/` (`data-access/`, `state/`, `post-list.component.*`)                                                                  | Sander                    | Written with Claude Code (Dec 2026): cursor pages, live-event placement, button and tests                                                                                                                                                                                                                     |
| Navbar and notifications           | `shared/ui/navbar/`, `shared/ui/notifications/`                                                                                       | Ralf                      | Assisted by Copilot                                                                                                                                                                                                                                                                                           |
| Loading screen and modal polish    | `shared/ui/splash/`, `context/auth/`, `src/belief-app.scss`                                                                           | Sander                    | Generated with Claude Code: loading screen, hover easing, in-modal errors, required markers and live requirement checklists                                                                                                                                                                                   |
| Parallax scenes and feed intro     | `shared/ui/parallax/`, `shared/ui/scroll-top/`, `feed-intro.*`, `public/parallax/`, `public/favicon.svg`                              | Sander                    | Generated with Claude Code from Sander's description: SVG scenes, scroll-driven animation, letter-by-letter intro, post fading, logo glow and scroll-to-top button                                                                                                                                            |
| Private posts                      | `post-item.component.*`, `posts-data-access.service.ts`                                                                               | Georg, Sander             | Georg's privacy toggle assisted by Copilot; Sander's segmented Public/Private control generated with Claude                                                                                                                                                                                                   |
| XSS tests and CSP build            | `auth-panel.component.spec.ts`, `post-item.component.spec.ts`, `angular.json` (`inlineCritical`)                                      | Ralf, Georg               | Assisted by Copilot                                                                                                                                                                                                                                                                                           |
| End-to-end and smoke suites        | `e2e/`, `playwright.config.ts`                                                                                                        | Sander, Ralf, Georg       | Generated with Claude; teammates' additions assisted by Copilot                                                                                                                                                                                                                                               |
| Documentation and TSDoc            | `README.md`, `docs/`, TSDoc comments                                                                                                  | Sander, Ralf, Georg       | Mostly generated with Claude/Claude Code; teammates' edits (e.g. the CSP paragraph) assisted by Copilot                                                                                                                                                                                                       |

**In the code.** Every source file with AI involvement starts with an `AI assistance:` note (a
header comment in TypeScript, SCSS, HTML, YAML and shell files) naming the tool and who used it, so
the attribution stays next to the code it describes. JSON files cannot hold comments and are covered
by the table above.

**How AI output was checked.** Architecture choices (single-page application vs. micro-frontends,
signal state vs. a store library, Vitest as the unit test runner) were made by the team after the AI
laid out the trade-offs. Every command in these documents was run by the developer, and tests,
linting, type checks and the running application were verified before committing; CI then repeats
the checks on every push. AI output is not treated as project truth until a person has reviewed it.

**Where AI did well and where it fell short.** The frontend's phase 3 changes were small: the Nginx
`/healthz` endpoint, the probes and the stricter uploads smoke test, all written with Claude Code and
correct on the first deploy. One shortcoming shows up here too: a Renovate MR with a green pipeline
was nearly merged with Buildah 1.45.1, which cannot build images on the course runners, because image
builds are a manual job on branches. Running the build by hand found it, and Buildah stays on 1.43
until the upstream fix. The full evaluation, with examples of where AI did well and where it fell
short, is in the [BE README](https://gitlab.cs.ut.ee/devops/teams/belief/BE#ai-usage).

## Branching & Merge Strategy

We use the shared **trunk-based workflow**. Branch naming, commit/MR conventions, review,
protected `main`, pipeline gating and day-to-day Git steps are documented once in
[belief-docs/docs/branching.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md),
rather than being duplicated here.

## Code Quality & Tooling

Vitest, Playwright, ESLint/angular-eslint, Prettier and TypeScript cover local quality checks;
Husky/lint-staged checks staged files, and Compodoc generates TSDoc reference documentation.
GitLab runs SAST and secret detection, and a blocking gitleaks `secrets-scan` job fails the pipeline
on any secret (not a configured dependency-scanning job); husky also runs gitleaks before each commit.
See [dev.md](docs/dev.md#tooling-status) for the tooling inventory and commands, and
[conventions.md](docs/conventions.md#testing-and-quality-gates) for required gates.

## CI/CD

- Pipeline is defined in `.gitlab-ci.yml`.
- Stages are `build`, `static-analysis`, `test`, `docker`, `log-check`, `staging`, `production`, `release` and `post-log-check`, the same as the BE pipeline.
- Regular jobs build/check/test the FE; `validate-helm` (in `static-analysis`) renders and lints the staging and production chart independently of image builds, with checksum-verified tools from `scripts/install-deploy-tools.sh`.
- A docs-only push (only Markdown changed) runs just `docs-lint` (Prettier and markdownlint); see [dev.md](docs/dev.md#gitlab-cicd).
  On protected `main`, the `staging` stage deploys automatically after the checks and the image build (`deploy-staging`), followed by the read-only smoke suite (`smoke-staging`); if it fails, `restore-staging` rolls staging back. In the `production` stage, `deploy-production` is manual and requires both staging jobs to succeed, followed by `smoke-production`. `rollback-staging` and `rollback-production` are manual buttons in every `main` pipeline except docs-only ones.
  Helm chart changes trigger the main release pipeline.
- See [dev.md](docs/dev.md#gitlab-cicd) for actual jobs, artifacts and badge interpretation,
  and [Containers and Kubernetes](docs/dev.md#containers-and-kubernetes) for the deployment.

## Development Workflow

FE validation commands are documented in [dev.md](docs/dev.md#development-workflow); day-to-day
Git steps and naming conventions are the shared policy in
[belief-docs/docs/branching.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md).

## Current Status

- [x] Public feed and authenticated account/post/privacy/realtime integration implemented
- [x] Local quality tooling, source documentation, SAST and secret detection configured
- [x] Blocking gitleaks secret scanning in the husky hook and CI, CSP-compatible production build
      (no inline scripts or styles in `index.html`) and unknown-URL redirect to the feed
- [x] Automatic Kubernetes deployment and deployed read-only smoke workflow configured
- [x] Nginx `/healthz` endpoint with liveness and readiness probes; the smoke test requires uploaded
      images, which now persist on a volume in the backend
- [x] Matching auth/realtime backend revision verified in production (feed, account and live updates over HTTPS on Kubernetes)
- [ ] Automated axe checks — not installed; see [accessibility](docs/conventions.md#accessibility)
- [ ] SonarQube / SonarCloud — optional, not set up
