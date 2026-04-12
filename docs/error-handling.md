# Error Handling

Guide to handling errors in `ts-our-groceries`.

## Table of Contents

- [Error Types](#error-types)
- [Basic Error Handling](#basic-error-handling)
- [Common Scenarios](#common-scenarios)
- [Best Practices](#best-practices)

---

## Error Types

The library exports three error types:

### `InvalidLoginException`

Thrown when authentication fails.

```typescript
import { InvalidLoginException } from 'ts-our-groceries'

try {
  const og = new OurGroceries()
  await og.login()
} catch (error) {
  if (error instanceof InvalidLoginException) {
    console.error('Login failed:', error.message)
    // Common causes:
    // - Wrong username/password
    // - Account locked
    // - Session cookie not returned
  }
}
```

### `ApiException`

Thrown when the API returns an error.

```typescript
import { ApiException } from 'ts-our-groceries'

try {
  await og.getListItems('invalid-list-id')
} catch (error) {
  if (error instanceof ApiException) {
    console.error('API error:', error.message)
    console.error('Status code:', error.statusCode)
  }
}
```

### `ValidationException`

Thrown when API response doesn't match expected schema.

```typescript
import { ValidationException } from 'ts-our-groceries'

try {
  await og.getMyLists()
} catch (error) {
  if (error instanceof ValidationException) {
    console.error('Validation failed:', error.message)
    // This usually means the API has changed
    // Report this as a bug!
  }
}
```

---

## Basic Error Handling

### Try-Catch Pattern

```typescript
import { 
  OurGroceries, 
  InvalidLoginException, 
  ApiException,
  ValidationException 
} from 'ts-our-groceries'

async function getShoppingLists() {
  try {
    const og = new OurGroceries()
    const lists = await og.getMyLists()
    return lists.shoppingLists
  } catch (error) {
    if (error instanceof InvalidLoginException) {
      console.error('Invalid credentials. Check YOUR_GROCERIES_USERNAME and YOUR_GROCERIES_PASSWORD')
      return []
    }
    if (error instanceof ApiException) {
      console.error(`API error (${error.statusCode}): ${error.message}`)
      return []
    }
    if (error instanceof ValidationException) {
      console.error('API response validation failed. The API may have changed.')
      return []
    }
    throw error  // Re-throw unknown errors
  }
}
```

### With Session Persistence

```typescript
import { OurGroceries, InvalidLoginException, type SessionState } from 'ts-our-groceries'

async function getClient(savedSession?: SessionState): Promise<OurGroceries> {
  const og = new OurGroceries()
  
  if (savedSession) {
    const restored = og.restoreSession(savedSession)
    if (restored) {
      return og
    }
    console.log('Session expired, re-authenticating...')
  }
  
  try {
    await og.login()
    return og
  } catch (error) {
    if (error instanceof InvalidLoginException) {
      throw new Error('Authentication failed. Please check your credentials.')
    }
    throw error
  }
}
```

---

## Common Scenarios

### Invalid Credentials

```typescript
try {
  const og = new OurGroceries({
    username: 'wrong@email.com',
    password: 'wrong-password',
  })
  await og.login()
} catch (error) {
  if (error instanceof InvalidLoginException) {
    // Handle invalid credentials
    console.error('Please check your email and password')
    
    // Prompt user to re-enter credentials
    // const credentials = await promptForCredentials()
    // const og = new OurGroceries(credentials)
  }
}
```

### Network Errors

Network errors are automatically retried, but you can catch them if all retries fail:

```typescript
import { AxiosError } from 'axios'

try {
  await og.getMyLists()
} catch (error) {
  if (error instanceof AxiosError) {
    if (error.code === 'ENOTFOUND') {
      console.error('Cannot connect to Our Groceries. Check your internet connection.')
    } else if (error.code === 'ETIMEDOUT') {
      console.error('Connection timed out. Please try again.')
    } else if (error.code === 'ECONNRESET') {
      console.error('Connection was reset. Please try again.')
    }
  }
}
```

### Rate Limiting

The library retries on 429 (rate limit) by default. If you still hit limits:

```typescript
import { AxiosError } from 'axios'

async function safeGetLists(og: OurGroceries) {
  try {
    return await og.getMyLists()
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 429) {
      // All retries exhausted, still rate limited
      const retryAfter = error.response.headers['retry-after']
      console.log(`Rate limited. Retry after ${retryAfter} seconds`)
      
      // Wait and try once more
      await new Promise(r => setTimeout(r, (parseInt(retryAfter) || 60) * 1000))
      return og.getMyLists()
    }
    throw error
  }
}
```

### List/Item Not Found

```typescript
async function getOrCreateList(name: string): Promise<string> {
  const og = new OurGroceries()
  
  // Try to find existing list
  const existing = await og.findListByName(name)
  if (existing) {
    return existing.id
  }
  
  // Create new list
  try {
    await og.createList(name)
    const created = await og.findListByName(name)
    return created!.id
  } catch (error) {
    if (error instanceof ApiException) {
      throw new Error(`Failed to create list "${name}": ${error.message}`)
    }
    throw error
  }
}
```

---

## Best Practices

### 1. Always Handle InvalidLoginException

```typescript
// Good
try {
  const og = new OurGroceries()
  await og.login()
} catch (error) {
  if (error instanceof InvalidLoginException) {
    // Handle gracefully
    process.exit(1)
  }
  throw error
}

// Bad - will crash on bad credentials
const og = new OurGroceries()
await og.login()
```

### 2. Use Session Persistence

```typescript
// Good - reuse session
let og: OurGroceries
const savedSession = loadSession()

if (savedSession && og.restoreSession(savedSession)) {
  // Session restored
} else {
  await og.login()
  saveSession(og.getSession())
}

// Bad - login every time
const og = new OurGroceries()
await og.login()
```

### 3. Provide Meaningful Error Messages

```typescript
// Good
try {
  await og.addItemToList(listId, itemName)
} catch (error) {
  throw new Error(`Failed to add "${itemName}" to list: ${error instanceof Error ? error.message : 'Unknown error'}`)
}

// Bad - loses context
await og.addItemToList(listId, itemName)
```

### 4. Validate Before Operations

```typescript
// Good - check if authenticated
if (!og.isAuthenticated()) {
  await og.login()
}
await og.getMyLists()

// Good - verify list exists
const list = await og.findListByName('Shopping')
if (!list) {
  throw new Error('Shopping list not found')
}
await og.addItemToList(list.id, 'Milk')
```

### 5. Graceful Degradation

```typescript
async function getGroceryLists(): Promise<ShoppingList[]> {
  try {
    const og = new OurGroceries()
    const result = await og.getMyLists()
    return result.shoppingLists
  } catch (error) {
    console.error('Failed to fetch lists:', error)
    return []  // Return empty array instead of throwing
  }
}
```

### 6. Log Errors for Debugging

```typescript
import { OurGroceries, InvalidLoginException, ApiException } from 'ts-our-groceries'

async function operation() {
  try {
    const og = new OurGroceries()
    return await og.getMyLists()
  } catch (error) {
    if (error instanceof InvalidLoginException) {
      console.error('[Auth Error]', error.message)
    } else if (error instanceof ApiException) {
      console.error('[API Error]', error.statusCode, error.message)
    } else {
      console.error('[Unknown Error]', error)
    }
    throw error
  }
}
```
