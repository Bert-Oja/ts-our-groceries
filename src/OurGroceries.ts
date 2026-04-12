/**
 * Unofficial TypeScript wrapper for the Our Groceries API
 *
 * @example
 * ```typescript
 * const og = new OurGroceries()
 * await og.login()
 * const lists = await og.getMyLists()
 * ```
 */
import type {
  OurGroceriesOptions,
  AuthState,
  BatchItem,
  SessionState,
  BatchToggleItem,
  ShoppingList,
  ListItem,
} from './types.js'
import { ENV_USERNAME, ENV_PASSWORD } from './constants.js'
import { InvalidLoginException } from './errors.js'
import { HttpClient } from './http/index.js'
import { Authenticator, SessionManager } from './auth/index.js'
import {
  ListOperations,
  ItemOperations,
  CategoryOperations,
  MasterListOperations,
} from './operations/index.js'
import { SearchHelpers } from './helpers/index.js'
import type {
  GetMyListsResponseType,
  GetListItemsResponseType,
  GetCategoryItemsResponseType,
  ApiResponseType,
} from './schemas.js'

/**
 * Main class for interacting with the Our Groceries API
 */
export class OurGroceries {
  private readonly username: string
  private readonly password: string
  private readonly authState: AuthState = {
    sessionKey: null,
    teamId: null,
    masterListId: null,
    categoryId: null,
  }

  // Internal modules
  private readonly httpClient: HttpClient
  private readonly authenticator: Authenticator
  private readonly sessionManager: SessionManager
  private readonly listOps: ListOperations
  private readonly itemOps: ItemOperations
  private readonly categoryOps: CategoryOperations
  private readonly masterListOps: MasterListOperations
  private readonly searchHelpers: SearchHelpers

  constructor(options: OurGroceriesOptions = {}) {
    this.username = options.username ?? process.env[ENV_USERNAME] ?? ''
    this.password = options.password ?? process.env[ENV_PASSWORD] ?? ''

    if (!this.username || !this.password) {
      throw new InvalidLoginException(
        'Username and password are required. Provide via constructor or environment variables.'
      )
    }

    // Initialize HTTP client
    this.httpClient = new HttpClient(options.retry)

    // Set up auto-login handler
    this.httpClient.setAuthRequiredHandler(async () => {
      await this.authenticator.login(this.username, this.password)
    })

    // Initialize auth modules
    this.authenticator = new Authenticator(this.httpClient, this.authState)
    this.sessionManager = new SessionManager(this.authState)

    // Initialize operation modules
    this.listOps = new ListOperations(this.httpClient, this.authState)
    this.itemOps = new ItemOperations(this.httpClient, this.authState)
    this.categoryOps = new CategoryOperations(this.httpClient, this.authState)
    this.masterListOps = new MasterListOperations(this.httpClient, this.authState)

    // Initialize helpers
    this.searchHelpers = new SearchHelpers(this.listOps)
  }

  // ============================================
  // Authentication
  // ============================================

  /**
   * Log in to Our Groceries and obtain session credentials
   */
  async login(): Promise<void> {
    await this.authenticator.login(this.username, this.password)
  }

  /**
   * Check if currently authenticated
   */
  isAuthenticated(): boolean {
    return this.sessionManager.isAuthenticated()
  }

  // ============================================
  // Session Persistence
  // ============================================

  /**
   * Export session state for persistence
   */
  getSession(): SessionState | null {
    return this.sessionManager.getSession()
  }

  /**
   * Restore session from a previously saved state
   */
  restoreSession(session: SessionState): boolean {
    const restored = this.sessionManager.restoreSession(session)
    if (restored) {
      this.httpClient.setSessionKey(session.sessionKey)
    }
    return restored
  }

  // ============================================
  // List Operations
  // ============================================

  /**
   * Get all shopping lists
   */
  async getMyLists(): Promise<GetMyListsResponseType> {
    return this.listOps.getMyLists()
  }

  /**
   * Get items in a specific list
   */
  async getListItems(listId: string): Promise<GetListItemsResponseType> {
    return this.listOps.getListItems(listId)
  }

  /**
   * Create a new list
   */
  async createList(
    name: string,
    listType: 'SHOPPING' | 'RECIPES' = 'SHOPPING'
  ): Promise<ApiResponseType> {
    return this.listOps.createList(name, listType)
  }

  /**
   * Delete a list
   */
  async deleteList(listId: string): Promise<ApiResponseType> {
    return this.listOps.deleteList(listId)
  }

