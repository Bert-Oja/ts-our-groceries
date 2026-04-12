/**
 * Authentication logic for Our Groceries
 */
import type { AuthState } from '../types.js'
import { HttpClient } from '../http/index.js'
import {
  SIGN_IN,
  YOUR_LISTS,
  COOKIE_KEY_SESSION,
  FORM_KEY_USERNAME,
  FORM_KEY_PASSWORD,
  FORM_KEY_ACTION,
  FORM_VALUE_ACTION,
  REGEX_TEAM_ID,
  REGEX_MASTER_LIST_ID,
  REGEX_STATIC_METALIST,
} from '../constants.js'
import { InvalidLoginException } from '../errors.js'
import { StaticMetaListItemSchema } from '../schemas.js'

/**
 * Handles authentication and session extraction
 */
export class Authenticator {
  constructor(
    private readonly httpClient: HttpClient,
    private readonly authState: AuthState
  ) {}

  /**
   * Perform full login flow
   */
  async login(username: string, password: string): Promise<void> {
    await this.getSessionCookie(username, password)
    await this.extractSessionData()
  }

  /**
   * Get session cookie from login
   */
  private async getSessionCookie(username: string, password: string): Promise<void> {
    const formData = new URLSearchParams()
    formData.append(FORM_KEY_USERNAME, username)
    formData.append(FORM_KEY_PASSWORD, password)
    formData.append(FORM_KEY_ACTION, FORM_VALUE_ACTION)

    const response = await this.httpClient.postForm<{ headers: Record<string, string[]> }>(
      SIGN_IN,
      formData,
      { maxRedirects: 0 }
    )

    const cookies = this.httpClient.getResponseCookies(response)
    if (!cookies || cookies.length === 0) {
      throw new InvalidLoginException('No session cookie returned from login')
    }

    for (const cookie of cookies) {
      if (cookie.startsWith(COOKIE_KEY_SESSION)) {
        const match = cookie.match(new RegExp(`${COOKIE_KEY_SESSION}=([^;]+)`))
        if (match) {
          this.authState.sessionKey = match[1]
          this.httpClient.setSessionKey(match[1])
          return
        }
      }
    }

    throw new InvalidLoginException('Could not find session cookie in response')
  }

  /**
   * Extract team ID, master list ID, and category ID from the your-lists page
   */
  private async extractSessionData(): Promise<void> {
    const html = await this.httpClient.get<string>(YOUR_LISTS)

    // Extract team ID
    const teamIdMatch = html.match(REGEX_TEAM_ID)
    if (!teamIdMatch?.[1]) {
      throw new InvalidLoginException('Could not extract team ID from response')
    }
    this.authState.teamId = teamIdMatch[1]

    // Extract master list ID
    const masterListMatch = html.match(REGEX_MASTER_LIST_ID)
    if (!masterListMatch?.[1]) {
      throw new InvalidLoginException('Could not extract master list ID from response')
    }
    this.authState.masterListId = masterListMatch[1]

    // Extract category ID from static metalist
    const metalistMatch = html.match(REGEX_STATIC_METALIST)
    if (metalistMatch?.[1]) {
      try {
        const metalist = JSON.parse(metalistMatch[1])
        const validated = metalist.map((item: unknown) => StaticMetaListItemSchema.parse(item))
        const categoryList = validated.find(
          (item: { listType: string }) => item.listType === 'CATEGORY'
        )
        if (categoryList) {
          this.authState.categoryId = categoryList.id
        }
      } catch {
        // Ignore parsing errors
      }
    }
  }
}
