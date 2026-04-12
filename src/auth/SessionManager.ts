/**
 * Session persistence management
 */
import type { AuthState, SessionState } from '../types.js'

/**
 * Manages session state and persistence
 */
export class SessionManager {
  constructor(private readonly authState: AuthState) {}

  /**
   * Export session state for persistence
   * Use this to save the session and avoid repeated logins
   */
  getSession(): SessionState | null {
    if (
      !this.authState.sessionKey ||
      !this.authState.teamId ||
      !this.authState.masterListId ||
      !this.authState.categoryId
    ) {
      return null
    }
    return {
      sessionKey: this.authState.sessionKey,
      teamId: this.authState.teamId,
      masterListId: this.authState.masterListId,
      categoryId: this.authState.categoryId,
      createdAt: Date.now(),
    }
  }

  /**
   * Restore session from a previously saved state
   * Returns true if session was restored successfully
   */
  restoreSession(session: SessionState): boolean {
    if (!session.sessionKey || !session.teamId || !session.masterListId || !session.categoryId) {
      return false
    }
    this.authState.sessionKey = session.sessionKey
    this.authState.teamId = session.teamId
    this.authState.masterListId = session.masterListId
    this.authState.categoryId = session.categoryId
    return true
  }

  /**
   * Check if currently authenticated
   */
  isAuthenticated(): boolean {
    return this.authState.sessionKey !== null
  }

  /**
   * Clear the current session
   */
  clearSession(): void {
    this.authState.sessionKey = null
    this.authState.teamId = null
    this.authState.masterListId = null
    this.authState.categoryId = null
  }
}
