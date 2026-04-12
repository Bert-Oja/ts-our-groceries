/**
 * TypeScript interfaces for Our Groceries API
 */

/**
 * List type enumeration
 */
export type ListType = 'SHOPPING' | 'RECIPES' | 'CATEGORY'

/**
 * A single item in a shopping list
 */
export interface ListItem {
  id: string
  value: string
  crossedOff: boolean
  categoryId?: string
  note?: string
}

/**
 * A shopping list or recipe list
 */
export interface ShoppingList {
  id: string
  name: string
  listType?: ListType
  items?: ListItem[]
  activeCount?: number
  versionId?: string
}

/**
 * Category item
 */
export interface CategoryItem {
  id: string
  value: string
}

/**
 * Response from getMyLists
 */
export interface GetMyListsResponse {
  shoppingLists: ShoppingList[]
  recipes?: ShoppingList[]
  categoryListId?: string
  masterListId?: string
}

/**
 * Response from getListItems
 */
export interface GetListItemsResponse {
  list: {
    id: string
    name: string
    items: ListItem[]
  }
}

/**
 * Response from getCategoryItems
 */
export interface GetCategoryItemsResponse {
  list: {
    id: string
    name: string
    items: CategoryItem[]
  }
}

/**
 * Options for adding an item to a list
 */
export interface AddItemOptions {
  /** Item name/value */
  value: string
  /** Category ID to assign (ignored if autoCategory is true) */
  categoryId?: string
  /** Use Our Groceries' automatic category detection */
  autoCategory?: boolean
  /** Optional note for the item */
  note?: string
}

/**
 * Item for batch add operation
 */
export interface BatchItem {
  value: string
  categoryId?: string
  note?: string
}

/**
 * Constructor options for OurGroceries class
 */
export interface OurGroceriesOptions {
  /** Username (email) - defaults to OUR_GROCERIES_USERNAME env var */
  username?: string
  /** Password - defaults to OUR_GROCERIES_PASSWORD env var */
  password?: string
}

/**
 * Internal state for the OurGroceries instance
 */
export interface AuthState {
  sessionKey: string | null
  teamId: string | null
  masterListId: string | null
  categoryId: string | null
}
