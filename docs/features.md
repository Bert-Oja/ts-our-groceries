# Features Guide

Detailed guides for key features of `ts-our-groceries`.

## Table of Contents

- [Session Persistence](#session-persistence)
- [Retry Logic](#retry-logic)
- [Batch Operations](#batch-operations)
- [Search Helpers](#search-helpers)
- [Error Handling](#error-handling)

---

## Session Persistence

### Why Use Session Persistence?

Every time you create a new `OurGroceries` instance and call API methods, it performs a login. Session persistence lets you:
- Avoid repeated login requests
- Reduce API load
- Speed up subsequent runs
- Store sessions in databases, files, or caches

### Basic Usage

```typescript
import { OurGroceries, type SessionState } from 'ts-our-groceries'
import fs from 'fs'

const og = new OurGroceries()

// First run - login and save session
await og.login()
const session = og.getSession()
if (session) {
  fs.writeFileSync('session.json', JSON.stringify(session))
}

// Later run - restore session
const saved = JSON.parse(fs.readFileSync('session.json')) as SessionState
const restored = og.restoreSession(saved)
if (!restored) {
  await og.login()  // Fallback if session invalid
}
```

### Session Expiry

Sessions have a `createdAt` timestamp you can use to check age:

```typescript
const SESSION_MAX_AGE = 24 * 60 * 60 * 1000  // 24 hours

function isSessionValid(session: SessionState | null): boolean {
  if (!session) return false
  return Date.now() - session.createdAt < SESSION_MAX_AGE
}

// Usage
const session = og.getSession()
if (!isSessionValid(session)) {
  await og.login()
}
```

### Storing Sessions

**File System:**

```typescript
import fs from 'fs'

// Save
fs.writeFileSync('session.json', JSON.stringify(og.getSession()))

// Load
const session = JSON.parse(fs.readFileSync('session.json'))
og.restoreSession(session)
```

**Database (SQLite example):**

```typescript
import Database from 'better-sqlite3'

const db = new Database('app.db')

// Save
const stmt = db.prepare('INSERT OR REPLACE INTO sessions (id, data) VALUES (?, ?)')
stmt.run('our-groceries', JSON.stringify(og.getSession()))

// Load
const row = db.prepare('SELECT data FROM sessions WHERE id = ?').get('our-groceries')
if (row) {
  og.restoreSession(JSON.parse(row.data))
}
```

**Redis:**

```typescript
import Redis from 'ioredis'

const redis = new Redis()

// Save
await redis.set('og:session', JSON.stringify(og.getSession()), 'EX', 86400)  // 24h TTL

// Load
const data = await redis.get('og:session')
if (data) {
  og.restoreSession(JSON.parse(data))
}
```

---

## Retry Logic

### Why Retry?

Network requests can fail for various reasons:
- Temporary network issues
- Server overload (503)
- Rate limiting (429)
- Timeout errors

The retry mechanism automatically retries failed requests with exponential backoff.

### Default Behavior

By default, the library retries:
- Up to 3 times
- Starting with 1 second delay
- Doubling delay each retry (1s, 2s, 4s)
- Maximum delay of 10 seconds
- On HTTP statuses: 408, 429, 500, 502, 503, 504
- On network errors: ECONNRESET, ETIMEDOUT, ENOTFOUND

### Custom Configuration

```typescript
const og = new OurGroceries({
  username: 'your-email@example.com',
  password: 'your-password',
  retry: {
    maxRetries: 5,          // Try up to 5 times
    initialDelay: 500,      // Start at 500ms
    maxDelay: 60000,        // Max 1 minute between retries
    backoffMultiplier: 3,   // Triple delay each time (500ms, 1.5s, 4.5s, ...)
    retryOnStatuses: [429, 500, 502, 503],  // Only retry these statuses
  },
})
```

### Disabling Retry

To disable retry logic entirely:

```typescript
const og = new OurGroceries({
  retry: {
    maxRetries: 0,
  },
})
```

### Retry Behavior Details

The delay calculation uses exponential backoff:

```
delay = initialDelay * (backoffMultiplier ^ (attempt - 1))
delay = min(delay, maxDelay)
```

Example with defaults (initial: 1000ms, multiplier: 2, max: 10000ms):
- Attempt 1: 1000ms
- Attempt 2: 2000ms
- Attempt 3: 4000ms

---

## Batch Operations

### Why Batch?

When adding, removing, or toggling multiple items, batch operations are more efficient than individual calls.

### Adding Multiple Items

```typescript
// Instead of:
await og.addItemToList('list-id', 'Milk')
await og.addItemToList('list-id', 'Bread')
await og.addItemToList('list-id', 'Eggs')

// Use batch:
await og.addItemsToList('list-id', [
  { value: 'Milk' },
  { value: 'Bread', categoryId: 'bakery-id' },
  { value: 'Eggs', note: 'Free range' },
])
```

### Removing Multiple Items

```typescript
const itemIds = ['item-1', 'item-2', 'item-3']
await og.removeItemsFromList('list-id', itemIds)
```

### Toggling Multiple Items

```typescript
// Cross off multiple items
await og.toggleItemsCrossedOff('list-id', [
  { itemId: 'item-1', crossOff: true },
  { itemId: 'item-2', crossOff: true },
  { itemId: 'item-3', crossOff: true },
])

// Uncross multiple items
await og.toggleItemsCrossedOff('list-id', [
  { itemId: 'item-1', crossOff: false },
  { itemId: 'item-2', crossOff: false },
])
```

### Complete Example: Shopping Trip

```typescript
// Start a shopping trip
const list = await og.findListByName('Weekly Shopping')
if (!list) throw new Error('List not found')

// Add all items at once
await og.addItemsToList(list.id, [
  { value: 'Milk', categoryId: 'dairy-id' },
  { value: 'Bread', categoryId: 'bakery-id' },
  { value: 'Eggs', categoryId: 'dairy-id' },
  { value: 'Apples', categoryId: 'produce-id' },
  { value: 'Chicken', categoryId: 'meat-id' },
])

// While shopping, cross off items as you go
const items = await og.getListItems(list.id)

// Found milk and eggs
const milk = items.list.items.find(i => i.value === 'Milk')
const eggs = items.list.items.find(i => i.value === 'Eggs')

if (milk && eggs) {
  await og.toggleItemsCrossedOff(list.id, [
    { itemId: milk.id, crossOff: true },
    { itemId: eggs.id, crossOff: true },
  ])
}

// After shopping, clean up crossed items
await og.deleteAllCrossedOffFromList(list.id)
```

---

## Search Helpers

### Finding Lists

```typescript
// Find by partial name (case-insensitive)
const list = await og.findListByName('weekly')
// Matches: 'Weekly Shopping', 'Weekly Groceries', etc.

// Find by exact name
const list = await og.findListByName('Weekly Shopping', { exact: true })

// Case-sensitive search
const list = await og.findListByName('Weekly', { caseSensitive: true })

// Find all matching lists
const lists = await og.findListsByName('shopping')
// Returns all lists with 'shopping' in the name
```

### Finding Items

```typescript
const list = await og.findListByName('Groceries')
if (!list) throw new Error('List not found')

// Find a single item
const milk = await og.findItemByName(list.id, 'milk')

// Find all matching items
const organicItems = await og.findItemsByName(list.id, 'organic')

// With options
const exactMatch = await og.findItemByName(list.id, 'Milk', {
  exact: true,
  caseSensitive: true,
})
```

### Complete Example: Smart Shopping Assistant

```typescript
async function checkIfItemExists(listName: string, itemName: string): Promise<boolean> {
  const list = await og.findListByName(listName)
  if (!list) return false
  
  const item = await og.findItemByName(list.id, itemName)
  return item !== undefined
}

async function addItemIfNotExists(listName: string, itemName: string): Promise<void> {
  const list = await og.findListByName(listName)
  if (!list) {
    // Create the list if it doesn't exist
    await og.createList(listName)
    list = await og.findListByName(listName)
  }
  
  const existing = await og.findItemByName(list!.id, itemName)
  if (!existing) {
    await og.addItemToList(list!.id, itemName, { autoCategory: true })
    console.log(`Added "${itemName}" to "${listName}"`)
  } else {
    console.log(`"${itemName}" already in "${listName}"`)
  }
}

// Usage
await addItemIfNotExists('Weekly Shopping', 'Milk')
await addItemIfNotExists('Weekly Shopping', 'Bread')
```

---

## Error Handling

See [Error Handling](./error-handling.md) for detailed error handling guides.
