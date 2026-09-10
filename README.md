# BELIEF — Frontend (FE)

Frontend service for the BELIEF project (a Reddit-like platform), built with Angular + TypeScript.

## Tech Stack

- **Language/Framework:** Angular + TypeScript
- **Repo structure:** Multi-repo — this repository contains the Frontend only.
  - Backend: `belief-BE`
  - Infra (Kubernetes): TBA

## Local Environment

- **IDE:** VSCode / WebStorm

### Getting Started

> This is a scaffold — the goal at this stage is to have a minimal app that runs locally without errors

## Branching & Merge Strategy

We use a **feature-branch workflow** to keep development organized and reduce the risk of unstable code reaching `main`.

- `main` always contains the latest stable, working version of the application.
- Each ticket/feature is developed on its own branch, created from `main`.
- Branch naming follows the ticket/feature it implements:
  - `feature/user-registration`
  - `feature/create-post`
  - `fix/comment-validation`
- A developer works on their ticket exclusively within its branch and commits there.
- Once a ticket is fully implemented and tested, the developer opens a **Pull Request (PR)** targeting `main`.
- Another team member reviews the PR. Requested changes are addressed before merging.
- Once the PR is approved and passes CI, it is merged into `main`.
- The feature branch is deleted after merging.
- Branches are regularly rebased/updated from `main` on longer-running tickets to minimize conflicts.

**Basic workflow:**
`main → create ticket branch → develop & test → Pull Request → code review → merge into main → delete branch`

## Code Quality & Tooling
> Tools we are planning to use in the BE of the project

| Area                         | Tool                                |
|------------------------------|-------------------------------------|
| Unit testing                 | `Jasmine + Karma`                   |
| E2E testing                  | `Playwright`                        |
| Linting                      | `ESLint`                            |
| Formatting                   | `Prettier`                          |
| Type checking                | `TypeScript compiler`               |
| Code coverage                | `Istanbul / Angular coverage`       |
| Dependency/security scanning | GitLab (built-in)                   |
| Pre-commit checks            | `Husky / lint-staged` or `pre-commit` |
| CI/CD                        | GitLab CI/CD                        |
| Code quality (optional)      | SonarQube / SonarCloud              |


## CI/CD

- Pipeline is defined in `.gitlab-ci.yml`.
- Runs automatically on every push to `main`.
- Current stage(s): 

## Development Workflow

1. Pull the latest `main`.
2. Create a new branch for your ticket.
3. Develop and test locally.
4. Push your branch — this triggers the CI pipeline.
5. Open a Merge Request into `main`.
6. Address review feedback.
7. Merge once approved and CI passes; delete the branch.

## Documentation

- `README.md` — this file (setup & workflow overview)
- *Technical design document — TBD*
- *Development document (local run/test instructions) — TBD*

# FE

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.7.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
