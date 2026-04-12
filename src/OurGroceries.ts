import axios, { type AxiosInstance, AxiosError } from 'axios'
import type {
  OurGroceriesOptions,
  AuthState,
  BatchItem,
  RetryOptions,
  SessionState,
  BatchToggleItem,
  SearchOptions,
  ShoppingList,
  ListItem,
} from './types.js'
import {
  BASE_URL,
  SIGN_IN,
  YOUR_LISTS,
  COOKIE_KEY_SESSION,
  FORM_KEY_USERNAME,
  FORM_KEY_PASSWORD,
  FORM_KEY_ACTION,
  FORM_VALUE_ACTION,
  ACTION_GET_LIST,
  ACTION_GET_LISTS,
  ACTION_ITEM_CROSSED_OFF,
  ACTION_ITEM_ADD,
  ACTION_ITEM_ADD_ITEMS,
  ACTION_ITEM_REMOVE,
  ACTION_ITEM_CHANGE_VALUE,
  ACTION_LIST_CREATE,
  ACTION_LIST_REMOVE,
  ACTION_LIST_RENAME,
  ACTION_GET_CATEGORY_LIST,
  ACTION_LIST_DELETE_ALL_CROSSED_OFF,
  ATTR_LIST_ID,
  ATTR_LIST_NAME,
  ATTR_LIST_TYPE,
  ATTR_ITEM_ID,
  ATTR_ITEM_CROSSED,
  ATTR_ITEM_VALUE,
  ATTR_ITEM_CATEGORY,
  ATTR_ITEM_NOTE,
  ATTR_ITEMS,
  ATTR_COMMAND,
  ATTR_TEAM_ID,
  ATTR_CATEGORY_ID,
  ATTR_ITEM_NEW_VALUE,
  REGEX_TEAM_ID,
  REGEX_MASTER_LIST_ID,
  REGEX_STATIC_METALIST,
  ENV_USERNAME,
  ENV_PASSWORD,
  LIST_TYPE_SHOPPING,
} from './constants.js'
import { InvalidLoginException } from './errors.js'
import {
  GetMyListsResponseSchema,
  GetListItemsResponseSchema,
  GetCategoryItemsResponseSchema,
  ApiResponseSchema,
  StaticMetaListItemSchema,
  type GetMyListsResponseType,
  type GetListItemsResponseType,
  type GetCategoryItemsResponseType,
  type ApiResponseType,
} from './schemas.js'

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
export class OurGroceries {
  private readonly username: string
  private readonly password: string
  private readonly retryOptions: Required<RetryOptions>
  private readonly authState: AuthState = {
    sessionKey: null,
    teamId: null,
    masterListId: null,
    categoryId: null,
  }
  private axiosInstance: AxiosInstance

