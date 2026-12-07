# BELIEF Frontend Design

## Table of contents

- [Project scope](#project-scope)
- [Application shape: single-page application](#application-shape-single-page-application)
- [Architecture pattern: standalone components with signal state](#architecture-pattern-standalone-components-with-signal-state)
- [Folder structure](#folder-structure)
- [Routing and lazy loading](#routing-and-lazy-loading)
- [Testing strategy](#testing-strategy)
- [Contribution conventions](conventions.md)
- [API endpoints](#api-endpoints)
  - [Endpoints served by this repository](#endpoints-served-by-this-repository)
  - [Endpoints this frontend consumes](#endpoints-this-frontend-consumes)
- [Authentication and realtime contract](#authentication-and-realtime-contract)
  - [Session and authentication](#session-and-authentication)
  - [Posts and permissions](#posts-and-permissions)
  - [Bidirectional live updates](#bidirectional-live-updates)
  - [Cross-origin and deployment requirements](#cross-origin-and-deployment-requirements)
  - [Deployment requirements and remaining limitations](#deployment-requirements-and-remaining-limitations)
- [Important functions and signatures](#important-functions-and-signatures)
- [Application surface](#application-surface)
  - [Root component](#root-component)
  - [Posts feature](#posts-feature)
  - [Application configuration](#application-configuration)
- [Visual design](#visual-design)
- [XSS mitigation](#xss-mitigation)
- [Error handling and notifications](#error-handling-and-notifications)
- [Tech stack and versions](#tech-stack-and-versions)
- [Future extension points](#future-extension-points)
- [AI-assisted work](#ai-assisted-work)

## Project scope

This repository contains the frontend application for the BELIEF project. The backend lives in a
separate repository (`belief-BE`), and this frontend is intentionally scoped to the browser-facing
application that consumes the backend's API. The application implements the posts feed and
first-party authentication UI. The
[shared API contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#verification-and-scope)
records the matching backend branch, verification date and production caveat.

## Application shape: single-page application

The frontend is a **single Angular single-page application**, not a set of micro-frontends. Internal
modularity comes from standalone components and lazily loaded feature routes rather than from
separately deployed bundles. This fits one team and one product surface; if a feature area later
needs independent deployment, it can be extracted from `src/application/context/` without
redesigning the component logic, because features are already self-contained and routed lazily.

## Architecture pattern: standalone components with signal state

The frontend follows Angular's modern standalone + signal architecture. There are no `NgModule`
declarations. State lives in signals, derived state in `computed()`, and cross-component state in
injectable services. The normative TypeScript, Angular, architecture, naming, testing and
accessibility rules are maintained in [conventions.md](conventions.md).

## Folder structure

```text
src/
  application/
    belief-shell.component.ts               # root standalone component (page shell + router outlet)
    belief-shell.component.html             # root template
    belief-shell.component.scss             # root component styles
    belief-shell.config.ts        # application providers (composition root)
    belief-shell.routes.ts        # top-level route table
    belief-shell.component.spec.ts          # unit tests for the root component
    belief-shell.config.spec.ts   # unit tests for the provider configuration
    belief-shell.routes.spec.ts   # unit tests for the route table
    shared/
      ui/
        error-toast/
          error-toast.component.ts          # lifecycle adapter; publishes errors/info to shared queue
          error-toast.component.spec.ts
        notifications/
          notification.model.ts        # one named interface per file
          notification-kind.model.ts
          notification-queue.service.ts  # lifecycle ownership and unique dismissal ids
          notification-viewport.component.ts # shared queue view: shell corner, or inline in the open modal
          notification-viewport.component.scss
          signed-out-notice.component.ts # renderless signed-out notification publisher
          signed-out-notice.component.spec.ts
        navbar/belief-navbar.component.ts  # sticky centered h1, logo glow and right account icon
        parallax/parallax-background.component.ts  # two decorative night scenes behind the page
        parallax/parallax-background.component.scss  # scroll-driven layer shifts and scene change
        parallax/parallax-background.component.spec.ts
        scroll-top/scroll-top-button.component.ts  # back-to-top button after the first scene
        scroll-top/scroll-top-button.component.scss
        scroll-top/scroll-top-button.component.spec.ts
        splash/splash-screen.component.ts  # decorative loading screen (brand + slogan)
        splash/splash-screen.component.scss
        splash/splash-screen.component.spec.ts
        splash/splash-state.service.ts     # tells other components when the loading screen has gone
    context/
      posts/                       # posts feature (lazily loaded at the '' route)
        domain/
          post.model.ts            # Post interface — no framework/HTTP dependency
          vote-direction.model.ts       # VoteDirection type
        state/
          feed-coordinator.service.ts # HTTP/session/reconnect orchestration and route lifecycle
          feed-store.service.ts           # signals, epochs, pending actions and snapshot journal
          feed-request-token.model.ts   # ordering captured before each request
          post-reconciliation.util.ts  # pure mapping and event reduction
          feed-coordinator.service.spec.ts
        data-access/
          post.dto.ts             # authorized wire representation
          posts-data-access.service.ts       # HttpClient calls against the backend's posts REST API
          posts-data-access.service.spec.ts
        ui/
          feed-intro.component.ts       # text over the first scene, fading in letter by letter
          feed-intro.component.scss
          feed-intro.component.spec.ts
          feed-title.component.ts       # "Your Feed" heading, animated once it scrolls into view
          feed-title.component.scss
          feed-title.component.spec.ts
          post-list.component.ts        # routed container: intro + form + feed, wires vote events
          post-list.component.html       # post-list template (includes loading/error UI)
          post-list.component.scss       # post-list block styling (form/posts section surfaces)
          post-list.component.spec.ts
          post-item.component.ts        # presentational single post with vote buttons
          post-item.component.html       # post-item template
          post-item.component.scss       # post-item styles (card surface + hover/focus glow)
          post-item.component.spec.ts
          post-form.component.ts         # reactive form for composing a post
          post-form.component.html        # form template
          post-form.component.scss        # form styles (field validation + hover/focus glow)
          post-form.component.spec.ts
        realtime/
          posts-realtime.service.ts # authenticated WebSocket updates with reconnect
          post-realtime-event.model.ts
          realtime-connection-state.model.ts
      auth/
        domain/auth-user.model.ts
        domain/credential-requirements.ts # username/password rules shared by validators and checklists
        domain/credential-requirements.spec.ts
        domain/password-policy.validator.ts # backend-compatible validation helper
        domain/password-policy.validator.spec.ts
        data-access/auth-data-access.service.ts
        state/session-store.service.ts    # viewer/readiness/revision, synchronous invalidation
        state/auth-actions.service.ts # HTTP actions and stale-request guards
        state/auth-actions.service.spec.ts
        state/auth-action.model.ts
        state/auth-error.util.ts        # safe pure error mapping
        state/auth-error.util.spec.ts
        ui/auth-mode.model.ts
        ui/account-dialog.component.ts      # native modal beneath account icon
        ui/account-dialog.component.scss
        ui/account-dialog.component.spec.ts
        ui/auth-panel.component.ts           # login, registration, logout, password change
        ui/auth-panel.component.html
        ui/auth-panel.component.scss
        ui/auth-panel.component.spec.ts
        ui/requirement-checklist.component.ts # live rule list with progress bar (registration)
        ui/requirement-checklist.component.scss
        ui/requirement-checklist.component.spec.ts
  environments/
    environment.ts             # production defaults (same-origin API base URL)
    environment.development.ts # dev override (http://localhost:8000), swapped in via fileReplacements
  belief-app.html            # document shell
  belief-app.ts               # bootstrap entry point
  belief-app.scss             # global styles + design tokens (navy/cyan palette as CSS custom properties)
public/                     # static assets copied verbatim into the build
e2e/
  app.spec.ts               # application shell end-to-end specs
  posts.spec.ts             # posts feature end-to-end specs (mocks the backend origin)
  account.spec.ts           # mocked auth/modal/reconnect, keyboard and responsive layout
  smoke.spec.ts             # @smoke-tagged sanity checks
```

`src/application/belief-shell.config.ts` is the **composition root**: it assembles application-wide
providers (router, global error listeners, `provideHttpClient()`, and future interceptor providers).
It must not contain feature logic. `src/belief-app.ts` only bootstraps the root `BeliefShell`
component with that configuration.

`src/application/context/posts/` is the reference shape for a feature, split into five
responsibility layers. The normative boundaries are in
[conventions.md](conventions.md#architecture-boundaries); their concrete posts ownership is:

- **`domain/`** — plain types with no framework or HTTP dependency (`post.model.ts`).
- **`state/`** — `FeedStore` owns signals, viewer epochs, snapshot/event journals and per-post busy
  state; `post-reconciliation.util.ts` performs pure mapping/reduction. `FeedCoordinator` owns HTTP
  orchestration, superseded snapshot cancellation and route-owned realtime subscriptions.
  Neither talks to `HttpClient` directly; backend calls delegate to `data-access/`.
- **`data-access/`** — the only place that talks to the backend (`posts-data-access.service.ts`,
  `PostsDataAccessService`), built on `HttpClient`. Used exclusively by `state/`.
- **`ui/`** — the routed container and presentational components (`post-list.component.*`, `post-item.component.*`,
  `post-form.component.*`). Components never call `HttpClient` directly — they inject `FeedCoordinator`.
- **`realtime/`** — `PostsRealtimeService` owns validated WebSocket transport, socket lifecycle
  and capped exponential reconnect backoff, not feed state.

Mirror this shape when adding a new feature and register it in `belief-shell.routes.ts` as a lazily
loaded route.

`src/application/shared/` holds the navbar and notification queue/viewport. `ErrorToast` is
a renderless lifecycle adapter: its `messages`/`kind` inputs publish owner-scoped entries and
its `dismissed` output clears the originating message. See
[session and feed lifecycle](#authentication-and-realtime-contract) for state ownership,
[Root component](#root-component) for account interactions, and
[Error handling and notifications](#error-handling-and-notifications) for queue behavior.

The backend's base URL is not hard-coded: `posts-data-access.service.ts` reads
`environment.apiBaseUrl` from `src/environments/`, which Angular's standard `fileReplacements`
mechanism swaps per build configuration (see `angular.json`) — `environment.development.ts` points at
`http://localhost:8000` for local dev, while production uses `/api` on the frontend's own origin.
The shared [deployment guide](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#proxy-and-session-integration)
owns proxy-prefix, upload URL and session integration requirements.

## Routing and lazy loading

The top-level route table lives in `src/application/belief-shell.routes.ts`. Feature routes are
**lazily loaded** with `loadComponent` or `loadChildren` so that the initial bundle stays small and
stays within the production budgets configured in `angular.json` (500 kB initial warning, 1 MB
error). Routed features remain lazy; the global navbar/account dialog is shell UI rather than
a routed feature.

Current routes:

| Path | Component                                              | Loading                |
| ---- | ------------------------------------------------------ | ---------------------- |
| `''` | `PostList` (`context/posts/ui/post-list.component.ts`) | Lazy (`loadComponent`) |

## Testing strategy

The suite combines Vitest unit tests under jsdom, mocked Playwright end-to-end tests in Chromium, and
a tagged read-only smoke subset. When `E2E_BASE_URL` targets a deployed instance, smoke tests also
check public `/api/health` and `/api/posts` endpoints and same-origin `/uploads/` image delivery;
those requests are not mocked and do not mutate data.

The test approach, coverage thresholds and other required quality gates are governed by
[conventions.md](conventions.md#testing-and-quality-gates). Commands, CI stages and troubleshooting
are in [dev.md](dev.md).

## Contribution conventions

See [conventions.md](conventions.md) for the canonical architecture, TypeScript/Angular, naming,
documentation, testing and quality-gate rules. Runnable commands and the day-to-day workflow are in
[dev.md](dev.md).

## Accessibility

See [conventions.md](conventions.md#accessibility) for the canonical accessibility requirements.

## API endpoints

The [shared API contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#api-endpoints)
is canonical for backend paths, payloads and authorization. Compodoc documents the FE's own
source API, not the backend protocol; see [dev.md](dev.md#browse-the-api-documentation).

### Endpoints served by this repository

**None.** This repository is a browser-side single-page application; it serves static assets, not an
HTTP API. All endpoints belong to the backend repository (`belief-BE`).

### Endpoints this frontend consumes

The FE consumes public health/feed reads, authenticated post creation/voting, owner privacy
mutations, first-party account/session routes and authorized `/ws/posts` events. Exact methods
and paths are in the shared endpoint table linked above.

`PostsDataAccessService` includes session credentials and submits image creation as `FormData`.
Frontend mapping deliberately differs from the wire representation:

- **Id type.** `Post.id` is the backend's integer id (previously a client-generated
  `crypto.randomUUID()` string, used before the backend was wired up).
- **`createdAt`.** Removed. Ordering is entirely server-side (`list_posts` returns newest first);
  the frontend no longer tracks or relies on a client-side timestamp.
- **Viewer fields.** `user_vote`, `is_private`, `is_anonymous` and `is_owner` map to camelCase
  application fields. The FE renders viewer permissions but does not authorize visibility.
- **`image_url` → `imageUrl`.** The backend returns `image_url` (snake_case, matching Python's
  default JSON serialization); the frontend maps this to `imageUrl` (camelCase, matching this
  project's TypeScript convention) explicitly in the pure `toPost()` helper. `PostDto` (in
  `data-access/post.dto.ts`) intentionally keeps the backend's `image_url` spelling, since it
  describes the wire format as sent, not the frontend's internal `Post` shape.

**Paging.** `GET /posts` returns one page, newest (highest id) first (backend
[`GET /posts`](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/design.md#get-posts)).
`PostsDataAccessService.getPosts()` returns a `PostsPage`: the posts, plus `nextCursor` read from
the `X-Next-Cursor` response header, or `null` on the last page. The first page is requested
without parameters, so the backend default of 20 applies; an older page sends the opaque `cursor`.
The body is still a plain array, so a backend without paging returns every post and no cursor, and
the feed then simply shows no "load more" button.

## Authentication and realtime contract

The [shared contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md)
owns protocol details, verification provenance and deployment limitations. The following
subsections retain their inbound anchors and describe FE implementation responsibilities.

### Session and authentication

See shared [session and authentication](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#session-and-authentication)
for cookie, password-policy, request and revocation semantics, and
[errors](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#errors)
for status/payload handling. The pure password-policy helper mirrors backend Unicode validation;
safe-error mapping distinguishes incorrect current password from expiry, username conflict and
validation from network/server errors, using fixed friendly text rather than backend HTML/details.

Frontend ownership is split: `SessionStore` owns viewer/readiness/revision and synchronous
invalidation; `AuthActionsService` owns restoration, HTTP orchestration, request-generation guards
and feedback. Session revisions advance on every fresh login (including the same account), logout
and expiry, but not successful password changes. Already-issued cookie mutations remain subscribed;
only stale frontend responses are ignored. Failed logout retains the viewer; an expired
password-change session clears it. Account interaction is described under [Root component](#root-component).

### Posts and permissions

The shared [posts and permissions contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#posts-and-permissions)
defines the single wire schema, anonymous-author/privacy/image guarantees and vote semantics.
FE mapping is described [above](#endpoints-this-frontend-consumes); browser controls and form
validation belong to [Posts feature](#posts-feature).

### Bidirectional live updates

See the shared [live-update contract](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#bidirectional-live-updates)
for event shapes, recipient authorization, revocation timing and server ordering limitations.
The frontend reconnects with capped exponential backoff and fetches an authorized snapshot after
every handshake, recovering updates (including privacy removals) missed offline. Live events received
during a snapshot are replayed in arrival order over it; superseded GETs are cancelled and
generation-guarded. Delayed mutation responses cannot overwrite a snapshot requested after that
mutation or a newer live event.

With paging, the feed holds the newest pages only. A post the feed does not hold yet is placed by
id, highest first. The backend orders and pages `GET /posts` by id too (not by `created_at`, which
can disagree with id), so a live post lands exactly where a reload would put it: a new post goes to
the top and a post that became visible goes where it was written. If it belongs below the last loaded post while older pages
remain, it is left out; "load more" brings it with the current data. Events that arrive while an
older page loads are journaled and replayed over the appended page, like a snapshot. A reconnect
snapshot reloads as many posts as are shown (up to the backend's page maximum of 100), so the feed
does not shrink under the reader, and it cancels an older page still in flight.

Feed items remain tracked by id; reconciliation does not navigate, scroll to the top or clear the
feed on ordinary reconnect. Session transitions clear previous viewer data immediately, ignore
old-session mutation responses, refresh the snapshot and reopen the socket with the new cookie. This
also applies to a fresh login as the same user. Successful password changes preserve the current
cookie, so do not unnecessarily reconnect it. Backend payloads have no monotonic revision; the
frontend cannot correct events delivered out of order by the server.

`FeedStore` owns signals, pending post actions, the snapshot/event journal, the next-page cursor and
pure reconciliation.
`FeedCoordinator` owns initial/restored-viewer GETs, superseded snapshot cancellation, mutations,
reconnect snapshots and route-owned subscriptions. `PostList` mounts it once and registers the
returned cleanup with `DestroyRef`. Unmount stops the socket and subscriptions, cancels GETs and
invalidates old mutation responses; remount attaches once and refreshes. Mutation tokens preserve
removals and per-post busy guards.
`PostsRealtimeService` is transport-only: payload guards, socket lifecycle and capped backoff.

Connection transitions are console diagnostics only, logged as
`[posts realtime] connecting/connected/reconnecting/offline` once per actual transition, without
credentials, tokens or post payloads. Notification behavior is described
[below](#error-handling-and-notifications).

### Cross-origin and deployment requirements

See shared [ports, URLs and CORS](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/full-stack-setup.md#ports-urls-and-cors)
and [proxy/session integration](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#proxy-and-session-integration).
FE build-specific environment selection remains documented under [Folder structure](#folder-structure).

### Deployment requirements and remaining limitations

The shared [contract limitations](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/api-contract.md#deployment-requirements-and-remaining-limitations)
cover missing-Origin handling, lack of a CSRF-token protocol and realtime limitations.
Branch verification is not production verification. FE-owned release mechanics are in
[dev.md](dev.md#containers-and-kubernetes); cross-stack prerequisites are in the shared
[deployment checklist](https://gitlab.cs.ut.ee/devops/teams/belief/belief-docs/-/blob/main/docs/deployment.md#deployment-checklist).

## Important functions and signatures

Compodoc is the reference for public signatures; generation commands are in
[dev.md](dev.md#browse-the-api-documentation). The lifecycle entry points worth understanding are:

```ts
// src/application/context/posts/state/feed-coordinator.service.ts
@Injectable({ providedIn: 'root' })
export class FeedCoordinator {
  /** The current posts, newest first, as last loaded from the backend. Read-only for consumers. */
  readonly posts: Signal<Post[]>;

  /** Whether a snapshot or create is in flight; votes/privacy use pendingPostIds. */
  readonly loading: Signal<boolean>;

  /** Whether older posts remain to be loaded, and whether a page of them is loading. */
  readonly hasMore: Signal<boolean>;
  readonly loadingMore: Signal<boolean>;

  /** Reload the newest posts with snapshot cancellation and ordering guards. */
  refresh(): void;

  /** Append the next older page; a no-op without a cursor or while a page or snapshot loads. */
  loadMore(): void;

  /** Attach the route's subscriptions/socket and return complete teardown. */
  mount(): () => void;
}
```

`FeedCoordinator` is the lifecycle/action entry point covered in isolation by unit tests, delegating
to `PostsDataAccessService` (covered separately with its own unit tests); UI components are
covered through `TestBed` unit tests and, end to end, by the Playwright suite.

## Application surface

### Root component

```ts
// src/application/belief-shell.component.ts
@Component({
  imports: [
    RouterOutlet,
    BeliefNavbar,
    NotificationViewport,
    ErrorToast,
    ParallaxBackground,
    ScrollTopButton,
    SplashScreen,
  ],
  selector: 'app-belief-shell',
  styleUrl: './belief-shell.component.scss',
  templateUrl: './belief-shell.component.html',
})
export class BeliefShell {
  protected readonly accountOpen = signal(false);
  protected readonly splashVisible = computed(() => !(this.auth.ready() && this.minimumElapsed()));
}
```

The root composes the loading screen, the parallax background, the centered navbar, one notification
viewport, the scroll-to-top button and `<router-outlet>`. `SplashScreen` (brand letters staggering in, then the slogan "Your beliefs, voted
on.") covers the page until the session lookup has finished and at least `SPLASH_MIN_DURATION_MS`
(1.2 s) has passed, then fades out through Angular's `animate.leave`. Meanwhile the navbar and feed
render underneath, `inert` and `aria-busy`, and fade in as the splash leaves; the splash itself is
`aria-hidden`. `SplashState` shares that visibility, so `FeedIntro` starts only once the splash has gone.
`BeliefNavbar` opens the anchored native account dialog under the right-hand icon.
The modal supplies backdrop, focus trapping, Escape/outside/close dismissal and focus restoration.
It fades and scales in from the account button's corner and plays the reverse before every close
(Escape, backdrop, ✕ or a successful action) — `close()` waits for the exit animation, then calls
the native `dialog.close()`;
it scrolls internally and fits narrow screens. Closing unmounts credential forms but never
clears the server session. Only successful server authentication actions close the dialog; failed
ones and local validation leave it open, with the error shown inside the modal, so the user can
correct the form and retry. `AuthActionsService.actionCompleted`
emits typed results only for current-generation account mutations, not restoration or local validation.
The icon becomes a tick for active/restored sessions; password-change mode hides Logout and shows a
"Cancel password change" button next to the submit button. The close (✕), Cancel and Log out
buttons look like the other hollow modal buttons and ease into a red `--color-danger` fill on
hover or keyboard focus. Required account fields carry a red asterisk drawn with
CSS (`content: '*' / ''`), so labels keep their plain accessible names. Requirement hints sit above
their field; in registration, each of Username and Password is followed by a `RequirementChecklist`
whose progress bar and ✓ items update as the user types, built from the same
`credential-requirements.ts` rules the validators use.

### Posts feature

Reachable at `/`. Public browsing remains available to visitors. Creating posts, voting, and changing
privacy require a signed-in account; unauthenticated controls explain that requirement. The page
opens with `FeedIntro`, whose text differs for signed-in users and visitors; the composer is rendered
only for signed-in users, and visitors are told in the intro how to log in or register. The
displayed author comes from the logged-in account or the anonymous toggle, while ownership remains
with the account. Owners can make their posts private; only the backend can enforce private-post
visibility. The `AuthPanel` provides registration, login/logout, and password changes requiring the
current password in the account dialog. `PostsRealtimeService` validates and publishes authorized
WebSocket events, handles backoff and logs connection transitions once to the console, never
to the page. `FeedCoordinator` reconciles missed updates after each connection. The feed shows
the newest 20 posts; a "Load more posts" button under the list appends the next older page and is
disabled while that page loads, and it disappears on the last page. Existing
title/content/image validation remains. The authenticated author display and anonymous checkbox
share one centered composer row. Submission requires a title of at most 75 characters and content
or an image. Invalid submissions collect all failing rules; successful creation alone resets the
form, selected file, file input and submitted flag. See [Visual design](#visual-design) for alignment and the
[authentication and realtime contract](#authentication-and-realtime-contract) for backend behavior.

### Application configuration

```ts
// src/application/belief-shell.config.ts
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes), provideHttpClient()],
};
```

`appConfig` is the single place where application-wide providers are registered. Backend requests
go through `provideHttpClient()` with explicit credentials on session requests.

## Visual design

The application uses a small navy/cyan palette defined as CSS custom properties in
`src/belief-app.scss` (`--color-bg`, `--color-surface`, `--color-surface-alt`, `--color-border`,
`--color-text`, `--color-text-muted`, `--color-accent`, `--color-accent-glow`, `--color-error`,
`--color-error-bg`), so every component shares the same tokens instead of repeating literal colors:

- The page background (`--color-bg`) is a deep navy; the posting-form block and the posts-feed block
  (`post-list.component.scss`'s `.form-section` / `.posts-section`) use a lighter navy (`--color-surface`), and
  individual post cards (`post-item.component.scss`) use a slightly lighter shade still
  (`--color-surface-alt`), giving the page a subtle layered depth without hard dividing lines.
- Post cards and form fields (inputs, textarea, image picker) share the same hover/focus treatment: a
  cyan border plus a soft cyan `box-shadow` "glow" (`--color-accent` / `--color-accent-glow`),
  so interactive surfaces are consistent across the whole feature.
- Every link, button and field eases into and out of its hover/focus state (`--duration` 0.2 s,
  `--ease: ease-in-out`, applied globally in `belief-app.scss`); `prefers-reduced-motion: reduce`
  turns animations and transitions off.
- Published post author metadata and vote controls align to the right edge of the card. The composer
  author/anonymous-option row and post headings, privacy controls and status messages stay centered;
  form labels, field text and multiline post content stay left-aligned.
- `ParallaxBackground` fixes two decorative scenes behind the page, built from SVG layers in
  `public/parallax/`: a mountain night (`sky`, `ridge-far`, `ridge-near`, `pines`), then a forest lake
  (`lake`, `mist`, `shore`, `fireflies`, `front-trees`). CSS scroll-driven animations
  (`animation-timeline: scroll(root)`) move nearer layers further, and the second scene appears between
  50vh and 70vh of scroll. Browsers without those animations, such as Firefox, get the same movement
  from a scroll listener that sets the progress as CSS variables. With reduced motion, the first scene
  stays still and the forest never appears. The whole background is `aria-hidden`, and its images have empty `alt` text.
- `FeedIntro` shows its rows over the first scene: the heading high up, the other rows and a bouncing
  arrow lower down but above the mountain ridge. Letters fade in one at a time and the arrow appears last. Each row keeps its full
  size throughout, so the layout does not shift, and a visually hidden copy gives assistive technology
  the complete text. The text fades out between 14vh and 30vh of scroll, before the feed reaches it, and
  plays again when the page returns to the top. Reduced motion shows it at once.
- `FeedTitle`, the "Your Feed" heading, opens the feed. An `IntersectionObserver` triggers it once it has
  scrolled far enough up; it then fades in and rises into place over 0.8 s, whatever the scrolling does.
  It plays again after the page returns above it. With reduced motion it is simply visible.
- The feed block and post cards are translucent, so the scenery shows through. Using `view()` timelines,
  each card is most opaque at the middle of the viewport and fades towards the edges; it turns solid on
  hover or keyboard focus.
- The navbar stays sticky at the top, and its logo has a cyan glow that follows the cursor.
  `ScrollTopButton` appears at the bottom left after 0.7 of a viewport of scrolling. The favicon is
  `public/favicon.svg`.

## XSS mitigation

All user text (usernames, post titles, content, author names) is rendered through Angular
interpolation and property bindings, which escape it, and the code never uses `innerHTML`,
`DomSanitizer.bypassSecurityTrust*` or other raw-HTML APIs. Live-update events are rendered by the
same components, so they get the same escaping. `post-item.component.spec.ts` and
`auth-panel.component.spec.ts` render `<script>alert(1)</script>` and `<img src=x onerror=alert(1)>`
payloads and assert that they appear as text with no element or `on*` attribute created. Forms
check the same limits as the backend (username pattern, title length, password policy) for early
feedback.

The production build disables critical-CSS inlining so `index.html` contains no inline script or
style, which lets the enforced Content-Security-Policy keep `script-src 'self'`. The server-side
layers (validation, image signature checks, `nosniff` and `sandbox` headers on images, the site-wide
CSP) are described in the
[backend design guide](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/design.md#xss-mitigation).

## Error handling and notifications

Form/API errors (`role="alert"`) and informational notices (`role="status"`) share a single
`NotificationQueue` and `NotificationViewport`. All messages use equal responsive widths,
`overflow-wrap: anywhere` and natural gap-based stacking, not fixed per-message offsets.
Long stacks scroll below the navbar so Account remains reachable. While the account dialog is open,
the shell viewport is hidden and the dialog renders the same queue inline above its forms, in the
modal's top layer, so account errors appear at the modal's depth without covering the form. Closing
the dialog moves the remaining messages back to the shell corner. Account feedback adapters remain
mounted in the shell so closing the dialog cannot withdraw its outcome. Messages slide in from the
right edge and slide back out when dismissed (`animate.enter` / `animate.leave`). Messages have decorative information/error icons and centered wrapping text.
Unique message ids drive dismissal; component/route owners remove messages on
unmount. Dismiss buttons brighten on hover and have visible keyboard focus. No auto-dismiss timers.

`SignedOutNotice` publishes a blue informational sign-in-to-vote message after restoration
positively confirms a visitor, on each signed-out feed entry and after successful logout/expiry.
Dismissal persists until another eligible entry/transition. Loading ticks, rerenders, reconnects,
failed logout and successful password changes do not repeat it; a failed network lookup does not
positively confirm sign-out. Per-post login text is removed, but visitor voting remains disabled.

Form validation additionally highlights the field(s) that caused the failure, rather than relying on
the toast alone: the title field, the content field, and the image picker each get a red border plus
helper text underneath (`#title-error`, `#image-error`) when invalid, gated behind a "submitted at
least once" flag so empty fields aren't flagged red before the user has tried to post. Title, content,
and image also carry a red required-field asterisk next to their label at all times, independent of
validation state, as a persistent visual cue about which fields matter (content and image are only
required as a pair — either one alone satisfies the rule — but both carry the asterisk and both
highlight together when neither is present).

## Tech stack and versions

Angular 22 and TypeScript 6 underpin the standalone/signal architecture. Dependency declarations
are in `../package.json`, with exact resolved versions in `../package-lock.json`.
The tooling inventory and runtime prerequisites live in [dev.md](dev.md#tooling-status).

## Future extension points

Potential follow-up work includes:

- the remaining feature folders under `src/application/context/` (users, comments), each
  sorted into `domain/state/data-access/ui/` and lazily loaded
- centralized HTTP error handling, layered on the `provideHttpClient()` already in place
- route guards for any future authenticated-only pages
- moving uploaded post images off the backend's local disk storage before a real multi-instance
  deployment (see [BE extension points](https://gitlab.cs.ut.ee/devops/teams/belief/BE/-/blob/main/docs/design.md#future-extension-points)) — no frontend change is
  expected for this, since `imageUrl` is already an opaque URL the frontend just renders
- growing the existing navbar and notification building blocks into a fuller shared UI library

## AI-assisted work

AI tooling was used to generate much of this repository's code, configuration, and documentation,
including this file: Claude and Claude Code by Sander Sirge, GitHub Copilot (auto mode, GPT-6) by
Ralf Andreas Vendel and Georg Lumila. The per-area breakdown is in the
[AI Usage section of README.md](../README.md#ai-usage), and each affected source file starts with an
`AI assistance:` header comment. Human review is still required before code or documentation is
treated as project truth.
