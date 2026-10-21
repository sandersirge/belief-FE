// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { PostRealtimeEvent } from './post-realtime-event.model';
import type { RealtimeConnectionState } from './realtime-connection-state.model';

/** Owns the bidirectional live-post connection and bounded reconnect behavior. */
@Injectable({ providedIn: 'root' })
export class PostsRealtimeService {
  /** Validated server events waiting to be delivered to feed state. */
  private readonly eventSubject = new Subject<PostRealtimeEvent>();
  private readonly connectedSubject = new Subject<void>();
  /** Current socket, or `null` while disconnected. */
  private socket: WebSocket | null = null;
  /** Scheduled reconnect timer, or `null` when no retry is pending. */
  private retryTimer: number | null = null;
  /** Number of consecutive reconnect delays already attempted. */
  private retryCount = 0;
  /** Writable connection state exposed read-only to the UI. */
  private readonly state = signal<RealtimeConnectionState>('offline');

  /** Validated post events received from the server. */
  readonly events = this.eventSubject.asObservable();
  /** Fires after every handshake, including reconnects; missed events require a snapshot. */
  readonly connected = this.connectedSubject.asObservable();
  /** Current live connection state. */
  readonly connectionState = this.state.asReadonly();

  /** Open the live connection, if it is not already active. */
  start(): void {
    if (this.socket || typeof window === 'undefined' || typeof WebSocket === 'undefined') {
      return;
    }
    this.setState(this.retryCount === 0 ? 'connecting' : 'reconnecting');
    const socket = new WebSocket(this.socketUrl());
    this.socket = socket;
    socket.onopen = () => {
      if (this.socket !== socket) return;
      this.retryCount = 0;
      this.setState('connected');
      this.connectedSubject.next();
    };
    socket.onmessage = (message) => this.receive(socket, message.data);
    socket.onerror = () => socket.close();
    socket.onclose = () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.setState('reconnecting');
      this.scheduleReconnect();
    };
  }

  /** Restart the connection so cookie-based authorization is refreshed. */
  restart(): void {
    this.stop();
    this.retryCount = 0;
    this.start();
  }

  /** Close the socket and cancel any pending reconnect. */
  stop(): void {
    if (this.retryTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    const socket = this.socket;
    this.socket = null;
    this.setState('offline');
    socket?.close();
  }

  /**
   * Parse a message and publish it only when it matches a supported event.
   *
   * @param socket - Socket that delivered the message.
   * @param data - Raw WebSocket message data.
   */
  private receive(socket: WebSocket, data: unknown): void {
    if (this.socket !== socket) return;
    if (typeof data !== 'string') {
      socket.close(1002, 'Invalid event payload');
      return;
    }
    let payload: unknown;
    try {
      payload = JSON.parse(data);
    } catch {
      socket.close(1002, 'Invalid event payload');
      return;
    }
    if (this.isPostRealtimeEvent(payload)) {
      this.eventSubject.next(payload);
    } else {
      socket.close(1002, 'Invalid event payload');
    }
  }

  /**
   * Check the untrusted event structure before it enters application state.
   *
   * @param value - Parsed event payload.
   * @returns Whether the payload has a supported post-event shape.
   */
  private isPostRealtimeEvent(value: unknown): value is PostRealtimeEvent {
    if (typeof value !== 'object' || value === null || !('type' in value)) {
      return false;
    }
    if (value.type === 'post.removed') {
      return 'post_id' in value && typeof value.post_id === 'number';
    }
    if ((value.type === 'post.created' || value.type === 'post.updated') && 'post' in value) {
      const post = value.post;
      return (
        typeof post === 'object' &&
        post !== null &&
        'id' in post &&
        typeof post.id === 'number' &&
        'title' in post &&
        typeof post.title === 'string' &&
        'content' in post &&
        typeof post.content === 'string' &&
        'author' in post &&
        typeof post.author === 'string' &&
        'upvotes' in post &&
        typeof post.upvotes === 'number' &&
        'downvotes' in post &&
        typeof post.downvotes === 'number' &&
        'image_url' in post &&
        (typeof post.image_url === 'string' || post.image_url === null) &&
        'user_vote' in post &&
        (post.user_vote === 'up' || post.user_vote === 'down' || post.user_vote === null) &&
        'is_private' in post &&
        typeof post.is_private === 'boolean' &&
        'is_anonymous' in post &&
        typeof post.is_anonymous === 'boolean' &&
        'is_owner' in post &&
        typeof post.is_owner === 'boolean'
      );
    }
    return false;
  }

  /** Schedule the next reconnect using capped exponential backoff. */
  private scheduleReconnect(): void {
    if (this.retryTimer !== null || typeof window === 'undefined') {
      return;
    }
    const delay = Math.min(1000 * 2 ** this.retryCount, 30_000);
    this.retryCount += 1;
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      this.start();
    }, delay);
  }

  /** Build the WebSocket URL from the configured HTTP API base URL. */
  private socketUrl(): string {
    const url = new URL(`${environment.apiBaseUrl}/ws/posts`, window.location.origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return url.toString();
  }

  /** Log only actual transport transitions, never session or payload data. */
  private setState(state: RealtimeConnectionState): void {
    if (this.state() === state) return;
    this.state.set(state);
    console.info(`[posts realtime] ${state}`);
  }
}
