/**
 * Mock API responses for testing
 */

export const mockSessionCookie = 'ourgroceries-auth=mock-session-key-12345; Path=/; HttpOnly'

export const mockYourListsHtml = `
<!DOCTYPE html>
<html>
<head>
<script>
g_teamId = "team-abc123";
g_masterListUrl = "/your-lists/list/master-list-id-456";
g_staticMetalist = [{"id":"cat-123","listType":"CATEGORY"},{"id":"shopping-456","listType":"SHOPPING"}];
</script>
</head>
<body>Lists page</body>
</html>
`

export const mockGetMyListsResponse = {
  shoppingLists: [
    {
      id: 'list-1',
      name: 'Groceries',
      listType: 'SHOPPING',
    },
    {
      id: 'list-2',
      name: 'Weekly Meal Plan',
      listType: 'RECIPES',
    },
  ],
}

export const mockGetListItemsResponse = {
  list: {
    id: 'list-1',
    name: 'Groceries',
    items: [
      {
        id: 'item-1',
        value: 'Milk',
        crossedOff: false,
        categoryId: 'cat-1',
      },
      {
        id: 'item-2',
        value: 'Bread',
        crossedOff: true,
        categoryId: 'cat-2',
      },
    ],
  },
}

export const mockGetCategoryItemsResponse = {
  list: {
    id: 'cat-123',
    name: 'Categories',
    items: [
      { id: 'cat-1', value: 'Produce' },
      { id: 'cat-2', value: 'Dairy' },
    ],
  },
}

export const mockCreateListResponse = {
  listId: 'new-list-123',
}

export const mockApiResponse = {
  success: true,
}
