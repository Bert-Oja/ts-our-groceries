/**
 * Item operations
 */
import type { AuthState, BatchItem, BatchToggleItem } from '../types.js'
import { HttpClient } from '../http/index.js'
import {
  ACTION_ITEM_CROSSED_OFF,
  ACTION_ITEM_ADD,
  ACTION_ITEM_ADD_ITEMS,
  ACTION_ITEM_REMOVE,
  ACTION_ITEM_CHANGE_VALUE,
  ACTION_LIST_DELETE_ALL_CROSSED_OFF,
  ATTR_LIST_ID,
  ATTR_ITEM_ID,
  ATTR_ITEM_CROSSED,
  ATTR_ITEM_VALUE,
  ATTR_ITEM_CATEGORY,
  ATTR_ITEM_NOTE,
  ATTR_ITEMS,
  ATTR_CATEGORY_ID,
  ATTR_ITEM_NEW_VALUE,
} from '../constants.js'
import { ApiResponseSchema, type ApiResponseType } from '../schemas.js'

/**
 * Item operations handler
 */
export class ItemOperations {
  constructor(
    private readonly httpClient: HttpClient,
    private readonly authState: AuthState
  ) {}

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

    const data = await this.httpClient.post(ACTION_ITEM_ADD, this.authState.teamId, payload)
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

    const data = await this.httpClient.post(ACTION_ITEM_ADD_ITEMS, this.authState.teamId, payload)
    return ApiResponseSchema.parse(data)
  }

  /**
   * Remove an item from a list
   */
  async removeItemFromList(listId: string, itemId: string): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_ITEM_REMOVE, this.authState.teamId, {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_ID]: itemId,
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
   * Toggle an item's crossed off state
   */
  async toggleItemCrossedOff(
    listId: string,
    itemId: string,
    crossOff = false
  ): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_ITEM_CROSSED_OFF, this.authState.teamId, {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_ID]: itemId,
      [ATTR_ITEM_CROSSED]: crossOff,
    })
    return ApiResponseSchema.parse(data)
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

  /**
   * Change an item on a list
   */
  async changeItemOnList(
    listId: string,
    itemId: string,
    categoryId: string,
    value: string
  ): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_ITEM_CHANGE_VALUE, this.authState.teamId, {
      [ATTR_LIST_ID]: listId,
      [ATTR_ITEM_ID]: itemId,
      [ATTR_ITEM_NEW_VALUE]: value,
      [ATTR_CATEGORY_ID]: categoryId,
      teamId: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Delete all crossed off items from a list
   */
  async deleteAllCrossedOffFromList(listId: string): Promise<ApiResponseType> {
    const data = await this.httpClient.post(
      ACTION_LIST_DELETE_ALL_CROSSED_OFF,
      this.authState.teamId,
      {
        [ATTR_LIST_ID]: listId,
      }
    )
    return ApiResponseSchema.parse(data)
  }
}
