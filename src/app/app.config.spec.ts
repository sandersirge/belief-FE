import { appConfig } from './app.config';

describe('appConfig', () => {
  it('should register application providers', () => {
    expect(appConfig.providers.length).toBeGreaterThan(0);
  });
});
