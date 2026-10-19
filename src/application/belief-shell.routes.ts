import { Routes } from '@angular/router';

/**
 * Top-level route table.
 *
 * Feature routes are loaded lazily with `loadComponent` / `loadChildren` so the
 * initial bundle stays within the production budgets set in `angular.json`.
 * Importing a feature eagerly here is not an acceptable shortcut.
 */
export const routes: Routes = [
  {
    // Landing route: the posts feed is the application's home screen.
    path: '',
    loadComponent: () => import('./context/posts/ui/post-list.component').then((m) => m.PostList),
  },
  {
    // Unknown paths (typos, stale links, deep-link reloads) go back to the feed.
    path: '**',
    redirectTo: '',
  },
];
