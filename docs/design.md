# BELIEF Frontend Design

## Project scope

This repository contains the frontend application for the BELIEF project. The backend lives in a
separate repository (`belief-BE`), and this frontend is intentionally scoped to the browser-facing
application that consumes the backend's API. At this stage the application is a scaffold with a
single root component and an empty route table; the architecture below is the standard to follow as
real features (users, posts, comments) are added.

## Application shape: single-page application

The frontend is a **single Angular single-page application**, not a set of micro-frontends. Internal
modularity comes from standalone components and lazily loaded feature routes rather than from
separately deployed bundles. This fits one team and one product surface; if a feature area later
needs independent deployment, it can be extracted from `src/app/features/` without redesigning the
component logic, because features are already self-contained and routed lazily.

## Architecture pattern: standalone components with signal state

The frontend follows Angular's modern standalone + signal architecture. There are no `NgModule`
declarations. State lives in signals, derived state in `computed()`, and cross-component state in
injectable services provided in the root injector.

Rules for this pattern in this repo:

- **Standalone only.** Every component, directive, and pipe is standalone. Do not add `NgModule`s,
  and do not set `standalone: true` explicitly — it is the default in Angular 22.
- **Signals for state.** Component state uses `signal()`, derived state uses `computed()`, and
  two-way bound inputs use `model()`. Do not use `mutate`; use `set` or `update`.
- **Inputs and outputs as functions.** Use `input()` and `output()` rather than the `@Input()` and
  `@Output()` decorators.
- **No host decorators.** Host bindings and listeners go in the `host` object of the `@Component` or
  `@Directive` decorator, not in `@HostBinding` / `@HostListener`.
- **Services are single-responsibility and injected with `inject()`.** Singletons are provided in
  the root injector; do not use constructor parameter injection.
- **Templates stay declarative.** Use the native control flow (`@if`, `@for`, `@switch`), `class` and
  `style` bindings (not `ngClass` / `ngStyle`), and the `async` pipe for observables. Keep logic out
  of templates — move it into `computed()` or a method.
- **Components do not talk to HTTP directly.** API access goes through a service; components consume
  the service.
- **Change detection is not configured per component.** `OnPush` is the default in Angular 22 and
  must not be set explicitly.

## Folder structure

```
src/
  app/
    app.ts                  # root standalone component
    app.html                # root template
    app.scss                # root component styles
    app.config.ts           # application providers (composition root)
    app.routes.ts           # top-level route table
    app.spec.ts             # unit tests for the root component
    app.config.spec.ts      # unit tests for the provider configuration
    app.routes.spec.ts      # unit tests for the route table
  index.html                # document shell
  main.ts                   # bootstrap entry point
  styles.scss               # global styles
public/                     # static assets copied verbatim into the build
e2e/
  app.spec.ts               # Playwright end-to-end specs
```

`src/app/app.config.ts` is the **composition root**: it assembles application-wide providers
(router, global error listeners, and future HTTP/interceptor providers). It must not contain feature
logic. `src/main.ts` only bootstraps the root component with that configuration.

When adding a new feature (e.g. posts), mirror this shape under `src/app/features/posts/`: a routed
container component, presentational child components, a service for API access, and a `*.spec.ts`
beside each file it tests. Add the feature to `app.routes.ts` as a lazily loaded route.

## Routing and lazy loading

The top-level route table lives in `src/app/app.routes.ts`. Feature routes are **lazily loaded** with
`loadComponent` or `loadChildren` so that the initial bundle stays small and stays within the
production budgets configured in `angular.json` (500 kB initial warning, 1 MB error). Eagerly
importing a feature into the root component is not acceptable as a shortcut around lazy loading.

## Testing strategy

Tests follow the **test pyramid**:

- **Unit tests** (`src/**/*.spec.ts`) run in Node against jsdom with the Vitest runner via the
  Angular CLI `@angular/build:unit-test` builder, using the Jasmine-style `describe` / `it` /
  `expect` API and Angular's `TestBed`. They cover component behavior, services, guards, pipes, and
  configuration. These should make up the majority of the suite.
- **End-to-end tests** (`e2e/**/*.spec.ts`) run in a real Chromium browser with Playwright against
  the served application. They cover user-visible flows, routing, and rendering — not implementation
  details.
- **Smoke tests** (`e2e/smoke.spec.ts`, tagged `@smoke`) are a small, fast, read-only subset of the
  Playwright suite that verifies a _running instance_ is alive and sane: the shell is served, the
  root component is attached, and the page renders without console errors. They answer "did this
  release come up correctly?", not "is the logic correct?". Because they are tagged rather than kept
  in a separate framework, they run as part of the normal end-to-end suite locally and can also be
  run on their own against a deployed environment.

