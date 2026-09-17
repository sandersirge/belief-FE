# BELIEF Frontend Design

## Project scope

This repository contains the frontend application for the BELIEF project. The backend lives in a
separate repository (`belief-BE`), and this frontend is intentionally scoped to the browser-facing
application that consumes the backend's API. The application currently implements one feature — the
posts feed, with client-side state — and the architecture below is the standard to follow as the
remaining features (users, comments, authentication) are added.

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
    app.ts                  # root standalone component (page shell + router outlet)
    app.html                # root template
    app.scss                # root component styles
    app.config.ts           # application providers (composition root)
    app.routes.ts           # top-level route table
    app.spec.ts             # unit tests for the root component
    app.config.spec.ts      # unit tests for the provider configuration
    app.routes.spec.ts      # unit tests for the route table
    features/
      posts/                # posts feature (lazily loaded at the '' route)
        post.model.ts       # Post interface and VoteDirection type
        posts.service.ts    # posts state and voting rules (root-provided)
        post-list.ts        # routed container: form + feed, wires vote events
        post-list.html      # post-list template
        post-item.ts        # presentational single post with vote buttons
        post-item.html      # post-item template
        post-item.scss      # post-item styles
        new-post-form.ts    # reactive form for composing a post
        new-post-form.html  # form template
        new-post-form.scss  # form styles
        *.spec.ts           # unit tests beside each file they test
  index.html                # document shell
  main.ts                   # bootstrap entry point
  styles.scss               # global styles
public/                     # static assets copied verbatim into the build
e2e/
  app.spec.ts               # Playwright end-to-end specs
  smoke.spec.ts             # @smoke-tagged sanity checks
```

`src/app/app.config.ts` is the **composition root**: it assembles application-wide providers
(router, global error listeners, and future HTTP/interceptor providers). It must not contain feature
logic. `src/main.ts` only bootstraps the root component with that configuration.

`src/app/features/posts/` is the reference shape for a feature: a routed container component,
presentational child components, a model, a service for state and (in future) API access, and a
`*.spec.ts` beside each file it tests. Mirror it when adding a new feature and register the feature
in `app.routes.ts` as a lazily loaded route.

## Routing and lazy loading

The top-level route table lives in `src/app/app.routes.ts`. Feature routes are **lazily loaded** with
`loadComponent` or `loadChildren` so that the initial bundle stays small and stays within the
production budgets configured in `angular.json` (500 kB initial warning, 1 MB error). Eagerly
importing a feature into the root component is not acceptable as a shortcut around lazy loading.

Current routes:

| Path | Component                                  | Loading                |
| ---- | ------------------------------------------ | ---------------------- |
| `''` | `PostList` (`features/posts/post-list.ts`) | Lazy (`loadComponent`) |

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
- **TSDoc is required on public API.** Every exported class, interface, service method, component
  input and output carries a `/** ... */` comment using `@param` and `@returns`, describing intent
  rather than restating the signature. `npm run docs` renders these into a browsable reference, and
  `npm run docs:coverage` enforces a **90% documentation-coverage minimum** in CI. Non-obvious logic
  also carries inline `//` comments explaining _why_, not _what_.
- **Naming**: components are named after their responsibility (`app.ts`, `post-list.ts`); selectors
  use the `app` prefix (`app-post-list` for components, camelCase `appHighlight` for directives),
  enforced by ESLint. File names deliberately **omit the `.component` / `.service` type suffix**,
  following the Angular 20+ style guide and matching what the CLI generates — use `post-list.ts`,
  not `post-list.component.ts`. Test files mirror the file they test (`app.spec.ts` tests `app.ts`),
  and test names describe the behavior under test (`should render the application heading`), not the
  method name alone.
- **Component size.** Keep components small and focused on a single responsibility.
- **Templates and styles live in their own files.** Every component uses `templateUrl` pointing at a
  sibling `.html` file named after the component (`post-item.ts` → `post-item.html`,
  `post-list.ts` → `post-list.html`), referenced with a path relative to the component's TypeScript
  file. A sibling `.scss` file with `styleUrl` is added only when the component actually needs
  component-scoped styles — `post-list.ts` currently has none. Inline `template:` / `styles:` strings
  are not used.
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

## API endpoints

> 📖 **Generated API reference:** the markdown below is hand-written. For an always-accurate,
> click-through reference of every component, service, interface, and route — generated from the
> source and its TSDoc comments — run `npm run docs:serve` (see `docs/dev.md`) and open
> http://127.0.0.1:8080.

### Endpoints served by this repository

**None.** This repository is a browser-side single-page application; it serves static assets, not an
HTTP API. All endpoints belong to the backend repository (`belief-BE`).

### Endpoints this frontend consumes

The backend exposes the API below. Its interactive docs are at `http://127.0.0.1:8000/docs`
(Swagger UI) while the backend is running, and the endpoint list is documented in the backend's
`docs/design.md`.

