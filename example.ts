/**
 * Example usage of ts-our-groceries
 *
 * Run with: pnpm example
 *
 * Make sure to set environment variables in .env:
 *   OUR_GROCERIES_USERNAME=your-email@example.com
 *   OUR_GROCERIES_PASSWORD=your-password
 */

import 'dotenv/config'
import { OurGroceries, InvalidLoginException } from './src/index.js'
import type {
  GetMyListsResponseType,
  GetListItemsResponseType,
  GetCategoryItemsResponseType,
} from './src/index.js'

async function main() {
  // Create instance - uses OUR_GROCERIES_USERNAME and OUR_GROCERIES_PASSWORD env vars
  const og = new OurGroceries()

  try {
    console.log('🔐 Logging in...')
    await og.login()
    console.log('✅ Logged in successfully!\n')

    // Get all lists
    console.log('📋 Getting your lists...')
    const lists: GetMyListsResponseType = await og.getMyLists()
    console.log(`Found ${lists.shoppingLists.length} lists:`)
    lists.shoppingLists.forEach((list) => {
      console.log(`  - ${list.name} (${list.listType})`)
    })
    console.log()

    // If there's a list, get its items
    if (lists.shoppingLists.length > 0) {
      const firstList = lists.shoppingLists[0]
      console.log(`📝 Getting items from "${firstList.name}"...`)
      const listItems: GetListItemsResponseType = await og.getListItems(firstList.id)
      console.log(`Found ${listItems.list.items.length} items:`)
      listItems.list.items.forEach((item) => {
        const status = item.crossedOff ? '✓' : '○'
        console.log(`  ${status} ${item.value}${item.note ? ` (${item.note})` : ''}`)
      })
      console.log()

      // Demonstrate adding an item
      console.log('➕ Adding a test item...')
      await og.addItemToList(firstList.id, 'Test Item from ts-our-groceries', {
        note: 'Added via API',
        autoCategory: true,
      })
      console.log('✅ Item added!\n')

      // Clean up - remove the test item
      console.log('🧹 Cleaning up test item...')
      const updatedList: GetListItemsResponseType = await og.getListItems(firstList.id)
      const testItem = updatedList.list.items.find((item) => item.value === 'Test Item from ts-our-groceries')
      if (testItem) {
        await og.removeItemFromList(firstList.id, testItem.id)
        console.log('✅ Test item removed!\n')
      }
    }

    // Get categories
    console.log('📁 Getting categories...')
    const categories: GetCategoryItemsResponseType = await og.getCategoryItems()
    console.log(`Found ${categories.list.items.length} categories:`)
    categories.list.items.slice(0, 5).forEach((cat) => {
      console.log(`  - ${cat.value}`)
    })
    if (categories.list.items.length > 5) {
      console.log(`  ... and ${categories.list.items.length - 5} more`)
    }

    console.log('\n✨ Example completed successfully!')
  } catch (error) {
    if (error instanceof InvalidLoginException) {
      console.error('❌ Login failed:', error.message)
      console.error('Make sure YOUR_GROCERIES_USERNAME and OUR_GROCERIES_PASSWORD are set.')
    } else {
      throw error
    }
  }
}

main().catch(console.error)
