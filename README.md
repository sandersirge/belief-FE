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
  - Infrastructure/deployment: see the [shared deployment guide](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md)

## Local Environment

- **IDE:** WebStorm / VSCode

### Getting Started

Prerequisites: Node.js 24 LTS (24.15+) with npm 12, and Git. Install Node.js with the standalone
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

```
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

AI (Claude) was used throughout this repository. Its use was as follows:

**Written primarily by AI (then reviewed, run, and verified by the developer):**

- The initial Angular scaffold and the `package.json` / `package-lock.json` dependency pins.
- The posts feature — `src/application/context/posts/` (`domain/post.model.ts`,
  `state/feed-coordinator.service.ts`, `state/feed-store.service.ts`, `data-access/posts-data-access.service.ts`, `ui/post-list.component.ts`,
  `ui/post-item.component.ts`, `ui/post-form.component.ts`) — and its unit tests, including the later title/image
  extension (`FormData` submission, `title`/`imageUrl` fields, and image rendering in `post-item`).
- The navy/cyan visual redesign and error-handling UX (the design-token palette in
  `src/belief-app.scss`, the shared `src/application/shared/ui/error-toast/` component, and the
  per-field validation styling in `post-form.component.ts`/`post-form.component.html`/
  `post-form.component.scss`), driven by explicit visual and
  behavioral direction from the developer (a reference screenshot and written specification of the
  desired colors, hover states, and validation messaging).
- The application shell and composition root: `belief-shell.component.ts`, `belief-shell.component.html`,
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
- Stages are `build`, `lint`, `type-check`, `test`, `e2e`, `deploy` and `smoke`.
- Regular jobs build/check/test the FE; when `FE_DEPLOY_ENABLED=true`, deployment starts
  automatically after successful checks on protected `main` push/web pipelines, followed by public
  smoke checks.
- See [dev.md](docs/dev.md#gitlab-cicd) for actual jobs, artifacts and badge interpretation,
  and [Static VM deployment](docs/dev.md#static-vm-deployment) for FE variables and release mechanics.

## Development Workflow

FE validation commands are documented in [dev.md](docs/dev.md#development-workflow); day-to-day
Git steps and naming conventions are the shared policy in
[belief-docs/docs/branching.md](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md).

## Current Status

- [x] Public feed and authenticated account/post/privacy/realtime integration implemented
- [x] Local quality tooling, source documentation, SAST and secret detection configured
- [x] Static release deployment and deployed read-only smoke workflow configured
- [x] Matching auth/realtime backend revision verified in production (feed, account, images and live updates over HTTPS on the VM)
- [ ] Automated axe checks — not installed; see [accessibility](docs/conventions.md#accessibility)
- [ ] SonarQube / SonarCloud — optional, not set up
