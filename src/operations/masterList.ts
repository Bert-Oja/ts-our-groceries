/**
 * Master list operations
 */
import type { AuthState } from '../types.js'
import { HttpClient } from '../http/index.js'
import {
  ACTION_GET_LIST,
  ACTION_ITEM_ADD,
  ATTR_ITEM_VALUE,
  ATTR_CATEGORY_ID,
} from '../constants.js'
import {
  GetListItemsResponseSchema,
  ApiResponseSchema,
  type GetListItemsResponseType,
  type ApiResponseType,
} from '../schemas.js'

/**
 * Master list operations handler
 */
export class MasterListOperations {
  constructor(
    private readonly httpClient: HttpClient,
    private readonly authState: AuthState
  ) {}

  /**
   * Get the master list
   */
  async getMasterList(): Promise<GetListItemsResponseType> {
    const data = await this.httpClient.post(ACTION_GET_LIST, this.authState.teamId, {
      listId: this.authState.masterListId,
    })
    return GetListItemsResponseSchema.parse(data)
  }

  /**
   * Add an item to the master list
   */
  async addItemToMasterList(value: string, categoryId: string): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_ITEM_ADD, this.authState.teamId, {
      listId: this.authState.masterListId,
      [ATTR_ITEM_VALUE]: value,
      [ATTR_CATEGORY_ID]: categoryId,
    })
    return ApiResponseSchema.parse(data)
  }
}
