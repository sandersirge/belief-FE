import { appConfig } from './belief-shell.config';

describe('appConfig', () => {
  it('should register application providers', () => {
    expect(appConfig.providers.length).toBeGreaterThan(0);
  });
});
