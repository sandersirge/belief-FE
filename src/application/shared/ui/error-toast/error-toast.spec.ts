import { TestBed } from '@angular/core/testing';
import { ErrorToast } from './error-toast';

describe('ErrorToast', () => {
  function setup(messages: readonly string[] = [], baseOffset = 0) {
    const fixture = TestBed.createComponent(ErrorToast);
    fixture.componentRef.setInput('messages', messages);
    fixture.componentRef.setInput('baseOffset', baseOffset);
    fixture.detectChanges();
    return fixture;
  }

  it('should render nothing when messages is empty', () => {
    const fixture = setup([]);
    expect(fixture.nativeElement.querySelectorAll('[role="alert"]').length).toBe(0);
  });

  it('should render the message inside an alert region when set', () => {
    const fixture = setup(['Something went wrong.']);
    const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Something went wrong.');
  });

  it('should render every message as its own stacked alert', () => {
    const fixture = setup(['First error.', 'Second error.']);
    const alerts: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBe(2);
    expect(alerts[0].textContent).toContain('First error.');
    expect(alerts[1].textContent).toContain('Second error.');
    expect(Number.parseFloat(alerts[1].style.bottom)).toBeGreaterThan(
      Number.parseFloat(alerts[0].style.bottom),
    );
  });

  it('should emit the index of the message whose dismiss button was clicked', () => {
    const fixture = setup(['First error.', 'Second error.']);
    const emitted: number[] = [];
    fixture.componentInstance.dismissed.subscribe((index) => emitted.push(index));

    const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button');
    buttons[1].click();

    expect(emitted).toEqual([1]);
  });

  it('should offset the whole stack upward based on the baseOffset input', () => {
    const fixture = setup(['Something went wrong.'], 1);
    const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.style.bottom).toBe('9rem');
  });
});
