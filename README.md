# ts-our-groceries

Unofficial TypeScript/Node.js wrapper for the [Our Groceries](https://www.ourgroceries.com) shopping list API.

[![npm version](https://badge.fury.io/js/ts-our-groceries.svg)](https://badge.fury.io/js/ts-our-groceries)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

## Installation

```bash
npm install ts-our-groceries
# or
pnpm add ts-our-groceries
# or
yarn add ts-our-groceries
```

## Quick Start

```typescript
import { OurGroceries } from 'ts-our-groceries'

// Create instance (credentials from environment variables)
const og = new OurGroceries()

// Or pass credentials directly
const og = new OurGroceries({
  username: 'your-email@example.com',
  password: 'your-password',
})

// Login
await og.login()

// Get all lists
const lists = await og.getMyLists()
console.log(lists.shoppingLists)

// Get items from a specific list
const items = await og.getListItems('list-id')
console.log(items.list.items)
```

## Environment Variables

Set credentials via environment variables (recommended for production):

```bash
export OUR_GROCERIES_USERNAME=your-email@example.com
export OUR_GROCERIES_PASSWORD=your-password
```

Or use a `.env` file:

```
OUR_GROCERIES_USERNAME=your-email@example.com
OUR_GROCERIES_PASSWORD=your-password
```

## API Reference

### Authentication

#### `login(): Promise<void>`

Explicitly log in to Our Groceries. Not required if using auto-login (calls API methods directly).

```typescript
await og.login()
```

### List Operations

#### `getMyLists(): Promise<GetMyListsResponse>`

Get all shopping lists.

```typescript
const result = await og.getMyLists()
// result.shoppingLists: ShoppingList[]
```

#### `createList(name: string, listType?: 'SHOPPING' | 'RECIPES'): Promise<ApiResponse>`

Create a new list.

```typescript
// Create a shopping list (default)
await og.createList('Weekly Groceries')

// Create a recipe list
await og.createList('Meal Prep Recipes', 'RECIPES')
```

#### `deleteList(listId: string): Promise<ApiResponse>`

Delete a list.

```typescript
await og.deleteList('list-id-to-delete')
```

### Item Operations

#### `getListItems(listId: string): Promise<GetListItemsResponse>`

Get all items in a list.

```typescript
const result = await og.getListItems('list-id')
result.list.items.forEach(item => {
  console.log(`${item.value} - ${item.crossedOff ? '✓' : '○'}`)
})
```

#### `addItemToList(listId: string, value: string, options?): Promise<ApiResponse>`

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
```

#### `addItemsToList(listId: string, items: BatchItem[]): Promise<ApiResponse>`

Add multiple items in one request.

```typescript
await og.addItemsToList('list-id', [
  { value: 'Milk' },
  { value: 'Bread', categoryId: 'bakery-cat-id' },
  { value: 'Eggs', note: 'Free range, dozen' },
])
```

#### `removeItemFromList(listId: string, itemId: string): Promise<ApiResponse>`

Remove an item from a list.

```typescript
await og.removeItemFromList('list-id', 'item-id')
```

#### `toggleItemCrossedOff(listId: string, itemId: string, crossOff?: boolean): Promise<ApiResponse>`

Toggle an item's crossed-off state.

```typescript
// Cross off an item
await og.toggleItemCrossedOff('list-id', 'item-id', true)

// Uncross an item
await og.toggleItemCrossedOff('list-id', 'item-id', false)
```

#### `changeItemOnList(listId: string, itemId: string, categoryId: string, value: string): Promise<ApiResponse>`

Change an item's name and/or category.

```typescript
await og.changeItemOnList('list-id', 'item-id', 'new-cat-id', 'Updated Item Name')
```

#### `deleteAllCrossedOffFromList(listId: string): Promise<ApiResponse>`

Delete all crossed-off items from a list.

```typescript
await og.deleteAllCrossedOffFromList('list-id')
```

### Category Operations

#### `getCategoryItems(): Promise<GetCategoryItemsResponse>`

Get all category items.

```typescript
const result = await og.getCategoryItems()
result.list.items.forEach(cat => {
  console.log(`${cat.id}: ${cat.value}`)
})
```

#### `createCategory(name: string): Promise<ApiResponse>`

Create a new category.

```typescript
await og.createCategory('New Category Name')
```

#### `getCategoryList(): Promise<ApiResponse>`

Get the category list.

```typescript
const result = await og.getCategoryList()
```

### Master List Operations

#### `getMasterList(): Promise<GetListItemsResponse>`

Get the master list (all items ever used).

```typescript
const result = await og.getMasterList()
```

#### `addItemToMasterList(value: string, categoryId: string): Promise<ApiResponse>`

Add an item to the master list.

```typescript
await og.addItemToMasterList('New Item', 'category-id')
```

## Error Handling

```typescript
import { OurGroceries, InvalidLoginException, ApiException } from 'ts-our-groceries'

try {
  const og = new OurGroceries()
  await og.getMyLists()
} catch (error) {
  if (error instanceof InvalidLoginException) {
    console.error('Invalid credentials:', error.message)
  } else if (error instanceof ApiException) {
    console.error('API error:', error.message, error.statusCode)
  } else {
    throw error
  }
}
```

## Types

All types are exported for TypeScript users:

```typescript
import type {
  ListItem,
  ShoppingList,
  CategoryItem,
  GetMyListsResponse,
  GetListItemsResponse,
  GetCategoryItemsResponse,
  OurGroceriesOptions,
  BatchItem,
  ListType,
} from 'ts-our-groceries'
```

## Development

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Build
pnpm build

# Lint
pnpm lint

# Format
pnpm format
```

## License

MIT

## Disclaimer

This is an unofficial wrapper. The Our Groceries API is not publicly documented and may change without notice. Use at your own risk.

## Credits

Ported from [py-our-groceries](https://github.com/ljmerza/py-our-groceries) by ljmerza.
