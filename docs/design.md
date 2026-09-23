# BELIEF Frontend Design

## Project scope

This repository contains the frontend application for the BELIEF project. The backend lives in a
separate repository (`belief-BE`), and this frontend is intentionally scoped to the browser-facing
application that consumes the backend's API. The application currently implements one feature — the
posts feed, backed by the real backend over HTTP — and the architecture below is the standard to
follow as the remaining features (users, comments, authentication) are added.

## Application shape: single-page application

The frontend is a **single Angular single-page application**, not a set of micro-frontends. Internal
modularity comes from standalone components and lazily loaded feature routes rather than from
separately deployed bundles. This fits one team and one product surface; if a feature area later
needs independent deployment, it can be extracted from `src/application/context/` without
redesigning the component logic, because features are already self-contained and routed lazily.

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
  application/
    belief-shell.ts               # root standalone component (page shell + router outlet)
    belief-shell.html             # root template
    belief-shell.scss             # root component styles
    belief-shell.config.ts        # application providers (composition root)
    belief-shell.routes.ts        # top-level route table
    belief-shell.spec.ts          # unit tests for the root component
    belief-shell.config.spec.ts   # unit tests for the provider configuration
    belief-shell.routes.spec.ts   # unit tests for the route table
    context/
      posts/                       # posts feature (lazily loaded at the '' route)
        domain/
          post.model.ts            # Post interface and VoteDirection type — no framework/HTTP dependency
        state/
          posts-state.service.ts       # signal-based state (posts/loading/error); no HttpClient of its own
          posts-state.service.spec.ts
        data-access/
          posts-data-access.service.ts       # HttpClient calls against the backend's posts REST API
          posts-data-access.service.spec.ts
        ui/
          post-list.ts        # routed container: form + feed, wires vote events
          post-list.html       # post-list template (includes loading/error UI)
          post-list.spec.ts
          post-item.ts        # presentational single post with vote buttons
          post-item.html       # post-item template
          post-item.scss       # post-item styles
          post-item.spec.ts
          new-post-form.ts    # reactive form for composing a post
          new-post-form.html   # form template
          new-post-form.scss   # form styles
          new-post-form.spec.ts
  environments/
    environment.ts             # production defaults (same-origin API base URL)
    environment.development.ts # dev override (http://127.0.0.1:8000), swapped in via fileReplacements
  belief-app.html            # document shell
  belief-app.ts               # bootstrap entry point
  belief-app.scss             # global styles
public/                     # static assets copied verbatim into the build
e2e/
  app.spec.ts               # application shell end-to-end specs
  posts.spec.ts             # posts feature end-to-end specs (mocks the backend origin)
  smoke.spec.ts             # @smoke-tagged sanity checks
```

`src/application/belief-shell.config.ts` is the **composition root**: it assembles application-wide
providers (router, global error listeners, `provideHttpClient()`, and future interceptor providers).
It must not contain feature logic. `src/belief-app.ts` only bootstraps the root `BeliefShell`
component with that configuration.

`src/application/context/posts/` is the reference shape for a feature, split into four
responsibility layers inspired by the backend's hexagonal `core / adapter / application` layering
(see the backend's `docs/design.md`):

- **`domain/`** — plain types with no framework or HTTP dependency (`post.model.ts`).
- **`state/`** — the signal-based store components read (`posts-state.service.ts`,
  `PostsStateService`). Owns no `HttpClient`; delegates every backend call to `data-access/`.
- **`data-access/`** — the only place that talks to the backend (`posts-data-access.service.ts`,
  `PostsDataAccessService`), built on `HttpClient`. Used exclusively by `state/`.
- **`ui/`** — the routed container and presentational components (`post-list.*`, `post-item.*`,
  `new-post-form.*`). Components never call `HttpClient` directly — they inject `PostsStateService`.

Mirror this shape when adding a new feature and register it in `belief-shell.routes.ts` as a lazily
loaded route.

The backend's base URL is not hard-coded: `posts-data-access.service.ts` reads
`environment.apiBaseUrl` from `src/environments/`, which Angular's standard `fileReplacements`
mechanism swaps per build configuration (see `angular.json`) — `environment.development.ts` points at
`http://127.0.0.1:8000` for local dev, while the production `environment.ts` defaults to `''`
(same-origin).

## Routing and lazy loading

