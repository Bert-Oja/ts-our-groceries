import { describe, it, expect, beforeEach } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import {
  createMockAdapter,
  resetEnv,
  mockLogin,
  mockApiCall,
  mockGetListItemsResponse,
  mockApiResponse,
  YOUR_LISTS,
} from '../testUtils.js'
import type { GetListItemsResponseType } from '../../src/schemas.js'

describe('Item Operations', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  describe('getListItems', () => {
    it('should return list items with crossedOff defaulted to false', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetListItemsResponse)

      const result: GetListItemsResponseType = await og.getListItems('list-1')

      expect(result.list.items).toHaveLength(2)
      result.list.items.forEach(item => {
        expect(item).toHaveProperty('crossedOff')
        expect(typeof item.crossedOff).toBe('boolean')
      })
    })
  })

  describe('addItemToList', () => {
    it('should add an item with category', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.addItemToList('list-1', 'Milk', { categoryId: 'cat-1' })

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.value).toBe('Milk')
      expect(body.categoryId).toBe('cat-1')
    })

    it('should add an item with note', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.addItemToList('list-1', 'Milk', { note: '2% organic' })

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.note).toBe('2% organic')
    })

    it('should omit category when autoCategory is true', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.addItemToList('list-1', 'Milk', { categoryId: 'cat-1', autoCategory: true })

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.categoryId).toBeUndefined()
    })
  })

  describe('addItemsToList', () => {
    it('should add multiple items in batch', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.addItemsToList('list-1', [
        { value: 'Milk' },
        { value: 'Bread', categoryId: 'cat-1' },
        { value: 'Eggs', note: 'Free range' },
      ])

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.items).toHaveLength(3)
    })
  })

  describe('removeItemFromList', () => {
    it('should remove an item from a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.removeItemFromList('list-1', 'item-1')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.itemId).toBe('item-1')
    })
  })

  describe('removeItemsFromList', () => {
    it('should remove multiple items from a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      const result = await og.removeItemsFromList('list-1', ['item-1', 'item-2', 'item-3'])

      expect(result).toHaveLength(3)
      const apiPosts = mockAxios.history.post.filter(req => req.url === YOUR_LISTS)
      expect(apiPosts).toHaveLength(3)
    })
  })

  describe('toggleItemCrossedOff', () => {
    it('should toggle item crossed off to true', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.toggleItemCrossedOff('list-1', 'item-1', true)

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.crossedOff).toBe(true)
    })

    it('should default crossed off to false', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.toggleItemCrossedOff('list-1', 'item-1')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.crossedOff).toBe(false)
    })
  })

  describe('toggleItemsCrossedOff', () => {
    it('should toggle multiple items crossed off state', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      const result = await og.toggleItemsCrossedOff('list-1', [
        { itemId: 'item-1', crossOff: true },
        { itemId: 'item-2', crossOff: false },
      ])

      expect(result).toHaveLength(2)
      const apiPosts = mockAxios.history.post.filter(req => req.url === YOUR_LISTS)
      expect(apiPosts).toHaveLength(2)
    })
  })

  describe('changeItemOnList', () => {
    it('should change an item on a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      await og.changeItemOnList('list-1', 'item-1', 'cat-1', 'Updated Item')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.newValue).toBe('Updated Item')
      expect(body.itemId).toBe('item-1')
    })
  })

  describe('deleteAllCrossedOffFromList', () => {
    it('should delete all crossed off items', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockApiResponse)

      const result = await og.deleteAllCrossedOffFromList('list-1')

      expect(result).toBeDefined()
    })
  })
})