  constructor(options: OurGroceriesOptions = {}) {
    this.username = options.username ?? process.env[ENV_USERNAME] ?? ''
    this.password = options.password ?? process.env[ENV_PASSWORD] ?? ''

    if (!this.username || !this.password) {
      throw new InvalidLoginException(
        'Username and password are required. Provide via constructor or environment variables.'
      )
    }

    this.retryOptions = {
      maxRetries: options.retry?.maxRetries ?? 3,
      initialDelay: options.retry?.initialDelay ?? 1000,
      maxDelay: options.retry?.maxDelay ?? 10000,
      backoffMultiplier: options.retry?.backoffMultiplier ?? 2,
      retryOnStatuses: options.retry?.retryOnStatuses ?? [408, 429, 500, 502, 503, 504],
    }

    this.axiosInstance = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
    })
  }

  /**
   * Log in to Our Groceries and obtain session credentials
   */
  async login(): Promise<void> {
    await this.getSessionCookie()
    await this.getTeamId()
    await this.getMasterListId()
  }

  /**
   * Ensure we're logged in before making API calls
   */
  private async ensureAuthenticated(): Promise<void> {
    if (!this.authState.sessionKey) {
      await this.login()
    }
  }

  /**
   * Get session cookie from login
   */
  private async getSessionCookie(): Promise<void> {
    const formData = new URLSearchParams()
    formData.append(FORM_KEY_USERNAME, this.username)
    formData.append(FORM_KEY_PASSWORD, this.password)
    formData.append(FORM_KEY_ACTION, FORM_VALUE_ACTION)

    const response = await this.axiosInstance.post(SIGN_IN, formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400,
    })

    const cookies = response.headers['set-cookie']
    if (!cookies) {
      throw new InvalidLoginException('No session cookie returned from login')
    }

    for (const cookie of cookies) {
      if (cookie.startsWith(COOKIE_KEY_SESSION)) {
        const match = cookie.match(new RegExp(`${COOKIE_KEY_SESSION}=([^;]+)`))
        if (match) {
          this.authState.sessionKey = match[1]
          return
        }
      }
    }

    throw new InvalidLoginException('Could not find session cookie in response')
  }

  /**
   * Extract team ID from the your-lists page
   */
  private async getTeamId(): Promise<void> {
    const response = await this.axiosInstance.get(YOUR_LISTS, {
      headers: this.getAuthHeaders(),
    })

    const html = response.data
    const teamIdMatch = html.match(REGEX_TEAM_ID)
    if (!teamIdMatch?.[1]) {
      throw new InvalidLoginException('Could not extract team ID from response')
    }
    this.authState.teamId = teamIdMatch[1]

    // Also extract category ID from static metalist
    const metalistMatch = html.match(REGEX_STATIC_METALIST)
    if (metalistMatch?.[1]) {
      try {
        const metalist = JSON.parse(metalistMatch[1])
        const validated = metalist.map((item: unknown) => StaticMetaListItemSchema.parse(item))
        const categoryList = validated.find(
          (item: { listType: string }) => item.listType === 'CATEGORY'
        )
        if (categoryList) {
          this.authState.categoryId = categoryList.id
        }
      } catch {
        // Ignore parsing errors
      }
    }
  }

  /**
   * Extract master list ID from the your-lists page
   */
  private async getMasterListId(): Promise<void> {
    const response = await this.axiosInstance.get(YOUR_LISTS, {
      headers: this.getAuthHeaders(),
    })

    const html = response.data
    const match = html.match(REGEX_MASTER_LIST_ID)
    if (!match?.[1]) {
      throw new InvalidLoginException('Could not extract master list ID from response')
    }
    this.authState.masterListId = match[1]
  }

  /**
   * Get authenticated headers
   */
  private getAuthHeaders(): Record<string, string> {
    return {
      Cookie: `${COOKIE_KEY_SESSION}=${this.authState.sessionKey}`,
    }
  }

  /**
   * Make a POST request to the API with retry logic
   */
  private async post<T>(
    command: string,
    otherPayload?: Record<string, unknown>,
    attempt = 1
  ): Promise<T> {
    await this.ensureAuthenticated()

    const payload: Record<string, unknown> = {
      [ATTR_COMMAND]: command,
    }

    if (this.authState.teamId) {
      payload[ATTR_TEAM_ID] = this.authState.teamId
    }

    if (otherPayload) {
      Object.assign(payload, otherPayload)
    }

    try {
      const response = await this.axiosInstance.post(YOUR_LISTS, payload, {
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json',
        },
      })

      return response.data
    } catch (error) {
      if (this.shouldRetry(error, attempt)) {
        const delay = this.calculateDelay(attempt)
        await this.sleep(delay)
        return this.post<T>(command, otherPayload, attempt + 1)
      }
      throw error
    }
  }

  /**
   * Determine if request should be retried
   */
  private shouldRetry(error: unknown, attempt: number): boolean {
    if (attempt >= this.retryOptions.maxRetries) {
      return false
    }

    if (error instanceof AxiosError) {
      const status = error.response?.status
      if (status && this.retryOptions.retryOnStatuses.includes(status)) {
        return true
      }
      // Retry on network errors
      if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
        return true
      }
    }

    return false
  }

  /**
   * Calculate delay for retry with exponential backoff
   */
  private calculateDelay(attempt: number): number {
    const delay =
      this.retryOptions.initialDelay * Math.pow(this.retryOptions.backoffMultiplier, attempt - 1)
    return Math.min(delay, this.retryOptions.maxDelay)
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  // ============================================
  // List Operations
  // ============================================

  /**
   * Get all shopping lists
   */
  async getMyLists(): Promise<GetMyListsResponseType> {
    const data = await this.post<Record<string, unknown>>(ACTION_GET_LISTS)

    // Store categoryListId and masterListId from response
    if (data.categoryListId) {
      this.authState.categoryId = data.categoryListId as string
    }
    if (data.masterListId) {
      this.authState.masterListId = data.masterListId as string
    }

    // Add listType based on which array the list came from
    if (data.shoppingLists) {
      data.shoppingLists = (data.shoppingLists as Array<Record<string, unknown>>).map(list => ({
        ...list,
        listType: list.listType ?? 'SHOPPING',
      }))
    }
    if (data.recipes) {
      data.recipes = (data.recipes as Array<Record<string, unknown>>).map(list => ({
        ...list,
        listType: list.listType ?? 'RECIPES',
      }))
    }

    return GetMyListsResponseSchema.parse(data)
  }

  /**
   * Get items in a specific list
   */
  async getListItems(listId: string): Promise<GetListItemsResponseType> {
    const data = await this.post(ACTION_GET_LIST, { [ATTR_LIST_ID]: listId })

    // Ensure all items have crossedOff property
    const parsed = GetListItemsResponseSchema.parse(data)
    if (parsed.list.items) {
      parsed.list.items = parsed.list.items.map(item => ({
        ...item,
        crossedOff: item.crossedOff ?? false,
      }))
    }

    return parsed
  }

  /**
   * Create a new list
   */
  async createList(
    name: string,
    listType: 'SHOPPING' | 'RECIPES' = LIST_TYPE_SHOPPING
  ): Promise<ApiResponseType> {
    const data = await this.post(ACTION_LIST_CREATE, {
      [ATTR_LIST_NAME]: name,
      [ATTR_LIST_TYPE]: listType,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Delete a list
   */
  async deleteList(listId: string): Promise<ApiResponseType> {
    const data = await this.post(ACTION_LIST_REMOVE, {
      [ATTR_LIST_ID]: listId,
      [ATTR_TEAM_ID]: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Rename a list
   */
  async renameList(listId: string, newName: string): Promise<ApiResponseType> {
    const data = await this.post(ACTION_LIST_RENAME, {
      [ATTR_LIST_ID]: listId,
      [ATTR_LIST_NAME]: newName,
      [ATTR_TEAM_ID]: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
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
    const payload: Record<string, unknown> = {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_VALUE]: value,
    }

    if (!options.autoCategory && options.categoryId) {
      payload[ATTR_ITEM_CATEGORY] = options.categoryId
    }

    if (options.note) {
      payload[ATTR_ITEM_NOTE] = options.note
    }

    const data = await this.post(ACTION_ITEM_ADD, payload)
    return ApiResponseSchema.parse(data)
  }

  /**
   * Add multiple items to a list in one request
   */
  async addItemsToList(listId: string, items: BatchItem[]): Promise<ApiResponseType> {
    const payload = {
      [ATTR_ITEMS]: items.map(item => ({
        [ATTR_LIST_ID]: listId,
        [ATTR_ITEM_VALUE]: item.value,
        ...(item.categoryId && { [ATTR_ITEM_CATEGORY]: item.categoryId }),
        ...(item.note && { [ATTR_ITEM_NOTE]: item.note }),
      })),
    }

    const data = await this.post(ACTION_ITEM_ADD_ITEMS, payload)
    return ApiResponseSchema.parse(data)
  }

  /**
   * Remove an item from a list
   */
  async removeItemFromList(listId: string, itemId: string): Promise<ApiResponseType> {
    const data = await this.post(ACTION_ITEM_REMOVE, {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_ID]: itemId,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Toggle an item's crossed off state
   */
  async toggleItemCrossedOff(
    listId: string,
    itemId: string,
    crossOff = false
  ): Promise<ApiResponseType> {
    const data = await this.post(ACTION_ITEM_CROSSED_OFF, {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_ID]: itemId,
      [ATTR_ITEM_CROSSED]: crossOff,
    })
    return ApiResponseSchema.parse(data)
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
    const data = await this.post(ACTION_ITEM_CHANGE_VALUE, {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_ID]: itemId,
      [ATTR_ITEM_NEW_VALUE]: value,
      [ATTR_CATEGORY_ID]: categoryId,
      [ATTR_TEAM_ID]: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Delete all crossed off items from a list
   */
  async deleteAllCrossedOffFromList(listId: string): Promise<ApiResponseType> {
    const data = await this.post(ACTION_LIST_DELETE_ALL_CROSSED_OFF, {
      [ATTR_LIST_ID]: listId,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Remove multiple items from a list in one request
   */
  async removeItemsFromList(listId: string, itemIds: string[]): Promise<ApiResponseType[]> {
    const results = await Promise.all(
      itemIds.map(itemId => this.removeItemFromList(listId, itemId))
    )
    return results
  }

  /**
   * Toggle multiple items' crossed off state
   */
  async toggleItemsCrossedOff(
    listId: string,
    items: BatchToggleItem[]
  ): Promise<ApiResponseType[]> {
    const results = await Promise.all(
      items.map(item => this.toggleItemCrossedOff(listId, item.itemId, item.crossOff))
    )
    return results
  }

  // ============================================
  // Category Operations
  // ============================================

  /**
   * Get all category items
   */
  async getCategoryItems(): Promise<GetCategoryItemsResponseType> {
    const data = await this.post(ACTION_GET_LIST, {
      [ATTR_LIST_ID]: this.authState.categoryId,
    })
    return GetCategoryItemsResponseSchema.parse(data)
  }

  /**
   * Create a new category
   */
  async createCategory(name: string): Promise<ApiResponseType> {
    const data = await this.post(ACTION_ITEM_ADD, {
      [ATTR_LIST_ID]: this.authState.categoryId,
      [ATTR_ITEM_VALUE]: name,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Get the category list
   */
  async getCategoryList(): Promise<ApiResponseType> {
    const data = await this.post(ACTION_GET_CATEGORY_LIST, {
      [ATTR_TEAM_ID]: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }

  // ============================================
  // Master List Operations
  // ============================================

  /**
   * Get the master list
   */
  async getMasterList(): Promise<GetListItemsResponseType> {
    const data = await this.post(ACTION_GET_LIST, {
      [ATTR_LIST_ID]: this.authState.masterListId,
    })
    return GetListItemsResponseSchema.parse(data)
  }

  /**
   * Add an item to the master list
   */
  async addItemToMasterList(value: string, categoryId: string): Promise<ApiResponseType> {
    const data = await this.post(ACTION_ITEM_ADD, {
      [ATTR_LIST_ID]: this.authState.masterListId,
      [ATTR_ITEM_VALUE]: value,
      [ATTR_CATEGORY_ID]: categoryId,
    })
    return ApiResponseSchema.parse(data)
  }

  // ============================================
  // Session Persistence
  // ============================================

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

  // ============================================
  // Search Helpers
  // ============================================

  /**
   * Find a list by name
   */
  async findListByName(
    name: string,
    options: SearchOptions = {}
  ): Promise<ShoppingList | undefined> {
    const lists = await this.getMyLists()
    const allLists = [...lists.shoppingLists, ...(lists.recipes ?? [])]

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return allLists.find(list => {
      const listName = options.caseSensitive ? list.name : list.name.toLowerCase()
      return options.exact ? listName === searchTerm : listName.includes(searchTerm)
    })
  }

  /**
   * Find all lists matching a name pattern
   */
  async findListsByName(name: string, options: SearchOptions = {}): Promise<ShoppingList[]> {
    const lists = await this.getMyLists()
    const allLists = [...lists.shoppingLists, ...(lists.recipes ?? [])]

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return allLists.filter(list => {
      const listName = options.caseSensitive ? list.name : list.name.toLowerCase()
      return options.exact ? listName === searchTerm : listName.includes(searchTerm)
    })
  }

  /**
   * Find an item in a list by name
   */
  async findItemByName(
    listId: string,
    name: string,
    options: SearchOptions = {}
  ): Promise<ListItem | undefined> {
    const list = await this.getListItems(listId)

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return list.list.items.find(item => {
      const itemValue = options.caseSensitive ? item.value : item.value.toLowerCase()
      return options.exact ? itemValue === searchTerm : itemValue.includes(searchTerm)
    })
  }

  /**
   * Find all items in a list matching a name pattern
   */
  async findItemsByName(
    listId: string,
    name: string,
    options: SearchOptions = {}
  ): Promise<ListItem[]> {
    const list = await this.getListItems(listId)

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return list.list.items.filter(item => {
      const itemValue = options.caseSensitive ? item.value : item.value.toLowerCase()
      return options.exact ? itemValue === searchTerm : itemValue.includes(searchTerm)
    })
  }
}