The top-level route table lives in `src/application/belief-shell.routes.ts`. Feature routes are
**lazily loaded** with `loadComponent` or `loadChildren` so that the initial bundle stays small and
stays within the production budgets configured in `angular.json` (500 kB initial warning, 1 MB
error). Eagerly importing a feature into the root component is not acceptable as a shortcut around
lazy loading.

Current routes:

| Path | Component                                    | Loading                |
| ---- | -------------------------------------------- | ---------------------- |
| `''` | `PostList` (`context/posts/ui/post-list.ts`) | Lazy (`loadComponent`) |

## Testing strategy

Tests follow the **test pyramid**:

- **Unit tests** (`src/**/*.spec.ts`) run in Node against jsdom with the Vitest runner via the
  Angular CLI `@angular/build:unit-test` builder, using the Jasmine-style `describe` / `it` /
  `expect` API and Angular's `TestBed`. They cover component behavior, services, guards, pipes, and
  configuration. These should make up the majority of the suite.
- **End-to-end tests** (`e2e/**/*.spec.ts`) run in a real Chromium browser with Playwright against
  the served application. They cover user-visible flows, routing, and rendering — not implementation
  details. `e2e/app.spec.ts` covers the application shell; `e2e/posts.spec.ts` covers the posts
  feature (loading, creating, and voting on posts, plus its error states). Because CI does not run a
  live backend instance, `posts.spec.ts` intercepts requests to the backend origin with
  `page.route(...)` and serves fixture responses, so the suite stays deterministic and independent of
  the backend being up — the same principle the backend's own tests use when stubbing external
  collaborators.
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
over `src/**/*.ts`, excluding spec files, type declarations, and `src/belief-app.ts` (the bootstrap
entry point, which is exercised end to end rather than by unit tests). `npm run test:coverage` fails
if coverage drops below the threshold, both locally and in CI. See `docs/dev.md` for the commands.

## Code and test writing standards

- **Types are required.** Strict type checking is on; `any` is not acceptable — use `unknown` when a
  type is genuinely uncertain. Prefer type inference where the type is obvious.
- **TSDoc is required on public API.** Every exported class, interface, service method, component
  input and output carries a `/** ... */` comment using `@param` and `@returns`, describing intent
  rather than restating the signature. `npm run docs` renders these into a browsable reference, and
  `npm run docs:coverage` enforces a **90% documentation-coverage minimum** in CI. Non-obvious logic
  also carries inline `//` comments explaining _why_, not _what_.
- **Naming**: components are named after their responsibility (`belief-shell.ts`, `post-list.ts`);
  selectors use the `app` prefix (`app-post-list` for components, camelCase `appHighlight` for
  directives), enforced by ESLint — the root shell is the one deliberate exception, using
  `app-belief-shell` to match its file name. File names deliberately **omit the `.component` type
  suffix**, following the Angular 20+ style guide and matching what the CLI generates — use
  `post-list.ts`, not `post-list.component.ts`. Services keep the pre-existing `.service` suffix
  (`posts-state.service.ts`, `posts-data-access.service.ts`). Test files mirror the file they test
  (`belief-shell.spec.ts` tests `belief-shell.ts`), and test names describe the behavior under test
  (`should render the application heading`), not the method name alone.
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

| Method | Path                        | Purpose                                 | Frontend consumer                   |
| ------ | --------------------------- | --------------------------------------- | ----------------------------------- |
| `GET`  | `/health`                   | Confirm the service is up               | Smoke tests                         |
| `POST` | `/posts`                    | Create a post, optionally with an image | `PostsDataAccessService.createPost` |
| `GET`  | `/posts`                    | List all posts, newest first            | `PostsDataAccessService.getPosts`   |
| `POST` | `/posts/{post_id}/upvote`   | Increment a post's upvotes              | `PostsDataAccessService.upvote`     |
| `POST` | `/posts/{post_id}/downvote` | Increment a post's downvotes            | `PostsDataAccessService.downvote`   |

`POST /posts` is sent as `multipart/form-data`, not JSON, to support the optional image file
(`title`, `content`, `author` as form fields; `image` as an optional file). See the backend's
`docs/design.md#post-posts` for the accepted image types and the 400 response for unsupported ones.

Post payload returned by the backend:

```json
{
  "id": 1,
  "title": "string",
  "content": "string",
  "author": "string",
  "upvotes": 0,
  "downvotes": 0,
  "image_url": "string or null"
}
```

