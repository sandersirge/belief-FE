import { TestBed } from '@angular/core/testing';
import { BeliefShell } from './belief-shell';

describe('BeliefShell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BeliefShell],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(BeliefShell);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Welcome to Belief Reddit!');
  });
});
