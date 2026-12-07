// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting; the "load more" test added by Sander
// Sirge with Claude Code (Claude Opus 5.5, Dec 2026). See README.md#ai-usage.
//
import { expect, type Page, test } from '@playwright/test';

/**
 * Feature-level e2e coverage for the posts feature (`src/application/context/posts/`).
 *
 * The dev server (`npm start`) is configured to call the backend at
 * `http://localhost:8000` (see `src/environments/environment.development.ts`), but these
 * tests must run in CI without a real backend instance. Every test therefore intercepts
 * that origin with `page.route` and serves fixture responses, so the suite is deterministic
 * and independent of `../../BE` being up. This mirrors how the backend's own integration
 * tests stub external collaborators rather than relying on a live dependency.
 *
 * Because the frontend now sends `withCredentials: true`, every cross-origin request
 * triggers a CORS preflight (`OPTIONS`) before the real request, and every mocked response
 * (including the preflight's) must carry CORS headers or the browser rejects it — a plain
 * mocked JSON body isn't enough on its own.
 */

const BACKEND_ORIGIN = 'http://localhost:8000';

interface PostFixture {
  id: number;
  title: string;
  content: string;
  author: string;
  upvotes: number;
  downvotes: number;
  image_url: string | null;
  user_vote?: 'up' | 'down' | null;
  is_private: boolean;
  is_anonymous: boolean;
  is_owner: boolean;
}

/** CORS headers every mocked response (preflight or real) must carry. */
function corsHeaders(route: Parameters<Parameters<Page['route']>[1]>[0]): Record<string, string> {
  const origin = route.request().headers()['origin'] ?? '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

/** Registers the CORS preflight handler for every request to `BACKEND_ORIGIN`. */
async function mockCorsPreflight(page: Page): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/**`, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders(route) });
      return;
    }
    await route.fallback();
  });
}

/** Accepts the live connection without a backend so tests remain deterministic. */
async function mockPostsSocket(page: Page): Promise<void> {
  await page.routeWebSocket('ws://localhost:8000/ws/posts', (socket) =>
    socket.onMessage((message) => socket.send(message)),
  );
}

/** Mocks the cookie-backed session lookup for a visitor or account. */
async function mockCurrentUser(page: Page, username: string | null): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/auth/me`, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback();
      return;
    }
    if (username) {
      await route.fulfill({ json: { id: 7, username }, headers: corsHeaders(route) });
      return;
    }
    await route.fulfill({
      status: 401,
      json: { detail: 'Authentication required' },
      headers: corsHeaders(route),
    });
  });
}

/** Completes the visible login form using a mocked first-party session response. */
async function logIn(page: Page, username = 'ada'): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/auth/login`, async (route) => {
    await route.fulfill({
      json: { id: 7, username },
      headers: corsHeaders(route),
    });
  });
  await page.getByRole('button', { name: 'Open Account' }).click();
  await page.locator('.auth-panel form').getByLabel('Username').fill(username);
  await page.locator('.auth-panel form').getByLabel('Password').fill('test-password');
  await page.locator('.auth-panel form').getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByText('You are logged in.', { exact: true })).toBeVisible();
  await expect(page.locator('.account-button .account-initial')).toBeVisible();
}

/** Intercepts `GET {BACKEND_ORIGIN}/posts` and returns `posts` as the JSON body. */
async function mockGetPosts(page: Page, posts: PostFixture[]): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/posts`, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback();
      return;
    }
    await route.fulfill({ json: posts, headers: corsHeaders(route) });
  });
}

/** A public post fixture by a third party with `id` in its title and content. */
function publicPost(id: number): PostFixture {
  return {
    id,
    title: `Title ${id}`,
    content: `Post number ${id}`,
    author: 'ada',
    upvotes: 0,
    downvotes: 0,
    image_url: null,
    user_vote: null,
    is_private: false,
    is_anonymous: false,
    is_owner: false,
  };
}

/**
 * Intercepts the paged `GET {BACKEND_ORIGIN}/posts`: the first page without a cursor and each
 * older page by the cursor it is requested with. Every page except the last sends its cursor in
 * `X-Next-Cursor`, which CORS must expose for the frontend to read it, as the backend does.
 */
async function mockPagedPosts(page: Page, pages: PostFixture[][]): Promise<void> {
  await page.route(
    (url) => url.origin === BACKEND_ORIGIN && url.pathname === '/posts',
    async (route) => {
      if (route.request().method() !== 'GET') {
        await route.fallback();
        return;
      }
      const cursor = new URL(route.request().url()).searchParams.get('cursor');
      const index = cursor === null ? 0 : Number(cursor.replace('page-', ''));
      const headers: Record<string, string> = {
        ...corsHeaders(route),
        'Access-Control-Expose-Headers': 'X-Next-Cursor',
      };
      if (index + 1 < pages.length) headers['X-Next-Cursor'] = `page-${index + 1}`;
      await route.fulfill({ json: pages[index], headers });
    },
  );
}

/** Intercepts `GET {BACKEND_ORIGIN}/posts` and fails it, to exercise the error path. */
async function mockGetPostsFailure(page: Page): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/posts`, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 500,
      json: { detail: 'Internal Server Error' },
      headers: corsHeaders(route),
    });
  });
}

