/**
 * API URLs and endpoints for Our Groceries
 */
export const BASE_URL = 'https://www.ourgroceries.com'
export const SIGN_IN = `${BASE_URL}/sign-in`
export const YOUR_LISTS = `${BASE_URL}/your-lists/`

/**
 * Cookie keys
 */
export const COOKIE_KEY_SESSION = 'ourgroceries-auth'

/**
 * Form fields for login
 */
export const FORM_KEY_USERNAME = 'emailAddress'
export const FORM_KEY_PASSWORD = 'password'
export const FORM_KEY_ACTION = 'action'
export const FORM_VALUE_ACTION = 'sign-in'

/**
 * API commands
 */
export const ACTION_GET_LIST = 'getList'
export const ACTION_GET_LISTS = 'getOverview'
export const ACTION_ITEM_CROSSED_OFF = 'setItemCrossedOff'
export const ACTION_ITEM_ADD = 'insertItem'
export const ACTION_ITEM_ADD_ITEMS = 'insertItems'
export const ACTION_ITEM_REMOVE = 'deleteItem'
export const ACTION_ITEM_CHANGE_VALUE = 'changeItemValue'
export const ACTION_LIST_CREATE = 'createList'
export const ACTION_LIST_REMOVE = 'deleteList'
export const ACTION_LIST_RENAME = 'renameList'
export const ACTION_GET_MASTER_LIST = 'getMasterList'
export const ACTION_GET_CATEGORY_LIST = 'getCategoryList'
export const ACTION_LIST_DELETE_ALL_CROSSED_OFF = 'deleteAllCrossedOffItems'

/**
 * Request payload attributes
 */
export const ATTR_LIST_ID = 'listId'
export const ATTR_LIST_NAME = 'name'
export const ATTR_LIST_TYPE = 'listType'
export const ATTR_ITEM_ID = 'itemId'
export const ATTR_ITEM_CROSSED = 'crossedOff'
export const ATTR_ITEM_VALUE = 'value'
export const ATTR_ITEM_CATEGORY = 'categoryId'
export const ATTR_ITEM_NOTE = 'note'
export const ATTR_ITEMS = 'items'
export const ATTR_COMMAND = 'command'
export const ATTR_TEAM_ID = 'teamId'
export const ATTR_CATEGORY_ID = 'categoryId'
export const ATTR_ITEM_NEW_VALUE = 'newValue'

/**
 * Response property names
 */
export const PROP_LIST = 'list'
export const PROP_ITEMS = 'items'

/**
 * Regex patterns for extracting data from HTML responses
 */
export const REGEX_TEAM_ID = /g_teamId = "(.*)";/
export const REGEX_MASTER_LIST_ID = /g_masterListUrl = "\/your-lists\/list\/(\S*)"/
export const REGEX_STATIC_METALIST = /g_staticMetalist = (\[.*\]);/

/**
 * Environment variable names
 */
export const ENV_USERNAME = 'OUR_GROCERIES_USERNAME'
export const ENV_PASSWORD = 'OUR_GROCERIES_PASSWORD'

/**
 * List types
 */
export const LIST_TYPE_SHOPPING = 'SHOPPING'
export const LIST_TYPE_RECIPES = 'RECIPES'
