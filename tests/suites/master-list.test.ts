import { describe, it, expect, beforeEach } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import {
  createMockAdapter,
  resetEnv,
  mockLogin,
  mockApiCall,
  mockGetListItemsResponse,
  mockApiResponse,
} from '../testUtils.js'

describe('Master List Operations', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  describe('getMasterList', () => {
    it('should get the master list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetListItemsResponse)

      const result = await og.getMasterList()

      expect(result).toBeDefined()
    })
  })

  describe('addItemToMasterList', () => {
    it('should add an item to the master list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.addItemToMasterList('Milk', 'cat-1')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.value).toBe('Milk')
      expect(body.categoryId).toBe('cat-1')
    })
  })
})
