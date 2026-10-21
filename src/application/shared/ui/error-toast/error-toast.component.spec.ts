// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { ErrorToast } from './error-toast.component';
import { NotificationViewport } from '../notifications/notification-viewport.component';
import { NotificationQueue } from '../notifications/notification-queue.service';

describe('shared notification queue', () => {
  it('combines error/info sources, renders safe multiline text and dismisses source indexes', () => {
    const source = TestBed.createComponent(ErrorToast);
    const info = TestBed.createComponent(ErrorToast);
    const viewport = TestBed.createComponent(NotificationViewport);
    source.componentRef.setInput('messages', ['First error.', '<script>not markup</script>']);
    info.componentRef.setInput('messages', ['Log in to vote.']);
    info.componentRef.setInput('kind', 'info');
    const dismissed: number[] = [];
    source.componentInstance.dismissed.subscribe((index) => dismissed.push(index));
    source.detectChanges();
    info.detectChanges();
    viewport.detectChanges();
    expect(viewport.nativeElement.querySelectorAll('[role="alert"]')).toHaveLength(2);
    expect(viewport.nativeElement.querySelectorAll('[role="status"]')).toHaveLength(1);
    expect(
      viewport.nativeElement.querySelectorAll('.notification-icon[aria-hidden="true"]'),
    ).toHaveLength(3);
    expect(viewport.nativeElement.querySelector('script')).toBeNull();
    viewport.nativeElement.querySelectorAll('button')[1].click();
    viewport.detectChanges();
    expect(dismissed).toEqual([1]);
    expect(TestBed.inject(NotificationQueue).messages()).toHaveLength(2);
    source.destroy();
    expect(TestBed.inject(NotificationQueue).messages()).toHaveLength(1);
    info.destroy();
    expect(TestBed.inject(NotificationQueue).messages()).toHaveLength(0);
  });

  it('retains identities on source updates, clears ownership and ignores unknown dismissals', () => {
    const queue = TestBed.inject(NotificationQueue);
    const owner = {};
    queue.replace(owner, ['A'], 'error', () => undefined);
    const id = queue.messages()[0].id;
    queue.replace(owner, ['A', 'B'], 'error', () => undefined);
    expect(queue.messages()[0].id).toBe(id);
    queue.dismiss(-1);
    expect(queue.messages()).toHaveLength(2);
    queue.clear(owner);
    expect(queue.messages()).toEqual([]);
  });

  it('renders nothing for an empty source and has no dialog-flow presentation', () => {
    const source = TestBed.createComponent(ErrorToast);
    const viewport = TestBed.createComponent(NotificationViewport);
    source.detectChanges();
    viewport.detectChanges();
    expect(viewport.nativeElement.querySelectorAll('.notification')).toHaveLength(0);
    expect(viewport.nativeElement.querySelector('.in-dialog')).toBeNull();
  });
});
