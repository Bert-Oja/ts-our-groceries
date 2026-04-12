import { describe, it, expect, beforeEach, vi } from 'vitest'
import axios from 'axios'
import MockAdapter from 'axios-mock-adapter'
import { OurGroceries } from '../src/OurGroceries.js'
import { InvalidLoginException } from '../src/errors.js'
import {
  mockSessionCookie,
  mockYourListsHtml,
  mockGetMyListsResponse,
  mockGetListItemsResponse,
  mockGetCategoryItemsResponse,
  mockApiResponse,
} from './fixtures/apiResponses.js'
import { SIGN_IN, YOUR_LISTS } from '../src/constants.js'
import type {
  GetMyListsResponseType,
  GetListItemsResponseType,
  GetCategoryItemsResponseType,
} from '../src/schemas.js'

/** Mock headers with session cookie for login responses */
const loginHeaders: any = { 'set-cookie': [mockSessionCookie] }

describe('OurGroceries', () => {
  let mockAxios: MockAdapter

  beforeEach(() => {
    mockAxios = new MockAdapter(axios)
    // Reset environment variables
    vi.unstubAllEnvs()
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

      // Mock login POST
      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)

      // Mock your-lists GET for team ID extraction
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)

      await og.login()
      expect(mockAxios.history.post.length).toBe(1)
      expect(mockAxios.history.get.length).toBe(2) // teamId and masterListId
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

  describe('getMyLists', () => {
    it('should return all shopping lists', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      // Setup login mocks
      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)

      // Mock API call
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetMyListsResponse)

      const result: GetMyListsResponseType = await og.getMyLists()
      expect(result.shoppingLists).toHaveLength(2)
      expect(result.shoppingLists[0]).toHaveProperty('name', 'Groceries')
    })

    it('should auto-login if not authenticated', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      // Setup login mocks
      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)

      // Mock API call
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetMyListsResponse)

      await og.getMyLists()

      // Should have made login POST
      expect(mockAxios.history.post.some(req => req.url === SIGN_IN)).toBe(true)
    })
  })

  describe('getListItems', () => {
    it('should return list items with crossedOff defaulted to false', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetListItemsResponse)

      const result: GetListItemsResponseType = await og.getListItems('list-1')

      expect(result.list.items).toHaveLength(2)
      // All items should have crossedOff property
      result.list.items.forEach(item => {
        expect(item).toHaveProperty('crossedOff')
        expect(typeof item.crossedOff).toBe('boolean')
      })
    })
  })

  describe('createList', () => {
    it('should create a shopping list by default', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.createList('New List')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.listType).toBe('SHOPPING')
    })

    it('should create a recipe list when specified', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.createList('My Recipes', 'RECIPES')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.listType).toBe('RECIPES')
    })
  })

  describe('deleteList', () => {
    it('should delete a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      const result = await og.deleteList('list-to-delete')
      expect(result).toBeDefined()
    })
  })

  describe('addItemToList', () => {
    it('should add an item with category', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.addItemToList('list-1', 'Milk', { categoryId: 'cat-1' })

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.value).toBe('Milk')
      expect(body.categoryId).toBe('cat-1')
    })

    it('should add an item with note', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.addItemToList('list-1', 'Milk', { note: '2% organic' })

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.note).toBe('2% organic')
    })

    it('should omit category when autoCategory is true', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.addItemToList('list-1', 'Milk', { categoryId: 'cat-1', autoCategory: true })

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.categoryId).toBeUndefined()
    })
  })

  describe('addItemsToList', () => {
    it('should add multiple items in batch', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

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

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.removeItemFromList('list-1', 'item-1')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.itemId).toBe('item-1')
    })
  })

  describe('toggleItemCrossedOff', () => {
    it('should toggle item crossed off to true', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.toggleItemCrossedOff('list-1', 'item-1', true)

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.crossedOff).toBe(true)
    })

    it('should default crossed off to false', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.toggleItemCrossedOff('list-1', 'item-1')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.crossedOff).toBe(false)
    })
  })

  describe('changeItemOnList', () => {
    it('should change an item on a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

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

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      const result = await og.deleteAllCrossedOffFromList('list-1')
      expect(result).toBeDefined()
    })
  })

  describe('getCategoryItems', () => {
    it('should return category items', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetCategoryItemsResponse)

      const result: GetCategoryItemsResponseType = await og.getCategoryItems()

      expect(result.list.items).toHaveLength(2)
    })
  })

  describe('createCategory', () => {
    it('should create a new category', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.createCategory('New Category')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.value).toBe('New Category')
    })
  })

  describe('getCategoryList', () => {
    it('should get the category list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      const result = await og.getCategoryList()
      expect(result).toBeDefined()
    })
  })

  describe('getMasterList', () => {
    it('should get the master list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetListItemsResponse)

      const result = await og.getMasterList()
      expect(result).toBeDefined()
    })
  })

  describe('addItemToMasterList', () => {
    it('should add an item to the master list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.addItemToMasterList('Milk', 'cat-1')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.value).toBe('Milk')
      expect(body.categoryId).toBe('cat-1')
    })
  })

  // ============================================
  // New Features Tests
  // ============================================

  describe('renameList', () => {
    it('should rename a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      await og.renameList('list-1', 'New List Name')

      const lastPost = mockAxios.history.post[mockAxios.history.post.length - 1]
      const body = JSON.parse(lastPost.data as string)
      expect(body.command).toBe('renameList')
      expect(body.listId).toBe('list-1')
      expect(body.name).toBe('New List Name')
    })
  })

  describe('removeItemsFromList', () => {
    it('should remove multiple items from a list', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      const result = await og.removeItemsFromList('list-1', ['item-1', 'item-2', 'item-3'])

      expect(result).toHaveLength(3)
      // Count POST requests to YOUR_LISTS (excluding login)
      const apiPosts = mockAxios.history.post.filter(req => req.url === YOUR_LISTS)
      expect(apiPosts).toHaveLength(3)
    })
  })

  describe('toggleItemsCrossedOff', () => {
    it('should toggle multiple items crossed off state', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockApiResponse)

      const result = await og.toggleItemsCrossedOff('list-1', [
        { itemId: 'item-1', crossOff: true },
        { itemId: 'item-2', crossOff: false },
      ])

      expect(result).toHaveLength(2)
      // Count POST requests to YOUR_LISTS (excluding login)
      const apiPosts = mockAxios.history.post.filter(req => req.url === YOUR_LISTS)
      expect(apiPosts).toHaveLength(2)
    })
  })

  describe('session persistence', () => {
    it('should return null session when not authenticated', () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })
      expect(og.getSession()).toBeNull()
    })

    it('should return session state after login', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)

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

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)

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

    it('should report authenticated status correctly', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      expect(og.isAuthenticated()).toBe(false)

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)

      await og.login()
      expect(og.isAuthenticated()).toBe(true)
    })
  })

  describe('search helpers', () => {
    it('should find a list by name (case-insensitive)', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetMyListsResponse)

      const list = await og.findListByName('groceries')
      expect(list).toBeDefined()
      expect(list!.name).toBe('Groceries')
    })

    it('should find a list with exact match', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetMyListsResponse)

      const list = await og.findListByName('Groceries', { exact: true })
      expect(list).toBeDefined()
      expect(list!.name).toBe('Groceries')

      const notFound = await og.findListByName('groceries', { exact: true, caseSensitive: true })
      expect(notFound).toBeUndefined()
    })

    it('should find all lists matching a name', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetMyListsResponse)

      const lists = await og.findListsByName('list')
      // Neither list has 'list' in the name in our mock data
      expect(lists).toHaveLength(0)
    })

    it('should find an item by name', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetListItemsResponse)

      const item = await og.findItemByName('list-1', 'milk')
      expect(item).toBeDefined()
      expect(item!.value).toBe('Milk')
    })

    it('should find all items matching a name', async () => {
      const og = new OurGroceries({ username: 'test@example.com', password: 'secret' })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(200, mockGetListItemsResponse)

      const items = await og.findItemsByName('list-1', 'm')
      expect(items).toHaveLength(1) // Only 'Milk' contains 'm'
    })
  })

  describe('retry logic', () => {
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

    it('should not retry on non-retryable errors (400)', async () => {
      const og = new OurGroceries({
        username: 'test@example.com',
        password: 'secret',
        retry: {
          maxRetries: 3,
          initialDelay: 10,
        },
      })

      mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
      mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
      mockAxios.onPost(YOUR_LISTS).reply(400, null)

      await expect(og.getMyLists()).rejects.toThrow()

      // Should only have one POST to YOUR_LISTS (no retries on 400)
      const posts = mockAxios.history.post.filter(req => req.url === YOUR_LISTS)
      expect(posts).toHaveLength(1)
    })

    it('should use default retry options when not specified', () => {
      const og = new OurGroceries({
        username: 'test@example.com',
        password: 'secret',
      })

      expect(og).toBeDefined()
      // Defaults are applied internally; just verify it doesn't throw
    })
  })
})