  /**
   * Rename a list
   */
  async renameList(listId: string, newName: string): Promise<ApiResponseType> {
    return this.listOps.renameList(listId, newName)
  }

  // ============================================
  // Item Operations
  // ============================================

  /**
   * Add an item to a list
   */
  async addItemToList(
    listId: string,
    value: string,
    options: { categoryId?: string; autoCategory?: boolean; note?: string } = {}
  ): Promise<ApiResponseType> {
    return this.itemOps.addItemToList(listId, value, options)
  }

  /**
   * Add multiple items to a list in one request
   */
  async addItemsToList(listId: string, items: BatchItem[]): Promise<ApiResponseType> {
    return this.itemOps.addItemsToList(listId, items)
  }

  /**
   * Remove an item from a list
   */
  async removeItemFromList(listId: string, itemId: string): Promise<ApiResponseType> {
    return this.itemOps.removeItemFromList(listId, itemId)
  }

  /**
   * Remove multiple items from a list
   */
  async removeItemsFromList(listId: string, itemIds: string[]): Promise<ApiResponseType[]> {
    return this.itemOps.removeItemsFromList(listId, itemIds)
  }

  /**
   * Toggle an item's crossed off state
   */
  async toggleItemCrossedOff(
    listId: string,
    itemId: string,
    crossOff = false
  ): Promise<ApiResponseType> {
    return this.itemOps.toggleItemCrossedOff(listId, itemId, crossOff)
  }

  /**
   * Toggle multiple items' crossed off state
   */
  async toggleItemsCrossedOff(
    listId: string,
    items: BatchToggleItem[]
  ): Promise<ApiResponseType[]> {
    return this.itemOps.toggleItemsCrossedOff(listId, items)
  }

  /**
   * Change an item on a list
   */
  async changeItemOnList(
    listId: string,
    itemId: string,
    categoryId: string,
    value: string
  ): Promise<ApiResponseType> {
    return this.itemOps.changeItemOnList(listId, itemId, categoryId, value)
  }

  /**
   * Delete all crossed off items from a list
   */
  async deleteAllCrossedOffFromList(listId: string): Promise<ApiResponseType> {
    return this.itemOps.deleteAllCrossedOffFromList(listId)
  }

  // ============================================
  // Category Operations
  // ============================================

  /**
   * Get all category items
   */
  async getCategoryItems(): Promise<GetCategoryItemsResponseType> {
    return this.categoryOps.getCategoryItems()
  }

  /**
   * Create a new category
   */
  async createCategory(name: string): Promise<ApiResponseType> {
    return this.categoryOps.createCategory(name)
  }

  /**
   * Get the category list
   */
  async getCategoryList(): Promise<ApiResponseType> {
    return this.categoryOps.getCategoryList()
  }

  // ============================================
  // Master List Operations
  // ============================================

  /**
   * Get the master list
   */
  async getMasterList(): Promise<GetListItemsResponseType> {
    return this.masterListOps.getMasterList()
  }

  /**
   * Add an item to the master list
   */
  async addItemToMasterList(value: string, categoryId: string): Promise<ApiResponseType> {
    return this.masterListOps.addItemToMasterList(value, categoryId)
  }

  // ============================================
  // Search Helpers
  // ============================================

  /**
   * Find a list by name
   */
  async findListByName(
    name: string,
    options: { caseSensitive?: boolean; exact?: boolean } = {}
  ): Promise<ShoppingList | undefined> {
    return this.searchHelpers.findListByName(name, options)
  }

  /**
   * Find all lists matching a name pattern
   */
  async findListsByName(
    name: string,
    options: { caseSensitive?: boolean; exact?: boolean } = {}
  ): Promise<ShoppingList[]> {
    return this.searchHelpers.findListsByName(name, options)
  }

  /**
   * Find an item in a list by name
   */
  async findItemByName(
    listId: string,
    name: string,
    options: { caseSensitive?: boolean; exact?: boolean } = {}
  ): Promise<ListItem | undefined> {
    return this.searchHelpers.findItemByName(listId, name, options)
  }

  /**
   * Find all items in a list matching a name pattern
   */
  async findItemsByName(
    listId: string,
    name: string,
    options: { caseSensitive?: boolean; exact?: boolean } = {}
  ): Promise<ListItem[]> {
    return this.searchHelpers.findItemsByName(listId, name, options)
  }
}