| Method | Path                        | Purpose                      | Frontend consumer (planned) |
| ------ | --------------------------- | ---------------------------- | --------------------------- |
| `GET`  | `/health`                   | Confirm the service is up    | Smoke tests                 |
| `POST` | `/posts`                    | Create a post                | `PostsService.createPost`   |
| `GET`  | `/posts`                    | List all posts, newest first | `PostsService.posts`        |
| `POST` | `/posts/{post_id}/upvote`   | Increment a post's upvotes   | `PostsService.upvote`       |
| `POST` | `/posts/{post_id}/downvote` | Increment a post's downvotes | `PostsService.downvote`     |

Post payload returned by the backend:

```json
{ "id": 1, "content": "string", "author": "string", "upvotes": 0, "downvotes": 0 }
```

> **Integration status:** the frontend is **not yet calling these endpoints.** `PostsService` holds
> posts in a client-side signal, so data is lost on reload and is not shared between browsers. The
> service is the single seam where HTTP will be introduced — components already depend on it rather
> than on `HttpClient`, so wiring the API up does not require touching the components.

Three differences must be reconciled when the integration lands, and are deliberate for now:

- **Id type.** The backend issues integer ids; the frontend generates `crypto.randomUUID()` strings
  so posts have stable keys without a server round trip. `Post.id` becomes the backend's id.
- **`createdAt`.** Frontend-only, used to order posts while they are held client-side. The backend
  orders the list itself, so this becomes redundant or must be added to the backend payload.
- **`userVote`.** Frontend-only. The backend's vote endpoints only increment a counter and have no
  concept of who voted, so vote toggling and the pressed state are currently local to the browser.

The backend already allows CORS requests from `http://localhost:4200`, so the two can be run
together locally without extra setup.

## Important functions and signatures

Public classes and members carry **TSDoc** comments (`/** ... */` with `@param` / `@returns`), which
is what `npm run docs` renders. The signatures below are the entry points worth knowing.

```ts
// src/app/features/posts/post.model.ts

/** Which way the current user has voted on a post. */
export type VoteDirection = 'up' | 'down';

/** A single post as the frontend models it. */
export interface Post {
  id: string;
  content: string;
  author: string;
  upvotes: number;
  downvotes: number;
  createdAt: Date;
  userVote: VoteDirection | null;
}
```

```ts
// src/app/features/posts/posts.service.ts
@Injectable({ providedIn: 'root' })
export class PostsService {
  /** The current posts, newest first. Read-only for consumers. */
  readonly posts: Signal<Post[]>;

  /** Create a post and prepend it. Blank author defaults to "anonymous". */
  createPost(content: string, author: string): void;

  /** Upvote a post; upvoting an already-upvoted post removes the vote. */
  upvote(id: string): void;

  /** Downvote a post; downvoting an already-downvoted post removes the vote. */
  downvote(id: string): void;
}
```

```ts
// src/app/features/posts/post-item.ts
export class PostItem {
  readonly post = input.required<Post>();
  readonly upvote = output<string>();
  readonly downvote = output<string>();
}
```

```ts
// src/app/features/posts/new-post-form.ts
export class NewPostForm {
  /** Hand a valid post to PostsService and reset the form. */
  protected onSubmit(): void;
}
```

```ts
// src/app/app.config.ts

/** Application-wide providers — the composition root. */
export const appConfig: ApplicationConfig;
```

```ts
// src/app/app.routes.ts

/** Top-level route table; feature routes are lazily loaded. */
export const routes: Routes;
```

`PostsService` is the domain-level entry point covered in isolation by unit tests; the components
above are covered through `TestBed` unit tests and, end to end, by the Playwright suite.

## Application surface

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

The root component renders the page shell and a `<router-outlet>`, so adding a route is sufficient
to make a feature reachable.

### Posts feature

Reachable at `/`. The user can write a post (content required, author optional) and upvote or
downvote any post in the feed. Votes are exclusive and can be undone by clicking the active vote
again. State lives in `PostsService`; `PostList` renders it and forwards vote events, and `PostItem`
is purely presentational.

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
- Compodoc: 1.x (`@compodoc/compodoc`, generated API documentation)

## Future extension points

Once the project grows, this repo will likely add:

- the remaining feature folders under `src/app/features/` (users, comments, auth) with lazily loaded
  routes
- an API layer using `provideHttpClient()` with interceptors for auth tokens and error handling,
  replacing the client-side state in `PostsService`
- route guards for authenticated areas
- environment-based configuration for the backend base URL
- a shared UI component library under `src/app/shared/`

## AI-assisted work

AI tooling was used to generate much of this repository's code, configuration, and documentation,
including this file. See the [AI Usage section in README.md](../README.md#ai-usage) for the full
breakdown of what was AI-written versus AI-assisted. Human review is still required before code or
documentation is treated as project truth.
