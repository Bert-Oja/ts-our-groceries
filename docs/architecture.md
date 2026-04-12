# Architecture

This document describes the internal architecture of `ts-our-groceries`.

## Overview

The library follows a layered architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────┐
│                  OurGroceries (Facade)              │
│    Thin orchestrator that exposes the public API   │
└─────────────────────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Helpers    │ │  Operations  │ │    Auth      │
│   (Search)   │ │ (Domain Ops) │ │ (Session)    │
└──────────────┘ └──────────────┘ └──────────────┘
                          │
                          ▼
                ┌──────────────────┐
                │   HttpClient     │
                │  (HTTP + Retry)  │
                └──────────────────┘
```

## Layers

### 1. HTTP Layer (`src/http/`)

The foundation layer handles all network communication.

**HttpClient**
- Manages the axios instance
- Adds authentication headers automatically
- Implements retry logic with exponential backoff
- Triggers authentication callback when session is missing

**Retry Utilities**
- `withRetry()` - Higher-order function for retry logic
- `shouldRetry()` - Determines if error is retryable
- `calculateDelay()` - Exponential backoff calculation

```typescript
// HttpClient auto-authenticates when needed
httpClient.setAuthRequiredHandler(async () => {
  await authenticator.login(username, password)
})

// All API calls go through post() with automatic retry
const data = await httpClient.post('getOverview', teamId)
```

### 2. Auth Layer (`src/auth/`)

Manages authentication state and session lifecycle.

**Authenticator**
- Performs login flow (POST to sign-in, GET your-lists)
- Extracts session data from HTML (teamId, masterListId, categoryId)
- Sets session key on HttpClient

**SessionManager**
- Exports session for persistence (`getSession()`)
- Restores session from saved state (`restoreSession()`)
- Checks authentication status (`isAuthenticated()`)

```typescript
// Session state structure
interface SessionState {
  sessionKey: string
  teamId: string
  masterListId: string
  categoryId: string
  createdAt: number
}
```

### 3. Operations Layer (`src/operations/`)

Domain-specific API operations, organized by feature.

**ListOperations**
- `getMyLists()` - Get all lists
- `getListItems()` - Get items in a list
- `createList()` - Create new list
- `deleteList()` - Delete a list
- `renameList()` - Rename a list

**ItemOperations**
- `addItemToList()` - Add single item
- `addItemsToList()` - Batch add
- `removeItemFromList()` - Remove single item
- `removeItemsFromList()` - Batch remove
- `toggleItemCrossedOff()` - Toggle single item
- `toggleItemsCrossedOff()` - Batch toggle
- `changeItemOnList()` - Update item
- `deleteAllCrossedOffFromList()` - Clear crossed items

**CategoryOperations**
- `getCategoryItems()` - Get all categories
- `createCategory()` - Create category
- `getCategoryList()` - Get category list

**MasterListOperations**
- `getMasterList()` - Get master list
- `addItemToMasterList()` - Add to master list

Each operation class:
1. Receives `HttpClient` and `AuthState` via constructor
2. Uses constants for API commands and attributes
3. Validates responses with Zod schemas
4. Returns typed responses

### 4. Helpers Layer (`src/helpers/`)

Cross-cutting utilities that work across operations.

**SearchHelpers**
- `findListByName()` - Find single list by name
- `findListsByName()` - Find multiple lists
- `findItemByName()` - Find single item
- `findItemsByName()` - Find multiple items

Supports case-insensitive and exact matching.

### 5. Main Class (`src/OurGroceries.ts`)

A thin facade that:
1. Initializes all modules with shared dependencies
2. Wires up auto-authentication handler
3. Exposes public API methods that delegate to operations

```typescript
export class OurGroceries {
  // Modules (initialized in constructor)
  private readonly httpClient: HttpClient
  private readonly authenticator: Authenticator
  private readonly sessionManager: SessionManager
  private readonly listOps: ListOperations
  private readonly itemOps: ItemOperations
  // ... etc

  // Public API (delegates to operations)
  async getMyLists() {
    return this.listOps.getMyLists()
  }
}
```

## Data Flow

### Login Flow

```
1. User calls og.login()
2. Authenticator.login() is called
3. POST to /sign-in → get session cookie
4. GET to /your-lists/ → extract teamId, masterListId, categoryId
5. Session data stored in AuthState
6. HttpClient receives session key
```

### API Call Flow

```
1. User calls og.getMyLists()
2. Delegates to listOps.getMyLists()
3. listOps calls httpClient.post('getOverview', teamId)
4. HttpClient checks if authenticated
   - If not: triggers auth callback → login flow
5. HttpClient makes POST request
6. On failure: retry with backoff (if retryable error)
7. Response returned to listOps
8. listOps validates with Zod schema
9. Typed response returned to user
```

## Constants

All API-related constants are centralized in `src/constants.ts`:

- **URLs**: `BASE_URL`, `SIGN_IN`, `YOUR_LISTS`
- **Actions**: `ACTION_GET_LIST`, `ACTION_ITEM_ADD`, etc.
- **Attributes**: `ATTR_LIST_ID`, `ATTR_ITEM_VALUE`, etc.
- **Regex**: `REGEX_TEAM_ID`, `REGEX_MASTER_LIST_ID`, etc.

This makes the code DRY and easier to maintain.

## Schemas

Zod schemas in `src/schemas.ts` provide:

1. **Runtime validation** - Catch API changes early
2. **Type inference** - Generate TypeScript types from schemas
3. **Default values** - Handle missing optional fields

```typescript
const GetListItemsResponseSchema = z.object({
  list: z.object({
    id: z.string(),
    name: z.string(),
    items: z.array(ListItemSchema),
  }),
})

// Type is inferred from schema
type GetListItemsResponseType = z.infer<typeof GetListItemsResponseSchema>
```

## Error Handling

Custom errors in `src/errors.ts`:

- `InvalidLoginException` - Authentication failures
- `ApiException` - API errors with status code
- `ValidationException` - Schema validation failures

## Testing

Tests mirror the module structure:

```
tests/
├── testUtils.ts        # Shared utilities
├── fixtures/           # Mock data
└── suites/
    ├── authentication.test.ts  # Auth + session tests
    ├── lists.test.ts           # List operation tests
    ├── items.test.ts           # Item operation tests
    ├── categories.test.ts      # Category tests
    ├── master-list.test.ts     # Master list tests
    ├── search.test.ts          # Search helper tests
    └── retry.test.ts           # Retry logic tests
```

Each test suite focuses on one module, using shared utilities for setup.
