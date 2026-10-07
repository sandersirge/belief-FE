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
  - Infra (Kubernetes): TBA

## Local Environment

- **IDE:** WebStorm / VSCode

### Getting Started

```powershell
# Install application and development dependencies (also enables local Git hooks)
npm install

# Install the browser used by end-to-end tests (once per machine)
npx playwright install chromium

# Run the app locally
npm start
```

The app will be running at `http://localhost:4200`. Check it's working by opening:

```
http://localhost:4200
```

You should see a heading reading `Welcome to Belief Reddit!` and a form for writing a post. Submitting
one adds it to the feed, where it can be upvoted or downvoted.

This frontend consumes the backend's posts API (`belief-BE`) — see
[design.md](docs/design.md#api-endpoints) for the endpoint list and the current integration status.
To run both applications together locally, see
[belief-docs/docs/full-stack-setup.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/full-stack-setup.md).

To browse the generated API reference for this codebase (components, services, interfaces, routes),
start the documentation web server:

```powershell
npm run docs:serve
```

and open `http://127.0.0.1:8080`.

## Documentation

Documentation is split by purpose:

| File                        | Purpose                                                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [README.md](README.md)      | Project overview, quick start, branching workflow, tooling summary, and current status.                                                                                                                                        |
| [design.md](docs/design.md) | Frontend scope and architecture, component and state conventions, folder structure, routing, API endpoints, important function signatures, testing strategy, accessibility requirements, stack versions, and extension points. |
| [dev.md](docs/dev.md)       | Step-by-step clone and environment setup, running with hot reload, browser access, generated API docs, unit tests, coverage, end-to-end tests, linting, formatting, type checks, pre-commit hooks, CI, and troubleshooting.    |

Start with `docs/dev.md` when setting up a local environment, and `docs/design.md` when learning how
the frontend is structured. Documentation and analysis that spans more than this one repo (branching
strategy, full-stack local setup, stack/architecture analysis, delivery metrics) lives in the
separate `belief-docs` repo instead of being duplicated here.

## AI Usage

AI (Claude) was used throughout this repository. Its use was as follows:

**Written primarily by AI (then reviewed, run, and verified by the developer):**

- The initial Angular scaffold and the `package.json` / `package-lock.json` dependency pins.
- The posts feature — `src/application/context/posts/` (`domain/post.model.ts`,
  `state/posts-state.service.ts`, `data-access/posts-data-access.service.ts`, `ui/post-list.ts`,
  `ui/post-item.ts`, `ui/post-form.ts`) — and its unit tests, including the later title/image
  extension (`FormData` submission, `title`/`imageUrl` fields, and image rendering in `post-item`).
- The navy/cyan visual redesign and error-handling UX (the design-token palette in
  `src/belief-app.scss`, the shared `src/application/shared/ui/error-toast/` component, and the
  per-field validation styling in `post-form.ts`/`.html`/`.scss`), driven by explicit visual and
  behavioral direction from the developer (a reference screenshot and written specification of the
  desired colors, hover states, and validation messaging).
- The application shell and composition root: `belief-shell.ts`, `belief-shell.html`,
  `belief-shell.config.ts`, `belief-shell.routes.ts`.
- The Playwright end-to-end and `@smoke` suites (`e2e/`) and their configuration.
- Tooling configuration: `eslint.config.mjs`, `.prettierrc`, coverage thresholds in `angular.json`,
  `tsconfig.e2e.json`, `tsconfig.doc.json`, `.husky/pre-commit`, lint-staged config, and
  `.gitlab-ci.yml`.
- This documentation set (`README.md`, [design.md](docs/design.md), [dev.md](docs/dev.md)) and the
  TSDoc comments in the source files.

**Where AI assisted rather than authored:**

- Architecture decisions (single-page application vs micro-frontends, signal state vs a store
  library, Vitest as the unit test runner) — AI presented trade-offs; the developer chose.
- Debugging dependency-resolution, coverage-threshold, and CI pipeline failures.
- Reviewing the docs for gaps and inconsistencies against project requirements.

**Human responsibility:** every command in these documents was executed locally by the developer, and
all tests, linting, type checks, and the running application were verified before anything was
committed. AI output is not treated as project truth until reviewed.

## Branching & Merge Strategy

We use a **trunk-based workflow**: only **one feature branch is active at a time**, and it must
**live for at most one day** before merging back into `main`. Branches are named
`feature-Belief-FE-{description}` / `fix-Belief-FE-{description}`, commits start with
`Belief: {description}`, and merge requests are titled `Belief (FE): {task description}`.

The full workflow (review requirements, protected `main`, pipeline gating, and the day-to-day
pull/branch/commit/push/merge steps) is shared across every BELIEF repo and documented once in
[belief-docs/docs/branching.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md),
rather than being duplicated here.

## Code Quality & Tooling

> Tools currently in use for the frontend, unless marked optional. Local commands are in
> [dev.md](docs/dev.md).

| Area                         | Tool                                  |
| ---------------------------- | ------------------------------------- |
| Unit testing                 | `Vitest` (Angular CLI test builder)   |
| E2E testing                  | `Playwright`                          |
| Smoke testing                | `Playwright` (`@smoke`-tagged subset) |
| Linting                      | `ESLint` + `angular-eslint`           |
| Formatting                   | `Prettier`                            |
| Type checking                | `TypeScript compiler`                 |
| Code coverage                | `Istanbul` (Angular coverage)         |
| Dependency/security scanning | GitLab (built-in)                     |
| Pre-commit checks            | `Husky` + `lint-staged`               |
| API documentation            | `Compodoc` (TSDoc)                    |
| CI/CD                        | GitLab CI/CD                          |
| Code quality (optional)      | SonarQube / SonarCloud                |

## CI/CD

- Pipeline is defined in `.gitlab-ci.yml`.
- `build`, `lint`, `type-check`, `test`, and `e2e` run on every push, to any branch (no
  `rules`/`only`/`except` restricting them — GitLab's default pipeline trigger behavior).
- Active stage(s): `build`, `lint`, `type-check`, `test`, `e2e`
- CI builds the production bundle, enforces ESLint and a non-mutating Prettier check, runs the
  TypeScript compiler, publishes Istanbul coverage reports (90% minimum, see
  [design.md](docs/design.md)), and runs the Playwright end-to-end suite (which includes the
  `@smoke` subset). The README badge above reflects the `unit-tests` job's result on `main`, colored
  green at 50%+ and red below it.
- The build publishes `dist/FE/browser/` as an artifact. Non-Docker deployment atomically switches
  `/var/www/belief` to a completed static release on the VM, then runs public HTTPS/API smoke checks.
  The deploy job is a blocking manual action in push or manually launched pipelines on protected
  `main` and requires `FE_DEPLOY_ENABLED=true`; the public smoke checks run after deployment. This
  allows redeployment without a new code change through **Build → Pipelines → Run pipeline**. Keep
  the flag disabled until VM access and directory permissions are confirmed. See
  [dev.md](docs/dev.md#static-vm-deployment) for prerequisites and GitLab variables.

## Development Workflow

Day-to-day steps (pull, branch, develop, test, push, open a Merge Request, merge) are documented in
[dev.md](docs/dev.md#development-workflow); the underlying branch naming, commit message, and merge
request title conventions are the shared policy in
[belief-docs/docs/branching.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md).

## Current Status

- [x] App running locally (`npm start` serves the app on `http://localhost:4200`)
- [x] Dependencies pinned in `package.json` / `package-lock.json`
- [x] Linting (ESLint + `angular-eslint`, including template accessibility rules) set up
- [x] Formatting (Prettier) — local commands and CI check
- [x] Type checking (TypeScript compiler) — app, unit test, and e2e configs
- [x] Unit testing (Vitest via the Angular CLI test builder) set up
- [x] Code coverage (Istanbul) — 90% threshold enforced locally and in CI
- [x] E2E testing (Playwright) — smoke suite running locally and in CI
- [x] Smoke testing (Playwright `@smoke` subset) — initial configuration in place, expands as the application grows
- [x] Dependency/security scanning (GitLab SAST) — enabled
- [x] Pre-commit checks — Husky + lint-staged (installed automatically by `npm install`)
- [x] API documentation (Compodoc + TSDoc) — `npm run docs:serve`
- [x] CI/CD pipeline (`build`, `lint`, `type-check`, `test`, `e2e` stages) — set up
- [x] Backend API integration — `PostsStateService`/`PostsDataAccessService` call the real backend over HTTP (`GET/POST /posts` with title + optional image, upvote/downvote)
- [ ] SonarQube / SonarCloud — optional, not set up
