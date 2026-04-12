import { describe, it, expect, beforeEach } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import {
  createMockAdapter,
  resetEnv,
  mockLogin,
  mockApiCall,
  mockGetMyListsResponse,
  mockApiResponse,
  SIGN_IN,
} from '../testUtils.js'
import type { GetMyListsResponseType } from '../../src/schemas.js'

describe('List Operations', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  describe('getMyLists', () => {
    it('should return all shopping lists', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetMyListsResponse)

      const result: GetMyListsResponseType = await og.getMyLists()

      expect(result.shoppingLists).toHaveLength(2)
      expect(result.shoppingLists[0]).toHaveProperty('name', 'Groceries')
    })

    it('should auto-login if not authenticated', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetMyListsResponse)

      await og.getMyLists()

      // Should have made login POST (auto-login)
      expect(mockAxios.history.post.some(req => req.url === SIGN_IN)).toBe(true)
    })
  })

  describe('createList', () => {
    it('should create a shopping list by default', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.createList('New List')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.listType).toBe('SHOPPING')
    })

    it('should create a recipe list when specified', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.createList('My Recipes', 'RECIPES')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.listType).toBe('RECIPES')
    })
  })

  describe('deleteList', () => {
    it('should delete a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      const result = await og.deleteList('list-to-delete')

      expect(result).toBeDefined()
    })
  })

  describe('renameList', () => {
    it('should rename a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.renameList('list-1', 'New List Name')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.command).toBe('renameList')
      expect(body.listId).toBe('list-1')
      expect(body.name).toBe('New List Name')
    })
  })
})
