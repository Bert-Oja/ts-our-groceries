/**
 * ts-our-groceries
 * Unofficial TypeScript/Node.js wrapper for the Our Groceries shopping list API
 */

// Main class
export { OurGroceries } from './OurGroceries.js'

// Types
export type {
  ListItem,
  ShoppingList,
  CategoryItem,
  GetMyListsResponse,
  GetListItemsResponse,
  GetCategoryItemsResponse,
  AddItemOptions,
  BatchItem,
  OurGroceriesOptions,
  ListType,
  RetryOptions,
  SessionState,
  BatchToggleItem,
  SearchOptions,
} from './types.js'

// Schema types (runtime validated)
export type {
  ListItemType,
  ShoppingListType,
  CategoryItemType,
  GetMyListsResponseType,
  GetListItemsResponseType,
  GetCategoryItemsResponseType,
  ApiResponseType,
} from './schemas.js'

// Errors
export { InvalidLoginException, ApiException, ValidationException } from './errors.js'

// Constants (for advanced usage)
export { BASE_URL, LIST_TYPE_SHOPPING, LIST_TYPE_RECIPES } from './constants.js'
