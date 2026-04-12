import { describe, it, expect, beforeEach, vi } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import { InvalidLoginException } from '../../src/errors.js'
import {
  createMockAdapter,
  resetEnv,
  mockLogin,
  loginHeaders,
  SIGN_IN,
  YOUR_LISTS,
} from '../testUtils.js'

describe('Authentication', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  describe('constructor', () => {
    it('should throw when no credentials provided', () => {
      expect(() => new OurGroceries()).toThrow(InvalidLoginException)
    })

    it('should accept credentials via constructor', () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      expect(og).toBeDefined()
    })

    it('should accept credentials via environment variables', () => {
      vi.stubEnv('OUR_GROCERIES_USERNAME', 'env@example.com')
      vi.stubEnv('OUR_GROCERIES_PASSWORD', 'env-secret')

      const og = new OurGroceries()
      expect(og).toBeDefined()
    })

    it('should prefer constructor credentials over environment', () => {
      vi.stubEnv('OUR_GROCERIES_USERNAME', 'env@example.com')
      vi.stubEnv('OUR_GROCERIES_PASSWORD', 'env-secret')

      const og = new OurGroceries({ username: 'override@example.com', password: 'override-secret' })
      expect(og).toBeDefined()
    })
  })

  describe('login', () => {
    it('should successfully login and extract session data', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios
        .onGet(YOUR_LISTS)
        .reply(
          200,
          '<script>g_teamId = "team-123";</script><script>g_masterListUrl = "/your-lists/list/master-456";</script><script>g_staticMetalist = [{"id":"cat-123","listType":"CATEGORY"}];</script>'
        )

      await og.login()
      expect(mockAxios.history.post.length).toBe(1)
      expect(mockAxios.history.get.length).toBe(1) // single GET extracts all session data
    })

    it('should throw InvalidLoginException when no session cookie', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(200, '', {})

      await expect(og.login()).rejects.toThrow(InvalidLoginException)
    })

    it('should throw InvalidLoginException when cannot extract team ID', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, '<html><body>No team ID here</body></html>')

      await expect(og.login()).rejects.toThrow(InvalidLoginException)
    })
  })

  describe('isAuthenticated', () => {
    it('should return false before login', () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      expect(og.isAuthenticated()).toBe(false)
    })

    it('should return true after login', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)

      await og.login()
      expect(og.isAuthenticated()).toBe(true)
    })
  })

  describe('session persistence', () => {
    it('should return null session when not authenticated', () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      expect(og.getSession()).toBeNull()
    })

    it('should return session state after login', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)

      await og.login()

      const session = og.getSession()
      expect(session).not.toBeNull()
      expect(session!.sessionKey).toBe('mock-session-key-12345')
      expect(session!.teamId).toBe('team-abc123')
      expect(session!.masterListId).toBe('master-list-id-456')
      expect(session!.categoryId).toBe('cat-123')
      expect(session!.createdAt).toBeDefined()
    })

    it('should restore session from saved state', async () => {
      const og1 = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)

      await og1.login()
      const session = og1.getSession()

      // Create new instance and restore
      const og2 = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      expect(og2.isAuthenticated()).toBe(false)

      const restored = og2.restoreSession(session!)
      expect(restored).toBe(true)
      expect(og2.isAuthenticated()).toBe(true)
    })

    it('should return false when restoring invalid session', () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      const restored = og.restoreSession({
        sessionKey: '',
        teamId: '',
        masterListId: '',
        categoryId: '',
        createdAt: Date.now(),
      })

      expect(restored).toBe(false)
    })
  })
})
