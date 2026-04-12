# Contributing

Thank you for your interest in contributing to `ts-our-groceries`!

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Testing](#testing)
- [Code Style](#code-style)
- [Pull Request Process](#pull-request-process)
- [Reporting Issues](#reporting-issues)

---

## Code of Conduct

Be respectful, inclusive, and constructive. Treat everyone with dignity.

---

## Development Setup

### Prerequisites

- Node.js 20+
- pnpm 10+

### Installation

```bash
# Clone the repository
git clone https://github.com/Bert-Oja/ts-our-groceries.git
cd ts-our-groceries

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env
# Edit .env with your Our Groceries credentials
```

### Verify Setup

```bash
# Run tests
pnpm test

# Run the example
pnpm example

# Build
pnpm build
```

---

## Project Structure

```
ts-our-groceries/
├── src/
│   ├── index.ts           # Public exports
│   ├── OurGroceries.ts    # Main class
│   ├── types.ts           # TypeScript interfaces
│   ├── schemas.ts         # Zod validation schemas
│   ├── constants.ts       # API URLs, actions, attributes
│   └── errors.ts          # Custom error classes
├── tests/
│   ├── OurGroceries.test.ts
│   └── fixtures/          # Mock API responses
├── docs/
│   ├── api-reference.md
│   ├── features.md
│   └── error-handling.md
├── example.ts             # Usage example
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
```

Branch naming:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation changes
- `refactor/` - Code refactoring

### 2. Make Changes

Follow the [Code Style](#code-style) guidelines.

### 3. Test Your Changes

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run specific test file
pnpm vitest run tests/OurGroceries.test.ts
```

### 4. Lint and Format

```bash
# Lint
pnpm lint

# Format
pnpm format
```

Pre-commit hooks run automatically on commit.

### 5. Commit

Write clear, descriptive commit messages:

```bash
# Good
git commit -m "Add renameList method for renaming shopping lists"
git commit -m "Fix session persistence not restoring categoryId"

# Bad
git commit -m "fix stuff"
git commit -m "updates"
```

### 6. Push and Create PR

```bash
git push origin feature/your-feature-name
```

Then create a pull request on GitHub.

---

## Testing

### Running Tests

```bash
# Run all tests
pnpm test

# Watch mode
pnpm test:watch

# Coverage report
pnpm test:coverage
```

### Writing Tests

Tests use Vitest and mock API responses with `axios-mock-adapter`.

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import MockAdapter from 'axios-mock-adapter'
import axios from 'axios'
import { OurGroceries } from '../src/OurGroceries.js'

describe('OurGroceries', () => {
  let mock: MockAdapter
  let og: OurGroceries

  beforeEach(() => {
    mock = new MockAdapter(axios)
    og = new OurGroceries({
      username: 'test@example.com',
      password: 'password',
    })
  })

  it('should get lists', async () => {
    // Mock the login flow
    mock.onPost('/sign-in').reply(302, null, {
      'set-cookie': ['ourgroceries-auth=test-session-key; Path=/'],
    })
    
    mock.onGet('/your-lists/').reply(200, `
      <script>g_teamId = "test-team-id";</script>
      <script>g_masterListUrl = "/your-lists/list/test-master-id"</script>
      <script>g_staticMetalist = [{"id":"cat-id","listType":"CATEGORY"}]</script>
    `)
    
    mock.onPost('/your-lists/').reply(200, {
      shoppingLists: [
        { id: 'list-1', name: 'Shopping List' },
      ],
    })

    await og.login()
    const result = await og.getMyLists()

    expect(result.shoppingLists).toHaveLength(1)
    expect(result.shoppingLists[0].name).toBe('Shopping List')
  })
})
```

### Test Coverage

We aim for >90% test coverage. Check coverage:

```bash
pnpm test:coverage
```

---

## Code Style

### TypeScript

- Strict mode enabled
- No `any` types (except in test mocks)
- Use explicit return types for public methods
- Use Zod for runtime validation

### Formatting

Prettier handles formatting. The pre-commit hook auto-formats on commit.

### Linting

ESLint catches issues. Run manually:

```bash
pnpm lint
```

### Code Patterns

**Use constants for API attributes:**

```typescript
// Good
import { ATTR_LIST_ID, ATTR_ITEM_VALUE } from './constants.js'
await this.post(ACTION_ITEM_ADD, {
  [ATTR_LIST_ID]: listId,
  [ATTR_ITEM_VALUE]: value,
})

// Bad
await this.post('insertItem', {
  listId: listId,
  value: value,
})
```

**Validate with Zod:**

```typescript
// Good
const parsed = GetListItemsResponseSchema.parse(data)
return parsed

// Bad - no validation
return data
```

**Use JSDoc for public methods:**

```typescript
/**
 * Get all shopping lists
 * @returns Promise with shopping lists and recipes
 */
async getMyLists(): Promise<GetMyListsResponseType> {
  // ...
}
```

---

## Pull Request Process

1. **Fork and Branch**: Create a feature branch from `main`
2. **Write Tests**: Add tests for new functionality
3. **Update Docs**: Update documentation if needed
4. **Pass CI**: All tests must pass
5. **Request Review**: Request a review from a maintainer
6. **Address Feedback**: Make requested changes

### PR Checklist

- [ ] Tests pass (`pnpm test`)
- [ ] Lint passes (`pnpm lint`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Documentation updated (if applicable)
- [ ] Commit messages are clear

---

## Reporting Issues

### Bug Reports

Include:
1. Node.js version
2. Package version
3. Steps to reproduce
4. Expected behavior
5. Actual behavior
6. Error messages/stack traces

### Feature Requests

Include:
1. Use case description
2. Proposed API (if applicable)
3. Why it's useful

---

## Questions?

Open an issue for questions or discussions.

Thank you for contributing! 🎉