> **Integration status:** the frontend **calls these endpoints directly** through
> `PostsDataAccessService`, which is built on `HttpClient` (`provideHttpClient()` in
> `belief-shell.config.ts`). `PostsStateService` calls it on construction (`GET /posts`), and every
> create/vote action is a real request whose response updates the local `posts` signal — there is no
> client-side fallback or caching beyond that signal. `PostsStateService` also exposes `loading` and
> `error` signals so `post-list.html` can show a loading state and surface request failures.

Differences from a naive 1:1 mapping, kept deliberately for now:

- **Id type.** `Post.id` is the backend's integer id (previously a client-generated
  `crypto.randomUUID()` string, used before the backend was wired up).
- **`createdAt`.** Removed. Ordering is entirely server-side (`list_posts` returns newest first);
  the frontend no longer tracks or relies on a client-side timestamp.
- **`userVote`.** Server-derived, not client-only: the backend identifies the caller via a
  `voter_id` cookie (set automatically, no login) and returns each post's `user_vote` for that
  voter. Voting is a per-voter toggle — clicking the same direction again undoes the vote, clicking
  the other direction switches it — and `userVote` in the frontend model is always the server's
  answer from the response of the last create/list/vote call, not a client-side guess.
- **`image_url` → `imageUrl`.** The backend returns `image_url` (snake_case, matching Python's
  default JSON serialization); the frontend maps this to `imageUrl` (camelCase, matching this
  project's TypeScript convention) explicitly in `PostsStateService.toPost()`. `PostDto` (in
  `posts-data-access.service.ts`) intentionally keeps the backend's `image_url` spelling, since it
  describes the wire format as sent, not the frontend's internal `Post` shape.

The backend already allows CORS requests from `http://localhost:4200`, so the two can be run
together locally without extra setup.

## Important functions and signatures

Public classes and members carry **TSDoc** comments (`/** ... */` with `@param` / `@returns`), which
is what `npm run docs` renders. The signatures below are the entry points worth knowing.

```ts
// src/application/context/posts/domain/post.model.ts

/** Which way the current voter (identified server-side by a `voter_id` cookie) has voted on a post. */
export type VoteDirection = 'up' | 'down';

/** A single post as the frontend models it, matching the backend's post payload. */
export interface Post {
  id: number;
  title: string;
  content: string;
  imageUrl: string | null;
  author: string;
  upvotes: number;
  downvotes: number;
  userVote: VoteDirection | null;
}
```

```ts
// src/application/context/posts/data-access/posts-data-access.service.ts
@Injectable({ providedIn: 'root' })
export class PostsDataAccessService {
  /** GET /posts — all posts, newest first. */
  getPosts(): Observable<PostDto[]>;

  /**
   * POST /posts — create a post, optionally with an image; sent as
   * multipart/form-data. Blank author defaults to "anonymous" server-side.
   */
  createPost(
    title: string,
    content: string,
    author: string,
    image: File | null,
  ): Observable<PostDto>;

  /** POST /posts/{id}/upvote. */
  upvote(id: number): Observable<PostDto>;

  /** POST /posts/{id}/downvote. */
  downvote(id: number): Observable<PostDto>;
}
```

```ts
// src/application/context/posts/state/posts-state.service.ts
@Injectable({ providedIn: 'root' })
export class PostsStateService {
  /** The current posts, newest first, as last loaded from the backend. Read-only for consumers. */
  readonly posts: Signal<Post[]>;

  /** Whether a request (initial load, create, or vote) is in flight. */
  readonly loading: Signal<boolean>;

  /** The message of the most recent failed request, or null if the last request succeeded. */
  readonly error: Signal<string | null>;

  /** Reload posts from the backend via PostsDataAccessService. Called once from the constructor. */
  refresh(): void;

  /** Clear the current error message. Called when the user dismisses the error banner. */
  dismissError(): void;

  /** Create a post via PostsDataAccessService and prepend the response. */
  createPost(title: string, content: string, author: string, image: File | null): void;

  /** Upvote via PostsDataAccessService; replaces the post with the backend's updated counts. */
  upvote(id: number): void;

  /** Downvote via PostsDataAccessService; replaces the post with the backend's updated counts. */
  downvote(id: number): void;
}
```

```ts
// src/application/context/posts/ui/post-item.ts
export class PostItem {
  readonly post = input.required<Post>();
  readonly upvote = output<number>();
  readonly downvote = output<number>();
}
```

