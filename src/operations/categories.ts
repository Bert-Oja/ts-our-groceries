/**
 * Category operations
 */
import type { AuthState } from '../types.js'
import { HttpClient } from '../http/index.js'
import {
  ACTION_GET_LIST,
  ACTION_ITEM_ADD,
  ACTION_GET_CATEGORY_LIST,
  ATTR_ITEM_VALUE,
} from '../constants.js'
import {
  GetCategoryItemsResponseSchema,
  ApiResponseSchema,
  type GetCategoryItemsResponseType,
  type ApiResponseType,
} from '../schemas.js'

/**
 * Category operations handler
 */
export class CategoryOperations {
  constructor(
    private readonly httpClient: HttpClient,
    private readonly authState: AuthState
  ) {}

  /**
   * Get all category items
   */
  async getCategoryItems(): Promise<GetCategoryItemsResponseType> {
    const data = await this.httpClient.post(ACTION_GET_LIST, this.authState.teamId, {
      listId: this.authState.categoryId,
    })
    return GetCategoryItemsResponseSchema.parse(data)
  }

  /**
   * Create a new category
   */
  async createCategory(name: string): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_ITEM_ADD, this.authState.teamId, {
      listId: this.authState.categoryId,
      [ATTR_ITEM_VALUE]: name,
    })
    return ApiResponseSchema.parse(data)
  }

  /**
   * Get the category list
   */
  async getCategoryList(): Promise<ApiResponseType> {
    const data = await this.httpClient.post(ACTION_GET_CATEGORY_LIST, this.authState.teamId, {
      teamId: this.authState.teamId,
    })
    return ApiResponseSchema.parse(data)
  }
}
