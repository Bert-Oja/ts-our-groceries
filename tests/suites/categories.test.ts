import { describe, it, expect, beforeEach } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import {
  createMockAdapter,
  resetEnv,
  mockLogin,
  mockApiCall,
  mockGetCategoryItemsResponse,
  mockApiResponse,
} from '../testUtils.js'
import type { GetCategoryItemsResponseType } from '../../src/schemas.js'

describe('Category Operations', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  describe('getCategoryItems', () => {
    it('should return category items', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetCategoryItemsResponse)

      const result: GetCategoryItemsResponseType = await og.getCategoryItems()

      expect(result.list.items).toHaveLength(2)
    })
  })

  describe('createCategory', () => {
    it('should create a new category', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.createCategory('New Category')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.value).toBe('New Category')
    })
  })

  describe('getCategoryList', () => {
    it('should get the category list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      const result = await og.getCategoryList()

      expect(result).toBeDefined()
    })
  })
})
