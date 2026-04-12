# API Reference

Complete API documentation for `ts-our-groceries`.

## Table of Contents

- [Constructor](#constructor)
- [Authentication](#authentication)
- [List Operations](#list-operations)
- [Item Operations](#item-operations)
- [Batch Operations](#batch-operations)
- [Category Operations](#category-operations)
- [Master List Operations](#master-list-operations)
- [Session Management](#session-management)
- [Search Helpers](#search-helpers)
- [Types](#types)

## Constructor

### `new OurGroceries(options?: OurGroceriesOptions)`

Create a new OurGroceries instance.

```typescript
import { OurGroceries } from 'ts-our-groceries'

// Using environment variables
const og = new OurGroceries()

// Passing credentials
const og = new OurGroceries({
  username: 'your-email@example.com',
  password: 'your-password',
})

// With retry configuration
const og = new OurGroceries({
  username: 'your-email@example.com',
  password: 'your-password',
  retry: {
    maxRetries: 5,
    initialDelay: 1000,
    maxDelay: 30000,
    backoffMultiplier: 2,
    retryOnStatuses: [408, 429, 500, 502, 503, 504],
  },
})
```

#### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `username` | `string` | `process.env.OUR_GROCERIES_USERNAME` | Account email |
| `password` | `string` | `process.env.OUR_GROCERIES_PASSWORD` | Account password |
| `retry` | `RetryOptions` | See below | Retry configuration |

#### Retry Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `maxRetries` | `number` | `3` | Maximum retry attempts |
| `initialDelay` | `number` | `1000` | Initial delay in ms |
| `maxDelay` | `number` | `10000` | Maximum delay in ms |
| `backoffMultiplier` | `number` | `2` | Exponential backoff multiplier |
| `retryOnStatuses` | `number[]` | `[408, 429, 500, 502, 503, 504]` | HTTP statuses to retry on |

---

## Authentication

### `login(): Promise<void>`

Explicitly log in to Our Groceries. Required before other operations unless using auto-login.

```typescript
await og.login()
```

**Note:** API methods automatically log in if needed (auto-login). Use `login()` when you want to:
- Verify credentials before other operations
- Avoid delays on first API call
- Handle login errors separately

---

## List Operations

### `getMyLists(): Promise<GetMyListsResponseType>`

Get all shopping lists and recipes.

```typescript
const result = await og.getMyLists()

// Shopping lists
result.shoppingLists.forEach(list => {
  console.log(`${list.name} (${list.listType})`)
})

// Recipes (if any)
result.recipes?.forEach(recipe => {
  console.log(`Recipe: ${recipe.name}`)
})

// Additional metadata
console.log('Category List ID:', result.categoryListId)
console.log('Master List ID:', result.masterListId)
```

**Returns:** Object with `shoppingLists`, `recipes`, `categoryListId`, and `masterListId`.

---

### `getListItems(listId: string): Promise<GetListItemsResponseType>`

Get all items in a specific list.

```typescript
const result = await og.getListItems('list-id')

console.log(`List: ${result.list.name}`)
result.list.items.forEach(item => {
  const status = item.crossedOff ? '✓' : '○'
  console.log(`${status} ${item.value}${item.note ? ` (${item.note})` : ''}`)
})
```

**Parameters:**
- `listId` - The list ID

**Returns:** Object with `list.id`, `list.name`, and `list.items[]`.

---

### `createList(name: string, listType?: 'SHOPPING' | 'RECIPES'): Promise<ApiResponseType>`

Create a new list.

```typescript
// Create a shopping list (default)
await og.createList('Weekly Groceries')

// Create a recipe list
await og.createList('Meal Prep Recipes', 'RECIPES')
```

**Parameters:**
- `name` - List name
- `listType` - `'SHOPPING'` (default) or `'RECIPES'`

---

### `renameList(listId: string, newName: string): Promise<ApiResponseType>`

Rename an existing list.

```typescript
await og.renameList('list-id', 'New List Name')
```

---

### `deleteList(listId: string): Promise<ApiResponseType>`

Delete a list.

```typescript
await og.deleteList('list-id')
```

---

## Item Operations

### `addItemToList(listId: string, value: string, options?: AddItemOptions): Promise<ApiResponseType>`

Add an item to a list.

```typescript
// Simple add
await og.addItemToList('list-id', 'Milk')

// With category
await og.addItemToList('list-id', 'Milk', { categoryId: 'dairy-cat-id' })

// With note
await og.addItemToList('list-id', 'Milk', { note: '2% organic' })

// Auto-categorize (let Our Groceries assign category)
await og.addItemToList('list-id', 'Milk', { autoCategory: true })

// Combined
await og.addItemToList('list-id', 'Milk', {
  categoryId: 'dairy-cat-id',
  note: '2% organic',
})
```

**Parameters:**
- `listId` - The list ID
- `value` - Item name/value
- `options.categoryId` - Category to assign
- `options.autoCategory` - Let Our Groceries auto-assign category
- `options.note` - Optional note for the item

---

### `removeItemFromList(listId: string, itemId: string): Promise<ApiResponseType>`

Remove an item from a list.

```typescript
await og.removeItemFromList('list-id', 'item-id')
```

---

### `toggleItemCrossedOff(listId: string, itemId: string, crossOff?: boolean): Promise<ApiResponseType>`

Toggle an item's crossed-off state.

```typescript
// Cross off an item
await og.toggleItemCrossedOff('list-id', 'item-id', true)

// Uncross an item
await og.toggleItemCrossedOff('list-id', 'item-id', false)
```

---

### `changeItemOnList(listId: string, itemId: string, categoryId: string, value: string): Promise<ApiResponseType>`

Change an item's name and/or category.

```typescript
await og.changeItemOnList('list-id', 'item-id', 'new-cat-id', 'Updated Item Name')
```

---

### `deleteAllCrossedOffFromList(listId: string): Promise<ApiResponseType>`

Delete all crossed-off items from a list.

```typescript
await og.deleteAllCrossedOffFromList('list-id')
```

---

## Batch Operations

### `addItemsToList(listId: string, items: BatchItem[]): Promise<ApiResponseType>`

Add multiple items in one request.

```typescript
await og.addItemsToList('list-id', [
  { value: 'Milk' },
  { value: 'Bread', categoryId: 'bakery-cat-id' },
  { value: 'Eggs', note: 'Free range, dozen' },
  { value: 'Cheese', categoryId: 'dairy-id', note: 'Cheddar' },
])
```

---

### `removeItemsFromList(listId: string, itemIds: string[]): Promise<ApiResponseType[]>`

Remove multiple items from a list.

```typescript
await og.removeItemsFromList('list-id', ['item-1', 'item-2', 'item-3'])
```

---

### `toggleItemsCrossedOff(listId: string, items: BatchToggleItem[]): Promise<ApiResponseType[]>`

Toggle multiple items' crossed-off state.

```typescript
await og.toggleItemsCrossedOff('list-id', [
  { itemId: 'item-1', crossOff: true },
  { itemId: 'item-2', crossOff: true },
  { itemId: 'item-3', crossOff: false },
])
```

---

## Category Operations

### `getCategoryItems(): Promise<GetCategoryItemsResponseType>`

Get all categories.

```typescript
const result = await og.getCategoryItems()

result.list.items.forEach(cat => {
  console.log(`${cat.id}: ${cat.value}`)
})
```

---

### `createCategory(name: string): Promise<ApiResponseType>`

Create a new category.

```typescript
await og.createCategory('Snacks')
```

---

### `getCategoryList(): Promise<ApiResponseType>`

Get the full category list structure.

```typescript
const result = await og.getCategoryList()
```

---

## Master List Operations

The master list contains all items you've ever used, useful for autocomplete and item history.

### `getMasterList(): Promise<GetListItemsResponseType>`

Get the master list.

```typescript
const result = await og.getMasterList()
console.log(`${result.list.items.length} items in master list`)
```

---

### `addItemToMasterList(value: string, categoryId: string): Promise<ApiResponseType>`

Add an item to the master list.

```typescript
await og.addItemToMasterList('New Item', 'category-id')
```

---

## Session Management

### `getSession(): SessionState | null`

Export the current session state for persistence.

```typescript
const session = og.getSession()
if (session) {
  // Save to file
  fs.writeFileSync('session.json', JSON.stringify(session))
  
  // Or save to database, Redis, etc.
}
```

**Returns:** Session object or `null` if not authenticated.

---

### `restoreSession(session: SessionState): boolean`

Restore a previously saved session.

```typescript
const saved = JSON.parse(fs.readFileSync('session.json'))
const restored = og.restoreSession(saved)

if (!restored) {
  await og.login()  // Fallback to fresh login
}
```

**Returns:** `true` if session was valid and restored, `false` otherwise.

---

### `isAuthenticated(): boolean`

Check if currently authenticated.

```typescript
if (!og.isAuthenticated()) {
  await og.login()
}
```

---

## Search Helpers

### `findListByName(name: string, options?: SearchOptions): Promise<ShoppingList | undefined>`

Find a single list by name.

```typescript
// Partial match (case-insensitive by default)
const list = await og.findListByName('shopping')

// Exact match
const list = await og.findListByName('Shopping List', { exact: true })

// Case-sensitive
const list = await og.findListByName('Shopping', { caseSensitive: true })
```

**Returns:** First matching list or `undefined`.

---

### `findListsByName(name: string, options?: SearchOptions): Promise<ShoppingList[]>`

Find all lists matching a name pattern.

```typescript
const lists = await og.findListsByName('list')
// Returns all lists with 'list' in the name
```

---

### `findItemByName(listId: string, name: string, options?: SearchOptions): Promise<ListItem | undefined>`

Find an item in a list by name.

```typescript
const item = await og.findItemByName('list-id', 'milk')
```

---

### `findItemsByName(listId: string, name: string, options?: SearchOptions): Promise<ListItem[]>`

Find all items in a list matching a name pattern.

```typescript
const items = await og.findItemsByName('list-id', 'organic')
```

---

## Types

All types are exported for TypeScript users:

```typescript
import type {
  // Core types
  ListItem,
  ShoppingList,
  CategoryItem,
  ListType,
  
  // Response types
  GetMyListsResponse,
  GetListItemsResponse,
  GetCategoryItemsResponse,
  
  // Option types
  OurGroceriesOptions,
  AddItemOptions,
  BatchItem,
  BatchToggleItem,
  RetryOptions,
  SessionState,
  SearchOptions,
} from 'ts-our-groceries'
```

### ListItem

```typescript
interface ListItem {
  id: string
  value: string
  crossedOff: boolean
  categoryId?: string
  note?: string
}
```

### ShoppingList

```typescript
interface ShoppingList {
  id: string
  name: string
  listType?: 'SHOPPING' | 'RECIPES' | 'CATEGORY'
  items?: ListItem[]
  activeCount?: number
  versionId?: string
}
```

### SessionState

```typescript
interface SessionState {
  sessionKey: string
  teamId: string
  masterListId: string
  categoryId: string
  createdAt: number
}
```
