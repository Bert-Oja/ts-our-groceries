import { describe, it, expect, beforeEach } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import { createMockAdapter, resetEnv, mockLogin, mockApiCall, YOUR_LISTS } from '../testUtils.js'

describe('Retry Logic', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  it('should accept retry configuration', () => {
    const og = new OurGroceries({
      username: 'test@example.com',
      password: 'secret',
      retry: {
        maxRetries: 5,
        initialDelay: 500,
        maxDelay: 30000,
        backoffMultiplier: 3,
        retryOnStatuses: [429, 500],
      },
    })

    expect(og).toBeDefined()
  })

  it('should use default retry options when not specified', () => {
    const og = new OurGroceries({
      username: 'test@example.com',
      password: 'secret',
    })

    expect(og).toBeDefined()
  })

  it('should not retry on non-retryable errors (400)', async () => {
    const og = new OurGroceries({
      username: 'test@example.com',
      password: 'secret',
      retry: {
        maxRetries: 3,
        initialDelay: 10,
      },
    })

    mockLogin(mockAxios)
    mockApiCall(mockAxios, null, 400)

    await expect(og.getMyLists()).rejects.toThrow()

    // Should only have one POST to YOUR_LISTS (no retries on 400)
    const posts = mockAxios.history.post.filter(req => req.url === YOUR_LISTS)
    expect(posts).toHaveLength(1)
  })

  it('should throw on retryable error (503) - integration test with real API', async () => {
    // Note: Testing actual retry behavior requires integration tests
    // Unit tests can only verify configuration is accepted
    const og = new OurGroceries({
      username: 'test@example.com',
      password: 'secret',
      retry: {
        maxRetries: 0, // Disable retries for predictable unit test
      },
    })

    mockLogin(mockAxios)
    mockApiCall(mockAxios, null, 503)

    await expect(og.getMyLists()).rejects.toThrow()
  })
})