/** Intercepts `POST {BACKEND_ORIGIN}/posts` and returns `created` as the JSON body. */
async function mockCreatePost(page: Page, created: PostFixture): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/posts`, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    await route.fulfill({ json: created, headers: corsHeaders(route) });
  });
}

/** Intercepts `POST {BACKEND_ORIGIN}/posts/{id}/{direction}` and returns `updated`. */
async function mockVote(
  page: Page,
  id: number,
  direction: 'upvote' | 'downvote',
  updated: PostFixture,
): Promise<void> {
  await page.route(`${BACKEND_ORIGIN}/posts/${id}/${direction}`, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    await route.fulfill({ json: updated, headers: corsHeaders(route) });
  });
}

test.describe('posts feature', () => {
  test.beforeEach(async ({ page }) => {
    await mockCorsPreflight(page);
    await mockPostsSocket(page);
    await mockCurrentUser(page, null);
  });

  test('renders posts loaded from the backend', async ({ page }) => {
    await mockGetPosts(page, [
      {
        id: 1,
        title: 'Title one',
        content: 'First post',
        author: 'ada',
        upvotes: 3,
        downvotes: 1,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: false,
      },
      {
        id: 2,
        title: 'Title two',
        content: 'Second post',
        author: 'anonymous',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: true,
        is_owner: false,
      },
    ]);

    await page.goto('/');

    await expect(page.getByText('First post')).toBeVisible();
    await expect(page.getByText('— ada')).toBeVisible();
    await expect(page.getByText('Second post')).toBeVisible();
    await expect(page.getByText('— anonymous')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Log in to vote on this post' }).first(),
    ).toBeDisabled();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport);
      const alignment = await page
        .locator('app-post-item')
        .first()
        .evaluate((node) => {
          const details = node.querySelector('.details')!.getBoundingClientRect();
          const author = node.querySelector('.author')!;
          const votes = node.querySelector('.votes')!;
          const content = node.querySelector('.content')!;
          return {
            right: details.right,
            authorRight: author.getBoundingClientRect().right,
            votesRight: votes.getBoundingClientRect().right,
            authorAlign: getComputedStyle(author).textAlign,
            contentAlign: getComputedStyle(content).textAlign,
            titleAlign: getComputedStyle(node.querySelector('.title')!).textAlign,
          };
        });
      expect(Math.abs(alignment.authorRight - alignment.right)).toBeLessThan(1);
      expect(Math.abs(alignment.votesRight - alignment.right)).toBeLessThan(1);
      expect(alignment.authorAlign).toBe('right');
      expect(alignment.contentAlign).toBe('left');
      expect(alignment.titleAlign).toBe('center');
    }
  });

  test('shows a friendly message when posts fail to load', async ({ page }) => {
    await mockGetPostsFailure(page);

    await page.goto('/');

    await expect(page.getByRole('alert')).toHaveText(/could not load posts/i);
  });

  test('creates a new post and prepends it to the list', async ({ page }) => {
    await mockGetPosts(page, [
      {
        id: 1,
        title: 'Existing title',
        content: 'Existing post',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: false,
      },
    ]);
    await mockCreatePost(page, {
      id: 2,
      title: 'Brand new title',
      content: 'Brand new post',
      author: 'grace',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      user_vote: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    await page.goto('/');
    await expect(page.getByText('Existing post')).toBeVisible();
    await logIn(page, 'grace');

    await page.getByLabel('Title').fill('Brand new title');
    await page.getByLabel('Content').fill('Brand new post');
    await page.getByRole('button', { name: 'Post', exact: true }).click();

    const posts = page.locator('article');
    await expect(posts.first()).toContainText('Brand new title');
    await expect(posts.first()).toContainText('Brand new post');
    await expect(posts.first()).toContainText('grace');
    await expect(page.getByLabel('Content')).toHaveValue('');
  });
  test('ignores submission when the post content is blank', async ({ page }) => {
    let createRequests = 0;
    await mockGetPosts(page, []);
    await page.route(`${BACKEND_ORIGIN}/posts`, async (route) => {
      if (route.request().method() === 'POST') {
        createRequests += 1;
      }
      await route.fallback();
    });

    await page.goto('/');
    await logIn(page);
    await page.getByRole('button', { name: 'Post', exact: true }).click();

    expect(createRequests).toBe(0);
    await expect(page.locator('article')).toHaveCount(0);
  });

  test('upvotes a post and updates the count and pressed state', async ({ page }) => {
    await mockGetPosts(page, [
      {
        id: 1,
        title: 'Title',
        content: 'Vote me up',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);
    await mockVote(page, 1, 'upvote', {
      id: 1,
      title: 'Title',
      content: 'Vote me up',
      author: 'ada',
      upvotes: 1,
      downvotes: 0,
      image_url: null,
      user_vote: 'up',
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    await page.goto('/');
    await logIn(page);
    const upvoteButton = page.getByRole('button', { name: 'Upvote post' });
    await expect(upvoteButton).toHaveText('👍 0');

    await upvoteButton.click();

    await expect(upvoteButton).toHaveText('👍 1');
    await expect(upvoteButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('downvotes a post and updates the count and pressed state', async ({ page }) => {
    await mockGetPosts(page, [
      {
        id: 1,
        title: 'Title',
        content: 'Vote me down',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);
    await mockVote(page, 1, 'downvote', {
      id: 1,
      title: 'Title',
      content: 'Vote me down',
      author: 'ada',
      upvotes: 0,
      downvotes: 1,
      image_url: null,
      user_vote: 'down',
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    await page.goto('/');
    await logIn(page);
    const downvoteButton = page.getByRole('button', { name: 'Downvote post' });
    await expect(downvoteButton).toHaveText('👎 0');

    await downvoteButton.click();

    await expect(downvoteButton).toHaveText('👎 1');
    await expect(downvoteButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('shows a friendly message when a vote fails', async ({ page }) => {
    await mockGetPosts(page, [
      {
        id: 1,
        title: 'Title',
        content: 'Vote me up',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);
    await page.route(`${BACKEND_ORIGIN}/posts/1/upvote`, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 500,
        json: { detail: 'Internal Server Error' },
        headers: corsHeaders(route),
      });
    });

    await page.goto('/');
    await logIn(page);
    await page.getByRole('button', { name: 'Upvote post' }).click();

    await expect(page.getByRole('alert')).toHaveText(/could not register your vote/i);
  });

  test('lets an owner switch a post to private', async ({ page }) => {
    await mockCurrentUser(page, 'ada');
    await mockGetPosts(page, [
      {
        id: 4,
        title: 'Owner post',
        content: 'Only for me',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);
    await page.route(`${BACKEND_ORIGIN}/posts/4/privacy`, async (route) => {
      await route.fulfill({
        json: {
          id: 4,
          title: 'Owner post',
          content: 'Only for me',
          author: 'ada',
          upvotes: 0,
          downvotes: 0,
          image_url: null,
          user_vote: null,
          is_private: true,
          is_anonymous: false,
          is_owner: true,
        },
        headers: corsHeaders(route),
      });
    });
    await page.goto('/');
    const visibility = page.getByRole('group', { name: 'Post visibility' });
    const publicButton = visibility.getByRole('button', { name: 'Public' });
    const privateButton = visibility.getByRole('button', { name: 'Private' });
    await expect(publicButton).toHaveAttribute('aria-pressed', 'true');
    await expect(privateButton).toHaveAttribute('aria-pressed', 'false');
    await privateButton.click();
    await expect(privateButton).toHaveAttribute('aria-pressed', 'true');
    await expect(publicButton).toHaveAttribute('aria-pressed', 'false');
  });

  test('keeps a post public and explains the failure when privacy cannot be saved', async ({
    page,
  }) => {
    await mockCurrentUser(page, 'ada');
    await mockGetPosts(page, [
      {
        id: 5,
        title: 'Owner post',
        content: 'Still public',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);
    await page.route(`${BACKEND_ORIGIN}/posts/5/privacy`, async (route) => {
      if (route.request().method() !== 'PATCH') {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 500,
        json: { detail: 'Internal Server Error' },
        headers: corsHeaders(route),
      });
    });

    await page.goto('/');
    const visibility = page.getByRole('group', { name: 'Post visibility' });
    await visibility.getByRole('button', { name: 'Private' }).click();

    await expect(page.getByRole('alert')).toHaveText(/could not update post privacy/i);
    await expect(visibility.getByRole('button', { name: 'Public' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(visibility.getByRole('button', { name: 'Private' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('does not offer the privacy control on posts the viewer does not own', async ({ page }) => {
    await mockCurrentUser(page, 'bob');
    await mockGetPosts(page, [
      {
        id: 6,
        title: 'Someone else',
        content: 'Not mine',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: false,
      },
    ]);

    await page.goto('/');
    await expect(page.getByText('Not mine')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Post visibility' })).toHaveCount(0);
  });

  test('loads older posts with the load more button', async ({ page }) => {
    await mockPagedPosts(page, [
      [publicPost(4), publicPost(3)],
      [publicPost(2), publicPost(1)],
    ]);

    await page.goto('/');

    const posts = page.locator('article');
    await expect(posts).toHaveCount(2);
    await page.getByRole('button', { name: 'Load more posts' }).click();

    await expect(posts).toHaveCount(4);
    await expect(posts.last()).toContainText('Post number 1');
    await expect(page.getByRole('button', { name: 'Load more posts' })).toHaveCount(0);
  });
});
