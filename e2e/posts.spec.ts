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
}

/** CORS headers every mocked response (preflight or real) must carry. */
function corsHeaders(route: Parameters<Parameters<Page['route']>[1]>[0]): Record<string, string> {
  const origin = route.request().headers()['origin'] ?? '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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
      },
    ]);

    await page.goto('/');

    await expect(page.getByText('First post')).toBeVisible();
    await expect(page.getByText('— ada')).toBeVisible();
    await expect(page.getByText('Second post')).toBeVisible();
    await expect(page.getByText('— anonymous')).toBeVisible();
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
    });

    await page.goto('/');
    await expect(page.getByText('Existing post')).toBeVisible();

    await page.getByLabel('Title').fill('Brand new title');
    await page.getByLabel("What's on your mind?").fill('Brand new post');
    await page.getByLabel('Name (optional)').fill('grace');
    await page.getByRole('button', { name: 'Post' }).click();

    const posts = page.locator('article');
    await expect(posts.first()).toContainText('Brand new title');
    await expect(posts.first()).toContainText('Brand new post');
    await expect(posts.first()).toContainText('grace');
    await expect(page.getByLabel("What's on your mind?")).toHaveValue('');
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
    await page.getByRole('button', { name: 'Post' }).click();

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
    });

    await page.goto('/');
    const upvoteButton = page.getByRole('button', { name: /👍/ });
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
    });

    await page.goto('/');
    const downvoteButton = page.getByRole('button', { name: /👎/ });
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
    await page.getByRole('button', { name: /👍/ }).click();

    await expect(page.getByRole('alert')).toHaveText(/could not register your vote/i);
  });
});
