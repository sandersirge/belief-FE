// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
/** The authenticated account returned by the backend. */
export interface AuthUser {
  /** Stable account identifier. */
  id: number;
  /** Public username displayed on non-anonymous posts. */
  username: string;
}
