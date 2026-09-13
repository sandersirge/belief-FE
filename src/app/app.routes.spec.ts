import { routes } from './app.routes';

describe('routes', () => {
  it('should be defined', () => {
    expect(Array.isArray(routes)).toBe(true);
  });
});
