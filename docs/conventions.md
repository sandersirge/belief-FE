# BELIEF Frontend Contribution Conventions

## Table of contents

- [Architecture boundaries](#architecture-boundaries)
- [TypeScript and Angular](#typescript-and-angular)
- [File and symbol naming](#file-and-symbol-naming)
- [Components and templates](#components-and-templates)
- [Documentation and comments](#documentation-and-comments)
- [Testing and quality gates](#testing-and-quality-gates)
- [Accessibility](#accessibility)
- [Contribution workflow](#contribution-workflow)

## Architecture boundaries

Keep features cohesive under `src/application/context/<feature>/` and follow the existing
responsibility boundaries:

- `domain/` contains framework-independent domain models and rules.
- `state/` owns feature state, orchestration, and pure state transformations. Coordinate network
  requests and lifecycle here, but delegate HTTP transport to data-access services.
- `data-access/` owns API transport and wire DTOs. It translates backend responses to application
  models where appropriate.
- `ui/` contains routed containers and focused presentational components. Components consume
  feature state/actions and do not call `HttpClient` directly.
- `realtime/` owns WebSocket transport and event contracts where a feature needs them.
- `src/application/shared/` contains reusable UI and services that have no feature-specific
  ownership.

The posts feature is the reference implementation: `FeedStore` owns signals and reconciliation
state, `FeedCoordinator` coordinates the route lifecycle and actions, `PostsDataAccessService`
performs HTTP calls, and UI components consume the coordinator. Preserve those ownership boundaries
when extending it. Keep `belief-shell.config.ts` as the application composition root and register
new pages through lazy routes in `belief-shell.routes.ts`.

## TypeScript and Angular

- Keep TypeScript strict. Do not use `any`; use `unknown` when a value's type is not known, and
  narrow it before use. Prefer inference when the type is obvious.
- Give each named custom application type or interface its own feature-local file. Do not combine
  unrelated types or create barrel re-exports. Keep domain models, API DTOs, realtime events and UI
  state types in their appropriate folders. Test/E2E helper types and anonymous or inferred
  structural values are exceptions and do not need standalone model files.
- Use standalone components, directives and pipes. Angular 22 defaults components to standalone;
  do not add NgModules or explicitly set `standalone: true`.
- Use signals for local state, `computed()` for derived state and `model()` for two-way bound
  component state. Use `input()` and `output()` instead of the corresponding decorators. Use
  `set()` or `update()` rather than mutating a signal.
- Use `inject()` for dependencies. Design services around a single responsibility and provide
  application-wide singletons in the root scope. Prefer Angular's `@Service` decorator for new
  singleton services; existing services may retain their established decorator.
- Do not configure change detection explicitly; `OnPush` is the Angular 22 default.
- Put host bindings and listeners in the decorator's `host` object, not `@HostBinding` or
  `@HostListener`.
- Use native template control flow (`@if`, `@for`, `@switch`), `class` and `style` bindings (not
  `ngClass`/`ngStyle`), and the async pipe for observables. Keep templates declarative and move
  derived logic into signals, computed values or component methods.
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. Where they do not fit, use reactive
  forms; do not introduce template-driven forms.
- Use `NgOptimizedImage` for static images. It does not support inline base64 images.

## File and symbol naming

Use the role suffixes already established in the application:

| Role                          | File pattern                                                                | Example                        |
| ----------------------------- | --------------------------------------------------------------------------- | ------------------------------ |
| Component and companions      | `.component.ts`, `.component.html`, `.component.scss`, `.component.spec.ts` | `post-list.component.ts`       |
| Injectable service/store      | `.service.ts`, `.service.spec.ts`                                           | `feed-coordinator.service.ts`  |
| Named application model/type  | `.model.ts`                                                                 | `post-realtime-event.model.ts` |
| API wire data-transfer object | `.dto.ts`                                                                   | `post.dto.ts`                  |
| Validation helper             | `.validator.ts`                                                             | `password-policy.validator.ts` |
| Pure helper                   | `.util.ts`                                                                  | `post-reconciliation.util.ts`  |

Keep templates and styles in sibling files when used; a component may keep a small template or
focused styles inline. Tests use the role-bearing source basename, and test names describe behavior
rather than only naming the method. Component selectors use the `app` prefix; directive selectors
use camelCase.

These files intentionally keep their framework/build roles instead of a component/service suffix:
`src/belief-app.html`, `src/belief-app.ts`, `src/belief-app.scss`,
`belief-shell.config.ts`/`belief-shell.routes.ts` and their specs, environment files and tooling
configuration. Test/E2E helper types need no `.model.ts`; E2E files retain flow-based names. Do not
rename symbols or selectors solely to match a filename suffix. Keep existing filenames that
already follow their role convention.

## Components and templates

Keep components small and responsible for one UI concern. Use inline templates for small focused
components; use sibling `.component.html` files for larger templates and add sibling SCSS only when
component-scoped styling is needed. Template/style paths are relative to the component TypeScript
file. Prefer native semantic elements and native browser behavior over custom interaction plumbing.

## Documentation and comments

Document the public API with TSDoc: exported classes and interfaces, service methods, and component
inputs/outputs need descriptions that explain intent rather than repeat declarations. Use `@param`
and `@returns` tags where applicable. `npm run docs` generates the browsable Compodoc reference;
`npm run docs:coverage` enforces at least 90% TSDoc coverage. Add inline comments only to explain
non-obvious reasoning—why a behavior is required, not what the next line does.

## Testing and quality gates

Follow the test pyramid. Put unit tests beside their source as `*.spec.ts`; use Angular `TestBed`
and the configured Vitest runner for behavior and state tests. Use Playwright for browser-visible
flows and accessible-role/name selectors; mock external API and WebSocket dependencies for
deterministic local/CI tests. Keep the `@smoke` suite short, read-only and suitable for a running
deployment.

Before requesting review, run the relevant checks from `docs/dev.md`. CI is authoritative and
requires formatting, lint, type checks, build, unit tests at **90% minimum statement/branch/function/
line coverage**, the **90% TSDoc coverage** gate, Playwright E2E tests, GitLab SAST and secret
detection, and the blocking gitleaks `secrets-scan` job. Do not lower a gate to make a change pass.

## Accessibility

Accessibility is a functional requirement: meet WCAG 2.1 AA, including contrast, visible focus,
keyboard operation, accessible names and appropriate live-region semantics. Prefer native semantic
markup; add ARIA only when native HTML does not express the needed semantics. Angular template
accessibility lint and browser tests are required, but do not replace axe checks.

This checkout does not currently install or run axe, so no automated axe pass is claimed. Run axe
checks with the project's approved accessibility process before considering accessibility
verification complete; report this tooling gap rather than treating lint or E2E as equivalent.

## Contribution workflow

Use the shared [trunk-based branch, commit and merge-request policy](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/branching.md).
The FE validation commands and pre-commit behavior are maintained in
[dev.md](dev.md#development-workflow); do not duplicate them here.
