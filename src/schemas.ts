import { z } from 'zod'

/**
 * Zod schemas for runtime validation of API responses
 */

/**
 * Schema for a single list item
 */
export const ListItemSchema = z.object({
  id: z.string(),
  value: z.string(),
  crossedOff: z.boolean().default(false),
  categoryId: z.string().optional(),
  note: z.string().optional(),
})

/**
 * Schema for a category item (simpler structure)
 */
export const CategoryItemSchema = z.object({
  id: z.string(),
  value: z.string(),
})

/**
 * Schema for a shopping list
 */
export const ShoppingListSchema = z.object({
  id: z.string(),
  name: z.string(),
  listType: z.enum(['SHOPPING', 'RECIPES', 'CATEGORY']).optional(),
  items: z.array(ListItemSchema).optional(),
  activeCount: z.number().optional(),
  versionId: z.string().optional(),
})

/**
 * Schema for getMyLists response
 */
export const GetMyListsResponseSchema = z.object({
  shoppingLists: z.array(ShoppingListSchema),
  recipes: z.array(ShoppingListSchema).optional(),
  categoryListId: z.string().optional(),
  masterListId: z.string().optional(),
})

/**
 * Schema for getListItems response
 */
export const GetListItemsResponseSchema = z.object({
  list: z.object({
    id: z.string(),
    name: z.string(),
    items: z.array(ListItemSchema),
  }),
})

/**
 * Schema for getCategoryItems response
 */
export const GetCategoryItemsResponseSchema = z.object({
  list: z.object({
    id: z.string(),
    name: z.string(),
    items: z.array(CategoryItemSchema),
  }),
})

/**
 * Schema for createList response
 */
export const CreateListResponseSchema = z.object({
  listId: z.string(),
})

/**
 * Generic API response schema (for operations that return minimal data)
 */
export const ApiResponseSchema = z.object({
  lists: z.array(ShoppingListSchema).optional(),
  list: z
    .object({
      id: z.string(),
      name: z.string(),
      items: z.array(ListItemSchema).optional(),
    })
    .optional(),
  listId: z.string().optional(),
  shoppingLists: z.array(ShoppingListSchema).optional(),
})

/**
 * Schema for static metalist item (parsed from HTML)
 */
export const StaticMetaListItemSchema = z.object({
  id: z.string(),
  listType: z.enum(['SHOPPING', 'RECIPES', 'CATEGORY']),
})

/**
 * Type exports from schemas
 */
export type ListItemType = z.infer<typeof ListItemSchema>
export type CategoryItemType = z.infer<typeof CategoryItemSchema>
export type ShoppingListType = z.infer<typeof ShoppingListSchema>
export type GetMyListsResponseType = z.infer<typeof GetMyListsResponseSchema>
export type GetListItemsResponseType = z.infer<typeof GetListItemsResponseSchema>
export type GetCategoryItemsResponseType = z.infer<typeof GetCategoryItemsResponseSchema>
export type CreateListResponseType = z.infer<typeof CreateListResponseSchema>
export type ApiResponseType = z.infer<typeof ApiResponseSchema>
export type StaticMetaListItemType = z.infer<typeof StaticMetaListItemSchema>
