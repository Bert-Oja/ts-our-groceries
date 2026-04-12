import { describe, it, expect, beforeEach } from 'vitest'
import { OurGroceries } from '../../src/OurGroceries.js'
import {
  createMockAdapter,
  resetEnv,
  mockLogin,
  mockApiCall,
  mockGetMyListsResponse,
  mockGetListItemsResponse,
} from '../testUtils.js'

describe('Search Helpers', () => {
  let mockAxios: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    mockAxios = createMockAdapter()
    resetEnv()
  })

  describe('findListByName', () => {
    it('should find a list by name (case-insensitive)', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetMyListsResponse)

      const list = await og.findListByName('groceries')

      expect(list).toBeDefined()
      expect(list!.name).toBe('Groceries')
    })

    it('should find a list with exact match', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetMyListsResponse)

      const list = await og.findListByName('Groceries', { exact: true })

      expect(list).toBeDefined()
      expect(list!.name).toBe('Groceries')
    })

    it('should not find list with exact case-sensitive mismatch', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetMyListsResponse)

      const notFound = await og.findListByName('groceries', { exact: true, caseSensitive: true })

      expect(notFound).toBeUndefined()
    })
  })

  describe('findListsByName', () => {
    it('should find all lists matching a name', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetMyListsResponse)

      const lists = await og.findListsByName('list')

      // Neither list has 'list' in the name in our mock data
      expect(lists).toHaveLength(0)
    })
  })

  describe('findItemByName', () => {
    it('should find an item by name', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetListItemsResponse)

      const item = await og.findItemByName('list-1', 'milk')

      expect(item).toBeDefined()
      expect(item!.value).toBe('Milk')
    })
  })

  describe('findItemsByName', () => {
    it('should find all items matching a name', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      mockLogin(mockAxios)
      mockApiCall(mockAxios, mockGetListItemsResponse)

      const items = await og.findItemsByName('list-1', 'm')

      expect(items).toHaveLength(1) // Only 'Milk' contains 'm'
    })
  })
})
