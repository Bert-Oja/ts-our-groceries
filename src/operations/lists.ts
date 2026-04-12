/**
 * List operations
 */
import type { AuthState } from '../types.js'
import { HttpClient } from '../http/index.js'
import {
  ACTION_GET_LIST,
  ACTION_GET_LISTS,
  ACTION_LIST_CREATE,
  ACTION_LIST_REMOVE,
  ACTION_LIST_RENAME,
  ATTR_LIST_ID,
  ATTR_LIST_NAME,
  ATTR_LIST_TYPE,
  LIST_TYPE_SHOPPING,
} from '../constants.js'
import {
  GetMyListsResponseSchema,
  GetListItemsResponseSchema,
  ApiResponseSchema,
  type GetMyListsResponseType,
  type GetListItemsResponseType,
  type ApiResponseType,
} from '../schemas.js'

/**
 * List operations handler
 */
export class ListOperations {
  constructor(
    private readonly httpClient: HttpClient,
    private readonly authState: AuthState
  ) {}

  /**
   * Get all shopping lists
   */
  async getMyLists(): Promise<GetMyListsResponseType> {
    const data = await this.httpClient.post<Record<string, unknown>>(
      ACTION_GET_LISTS,
      this.authState.teamId
    )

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
    const data = await this.httpClient.post(ACTION_GET_LIST, this.authState.teamId, {
      [ATTR_LIST_ID]: listId,
    })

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
    const data = await this.httpClient.post(ACTION_LIST_CREATE, this.authState.teamId, {
      [ATTR_LIST_NAME]: name,
      [ATTR_LIST_TYPE]: listType,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Delete a list
   */
  async deleteList(listId: string): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_LIST_REMOVE, this.authState.teamId, {
      [ATTR_LIST_ID]: listId,
      teamId: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Rename a list
   */
  async renameList(listId: string, newName: string): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_LIST_RENAME, this.authState.teamId, {
      [ATTR_LIST_ID]: listId,
      [ATTR_LIST_NAME]: newName,
      teamId: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }
}
