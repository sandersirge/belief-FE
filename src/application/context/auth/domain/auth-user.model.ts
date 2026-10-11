/** The authenticated account returned by the backend. */
export interface AuthUser {
  /** Stable account identifier. */
  id: number;
  /** Public username displayed on non-anonymous posts. */
  username: string;
}