The initial smoke configuration is in place with the two checks above; it is expected to expand as
the application grows — for example to cover backend reachability, authentication, and the critical
user journey of each new feature area, once those exist.

**Coverage target: 90% minimum**, enforced through `coverageThresholds` on the `test` target in
`angular.json` for statements, branches, functions, and lines. Coverage is measured with Istanbul
over `src/**/*.ts`, excluding spec files, type declarations, and `src/main.ts` (the bootstrap entry
point, which is exercised end to end rather than by unit tests). `npm run test:coverage` fails if
coverage drops below the threshold, both locally and in CI. See `docs/dev.md` for the commands.

## Code and test writing standards

- **Types are required.** Strict type checking is on; `any` is not acceptable — use `unknown` when a
  type is genuinely uncertain. Prefer type inference where the type is obvious.
- **Naming**: components are named after their responsibility (`app.ts`, `post-list.ts`); selectors
  use the `app` prefix (`app-post-list` for components, camelCase `appHighlight` for directives),
  enforced by ESLint. File names deliberately **omit the `.component` / `.service` type suffix**,
  following the Angular 20+ style guide and matching what the CLI generates — use `post-list.ts`,
  not `post-list.component.ts`. Test files mirror the file they test (`app.spec.ts` tests `app.ts`),
  and test names describe the behavior under test (`should render the application heading`), not the
  method name alone.
- **Component size.** Keep components small and focused on a single responsibility. Prefer inline
  templates for small components; when using external templates or styles, reference them with paths
  relative to the component's TypeScript file.
- **Forms.** Prefer Signal Forms (`@angular/forms/signals`) for new forms. Where Signal Forms do not
  fit, use reactive forms; template-driven forms are not used.
- **Images.** Use `NgOptimizedImage` for static images (it does not apply to inline base64 images).
- **Formatting and linting** are enforced by Prettier and ESLint (`angular-eslint` rules for both
  TypeScript and templates); see `docs/dev.md` for local commands.

## Accessibility

Accessibility is a functional requirement, not a polish step:

- The application must meet **WCAG 2.1 AA** minimums, including color contrast, visible focus
  indicators, and keyboard operability.
- Templates must pass the `angular-eslint` template accessibility rules, which run as part of
  `npm run lint` and block the pipeline on failure.
- End-to-end tests locate elements by accessible role and name (for example
  `page.getByRole('heading', { level: 1 })`), so that a broken accessibility tree also breaks the
  test suite.
- New interactive markup uses native semantic elements first; ARIA attributes are added only when a
  native element cannot express the semantics.

## Application surface

> The application currently has no API integration. The surface below describes what exists today and
> is updated as features land.

### Route table

`src/app/app.routes.ts` exports an empty `Routes` array. The root component renders a
`<router-outlet>`, so adding a route is sufficient to make a feature reachable.

### Root component

```ts
// src/app/app.ts
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('FE');
}
```

### Application configuration

```ts
// src/app/app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes)],
};
```

`appConfig` is the single place where application-wide providers are registered. Backend access will
be added here via `provideHttpClient()` and interceptors once the API integration begins.

## Tech stack and versions

The repo pins the following versions in `../package.json` (exact resolved versions are in
`../package-lock.json`):

Runtime dependencies:

- Angular: 22.1 (`@angular/common`, `compiler`, `core`, `forms`, `platform-browser`, `router`)
- RxJS: 7.8
- tslib: 2.3

Build and tooling:

- Node.js: 24.15 (the version used by CI); npm 12.0.2 via the `packageManager` field
- TypeScript: 6.0
- Angular CLI / build: 22.1.7
- Vitest: 4.1 with jsdom 28 (unit test runner via `@angular/build:unit-test`)
- `@vitest/coverage-istanbul`: 4.1 (coverage provider)
- Playwright: 1.63 (end-to-end tests)
- ESLint: 9.x with `angular-eslint` 22.5, `typescript-eslint` 8.70, `eslint-config-prettier` 10.1
- Prettier: 3.x
- Husky: 9.x with lint-staged 17.x (pre-commit hooks)

## Future extension points

Once the project grows, this repo will likely add:

- feature folders under `src/app/features/` (users, posts, comments, auth) with lazily loaded routes
- an API layer using `provideHttpClient()` with interceptors for auth tokens and error handling
- route guards for authenticated areas
- environment-based configuration for the backend base URL
- a shared UI component library under `src/app/shared/`

## AI-assisted work

AI tooling was used to help generate the initial scaffold, tooling configuration, and this
documentation. Human review is still required before code or documentation is treated as project
truth.