```ts
// src/application/context/posts/ui/new-post-form.ts
export class NewPostForm {
  /** A user-facing message for the most recent client-side validation failure, or `null`. */
  protected readonly formError: WritableSignal<string | null>;

  /** Clear the current validation error message (dismissable error banner). */
  protected dismissError(): void;

  /**
   * Validate (title required, ≤75 chars, content-or-image required), hand a
   * valid post to PostsStateService, and reset the form — including the
   * selected image and its `<input type="file">` — so the user can write
   * another. Invalid submissions set formError instead of submitting.
   */
  protected onSubmit(): void;
}
```

```ts
// src/application/belief-shell.config.ts

/** Application-wide providers — the composition root. */
export const appConfig: ApplicationConfig;
```

```ts
// src/application/belief-shell.routes.ts

/** Top-level route table; feature routes are lazily loaded. */
export const routes: Routes;
```

`PostsStateService` is the domain-level entry point covered in isolation by unit tests, delegating
to `PostsDataAccessService` (covered separately with its own unit tests); the components above are
covered through `TestBed` unit tests and, end to end, by the Playwright suite.

## Application surface

### Root component

```ts
// src/application/belief-shell.ts
@Component({
  imports: [RouterOutlet],
  selector: 'app-belief-shell',
  styleUrl: './belief-shell.scss',
  templateUrl: './belief-shell.html',
})
export class BeliefShell {
  protected readonly title = signal('FE');
}
```

The root component renders the page shell and a `<router-outlet>`, so adding a route is sufficient
to make a feature reachable.

### Posts feature

Reachable at `/`. The user can write a post (title required, whitespace-trimmed and capped at 75
characters; content is optional as long as an image is attached — at least one of the two is
required; author optional, defaulting server-side to "anonymous") and upvote or downvote any post
in the feed. Client-side validation failures (missing/too-long title, missing content-and-image) are
shown as a dismissable error banner in `new-post-form.html`, requiring the user to click "Dismiss"
rather than auto-hiding, so the message isn't missed. On successful submission the form — including
the selected image and its file input — is reset so another post can be composed immediately. Voting
is a per-voter toggle handled entirely by the backend (a `voter_id` cookie identifies the browser,
with no login) — clicking the same direction again undoes the vote, clicking the other direction
switches it, and the pressed button state (`userVote`) is whatever the backend's response says, not
a purely client-side guess. State lives in `PostsStateService`, which delegates every backend call to
`PostsDataAccessService`; `PostList` renders the state (including loading and error states) and
forwards vote events, and `PostItem` is purely presentational.

### Application configuration

```ts
// src/application/belief-shell.config.ts
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes), provideHttpClient()],
};
```

`appConfig` is the single place where application-wide providers are registered. Backend requests
go through `provideHttpClient()`; auth interceptors will be added here once authentication exists.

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
- Vitest: `^4.0.8` pinned, resolves to 4.1.x, with jsdom `^28.0.0` (unit test runner via `@angular/build:unit-test`)
- `@vitest/coverage-istanbul`: `^4.1.11` (coverage provider)
- Playwright: 1.63 (end-to-end tests)
- ESLint: 9.x with `angular-eslint` 22.5, `typescript-eslint` 8.70, `eslint-config-prettier` 10.1
- Prettier: 3.x
- Husky: 9.x with lint-staged 17.x (pre-commit hooks)
- Compodoc: 1.x (`@compodoc/compodoc`, generated API documentation)

## Future extension points

Once the project grows, this repo will likely add:

- the remaining feature folders under `src/application/context/` (users, comments, auth), each
  sorted into `domain/state/data-access/ui/` and lazily loaded
- HTTP interceptors for auth tokens and centralized error handling, layered on the
  `provideHttpClient()` already in place
- route guards for authenticated areas
- moving uploaded post images off the backend's local disk storage before a real multi-instance
  deployment (see the backend's `docs/design.md#future-extension-points`) — no frontend change is
  expected for this, since `imageUrl` is already an opaque URL the frontend just renders
- a shared UI component library under `src/application/shared/`

## AI-assisted work

AI tooling was used to generate much of this repository's code, configuration, and documentation,
including this file. See the [AI Usage section in README.md](../README.md#ai-usage) for the full
breakdown of what was AI-written versus AI-assisted. Human review is still required before code or
documentation is treated as project truth.
