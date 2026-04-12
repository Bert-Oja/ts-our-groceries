/**
 * HTTP client wrapper with retry support
 */
import axios, { type AxiosInstance } from 'axios'
import { BASE_URL, YOUR_LISTS, COOKIE_KEY_SESSION } from '../constants.js'
import type { RetryOptions } from '../types.js'
import { withRetry, DEFAULT_RETRY_OPTIONS } from './retry.js'

/**
 * HTTP client for Our Groceries API
 */
export class HttpClient {
  private readonly axiosInstance: AxiosInstance
  private readonly retryOptions: Required<RetryOptions>
  private sessionKey: string | null = null
  private onAuthRequired: (() => Promise<void>) | null = null

  constructor(retryOptions?: RetryOptions) {
    this.retryOptions = {
      maxRetries: retryOptions?.maxRetries ?? DEFAULT_RETRY_OPTIONS.maxRetries,
      initialDelay: retryOptions?.initialDelay ?? DEFAULT_RETRY_OPTIONS.initialDelay,
      maxDelay: retryOptions?.maxDelay ?? DEFAULT_RETRY_OPTIONS.maxDelay,
      backoffMultiplier: retryOptions?.backoffMultiplier ?? DEFAULT_RETRY_OPTIONS.backoffMultiplier,
      retryOnStatuses: retryOptions?.retryOnStatuses ?? DEFAULT_RETRY_OPTIONS.retryOnStatuses,
    }

    this.axiosInstance = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
    })
  }

  /**
   * Set callback for when authentication is required
   */
  setAuthRequiredHandler(handler: () => Promise<void>): void {
    this.onAuthRequired = handler
  }

  /**
   * Set the session key for authenticated requests
   */
  setSessionKey(key: string | null): void {
    this.sessionKey = key
  }

  /**
   * Get the current session key
   */
  getSessionKey(): string | null {
    return this.sessionKey
  }

  /**
   * Ensure authenticated before API calls
   */
  private async ensureAuthenticated(): Promise<void> {
    if (!this.sessionKey && this.onAuthRequired) {
      await this.onAuthRequired()
    }
  }

  /**
   * Get authenticated headers
   */
  private getAuthHeaders(): Record<string, string> {
    return {
      Cookie: `${COOKIE_KEY_SESSION}=${this.sessionKey}`,
    }
  }

  /**
   * Make a GET request
   */
  async get<T>(path: string): Promise<T> {
    const response = await this.axiosInstance.get(path, {
      headers: this.getAuthHeaders(),
    })
    return response.data
  }

  /**
   * Make a POST request with form data
   */
  async postForm<T>(
    path: string,
    formData: URLSearchParams,
    options?: { maxRedirects?: number }
  ): Promise<T> {
    const response = await this.axiosInstance.post(path, formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      maxRedirects: options?.maxRedirects ?? 0,
      validateStatus: status => status >= 200 && status < 400,
    })
    return response as T
  }

  /**
   * Make a POST request to the API with retry logic
   */
  async post<T>(
    command: string,
    teamId: string | null,
    otherPayload?: Record<string, unknown>
  ): Promise<T> {
    await this.ensureAuthenticated()

    return withRetry(async () => {
      const payload: Record<string, unknown> = {
        command,
      }

      if (teamId) {
        payload.teamId = teamId
      }

      if (otherPayload) {
        Object.assign(payload, otherPayload)
      }

      const response = await this.axiosInstance.post(YOUR_LISTS, payload, {
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json',
        },
      })

      return response.data
    }, this.retryOptions)
  }

  /**
   * Get cookies from a response
   */
  getResponseCookies(response: { headers: Record<string, string[]> }): string[] {
    return response.headers['set-cookie'] ?? []
  }
}
