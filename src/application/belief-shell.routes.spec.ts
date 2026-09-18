import { routes } from './belief-shell.routes';

describe('routes', () => {
  it('should have a root route', () => {
    expect(routes[0].path).toBe('');
  });

  it('should lazily load PostList for the root route', async () => {
    const loadComponent = routes[0].loadComponent;
    expect(loadComponent).toBeDefined();

    const component = await loadComponent!();
    expect(component).toBeDefined();
  });
});
