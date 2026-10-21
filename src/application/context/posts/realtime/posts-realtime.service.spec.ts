// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PostsRealtimeService } from './posts-realtime.service';
import type { PostRealtimeEvent } from './post-realtime-event.model';

class FakeWebSocket extends EventTarget implements WebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readonly CONNECTING = FakeWebSocket.CONNECTING;
  readonly OPEN = FakeWebSocket.OPEN;
  readonly CLOSING = FakeWebSocket.CLOSING;
  readonly CLOSED = FakeWebSocket.CLOSED;
  binaryType: BinaryType = 'blob';
  bufferedAmount = 0;
  extensions = '';
  onclose: ((this: WebSocket, ev: CloseEvent) => unknown) | null = null;
  onerror: ((this: WebSocket, ev: Event) => unknown) | null = null;
  onmessage: ((this: WebSocket, ev: MessageEvent) => unknown) | null = null;
  onopen: ((this: WebSocket, ev: Event) => unknown) | null = null;
  protocol = '';
  readyState: 0 | 1 | 2 | 3 = FakeWebSocket.CONNECTING;
  url: string;
  closeCode: number | undefined;
  static instances: FakeWebSocket[] = [];
  lastSent: string | ArrayBufferLike | Blob | ArrayBufferView | undefined;

  constructor(url: string) {
    super();
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  close(code?: number): void {
    this.closeCode = code;
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.call(this, new CloseEvent('close', { code: code ?? 1000 }));
  }

  send(data: string | ArrayBufferLike | Blob | ArrayBufferView): void {
    this.lastSent = data;
  }

  open(): void {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.call(this, new Event('open'));
  }

  receive(data: unknown): void {
    this.onmessage?.call(this, new MessageEvent('message', { data }));
  }
}

describe('PostsRealtimeService', () => {
  let service: PostsRealtimeService;

  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
    TestBed.configureTestingModule({});
    service = TestBed.inject(PostsRealtimeService);
  });

  afterEach(() => {
    service.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function validPostEvent(type: 'post.created' | 'post.updated'): PostRealtimeEvent {
    return {
      type,
      post: {
        id: 12,
        title: 'Realtime',
        content: 'New content',
        author: 'ada',
        upvotes: 1,
        downvotes: 0,
        image_url: null,
        user_vote: 'up',
        is_private: false,
        is_anonymous: false,
        is_owner: false,
      },
    };
  }

  it('connects, emits valid events, and stops cleanly', () => {
    const received: PostRealtimeEvent[] = [];
    service.events.subscribe((event) => received.push(event));
    service.start();
    const socket = FakeWebSocket.instances[0];

    expect(service.connectionState()).toBe('connecting');
    expect(socket.url).toMatch(/^ws:/);
    service.start();
    expect(FakeWebSocket.instances).toHaveLength(1);
    socket.open();
    expect(service.connectionState()).toBe('connected');
    socket.receive(JSON.stringify(validPostEvent('post.created')));
    socket.receive(JSON.stringify(validPostEvent('post.updated')));
    socket.receive(JSON.stringify({ type: 'post.removed', post_id: 12 }));
    expect(received).toHaveLength(3);

    service.stop();
    expect(socket.readyState).toBe(FakeWebSocket.CLOSED);
    expect(service.connectionState()).toBe('offline');
  });

  it('restarts the connection and retries after a disconnect with backoff', () => {
    vi.useFakeTimers();
    const connected = vi.fn();
    service.connected.subscribe(connected);
    service.start();
    const first = FakeWebSocket.instances[0];
    first.open();
    service.restart();
    expect(FakeWebSocket.instances).toHaveLength(2);
    const second = FakeWebSocket.instances[1];
    second.close(1006);
    expect(service.connectionState()).toBe('reconnecting');

    vi.advanceTimersByTime(1000);
    expect(FakeWebSocket.instances).toHaveLength(3);
    expect(service.connectionState()).toBe('reconnecting');
    FakeWebSocket.instances[2].open();
    expect(service.connectionState()).toBe('connected');
    expect(connected).toHaveBeenCalledTimes(2);
    first.open();
    first.receive(JSON.stringify(validPostEvent('post.created')));
    expect(connected).toHaveBeenCalledTimes(2);
  });

  it('ignores messages from a replaced socket', () => {
    const received = vi.fn();
    service.events.subscribe(received);
    service.start();
    const old = FakeWebSocket.instances[0];
    service.restart();
    old.receive(JSON.stringify(validPostEvent('post.created')));
    expect(received).not.toHaveBeenCalled();
  });

  it('closes malformed and invalid messages and schedules reconnect', () => {
    vi.useFakeTimers();
    service.start();
    const socket = FakeWebSocket.instances[0];

    socket.receive('{not-json');
    expect(socket.closeCode).toBe(1002);
    expect(service.connectionState()).toBe('reconnecting');
    service.stop();
    expect(service.connectionState()).toBe('offline');

    service.start();
    const invalidEventSocket = FakeWebSocket.instances[1];
    invalidEventSocket.open();
    invalidEventSocket.receive(JSON.stringify({ type: 'unknown' }));
    expect(invalidEventSocket.closeCode).toBe(1002);

    service.stop();
    service.start();
    const missingPostSocket = FakeWebSocket.instances[2];
    missingPostSocket.open();
    missingPostSocket.receive(JSON.stringify({ type: 'post.created' }));
    expect(missingPostSocket.closeCode).toBe(1002);

    service.stop();
    service.start();
    const malformedPostSocket = FakeWebSocket.instances[3];
    malformedPostSocket.open();
    malformedPostSocket.receive(
      JSON.stringify({ type: 'post.updated', post: { id: 1, title: 'incomplete' } }),
    );
    expect(malformedPostSocket.closeCode).toBe(1002);
  });

  it('closes non-string event payloads and remains offline if WebSocket is unavailable', () => {
    service.start();
    const socket = FakeWebSocket.instances[0];
    socket.receive(new Blob(['{}']));
    expect(socket.closeCode).toBe(1002);

    service.stop();
    vi.stubGlobal('WebSocket', undefined);
    service.start();
    expect(service.connectionState()).toBe('offline');
  });
});
