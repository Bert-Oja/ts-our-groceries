/**
 * Search helper utilities
 */
import type { SearchOptions, ShoppingList, ListItem } from '../types.js'
import { ListOperations } from '../operations/index.js'

/**
 * Search helpers for finding lists and items
 */
export class SearchHelpers {
  constructor(private readonly listOps: ListOperations) {}

  /**
   * Find a list by name
   */
  async findListByName(
    name: string,
    options: SearchOptions = {}
  ): Promise<ShoppingList | undefined> {
    const lists = await this.listOps.getMyLists()
    const allLists = [...lists.shoppingLists, ...(lists.recipes ?? [])]

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return allLists.find(list => {
      const listName = options.caseSensitive ? list.name : list.name.toLowerCase()
      return options.exact ? listName === searchTerm : listName.includes(searchTerm)
    })
  }

  /**
   * Find all lists matching a name pattern
   */
  async findListsByName(name: string, options: SearchOptions = {}): Promise<ShoppingList[]> {
    const lists = await this.listOps.getMyLists()
    const allLists = [...lists.shoppingLists, ...(lists.recipes ?? [])]

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return allLists.filter(list => {
      const listName = options.caseSensitive ? list.name : list.name.toLowerCase()
      return options.exact ? listName === searchTerm : listName.includes(searchTerm)
    })
  }

  /**
   * Find an item in a list by name
   */
  async findItemByName(
    listId: string,
    name: string,
    options: SearchOptions = {}
  ): Promise<ListItem | undefined> {
    const list = await this.listOps.getListItems(listId)

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return list.list.items.find(item => {
      const itemValue = options.caseSensitive ? item.value : item.value.toLowerCase()
      return options.exact ? itemValue === searchTerm : itemValue.includes(searchTerm)
    })
  }

  /**
   * Find all items in a list matching a name pattern
   */
  async findItemsByName(
    listId: string,
    name: string,
    options: SearchOptions = {}
  ): Promise<ListItem[]> {
    const list = await this.listOps.getListItems(listId)

    const searchTerm = options.caseSensitive ? name : name.toLowerCase()

    return list.list.items.filter(item => {
      const itemValue = options.caseSensitive ? item.value : item.value.toLowerCase()
      return options.exact ? itemValue === searchTerm : itemValue.includes(searchTerm)
    })
  }
}
