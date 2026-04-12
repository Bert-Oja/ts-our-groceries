/**
 * Retry utilities for HTTP requests
 */
import { AxiosError } from 'axios'
import type { RetryOptions } from '../types.js'

/**
 * Default retry configuration
 */
export const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
  retryOnStatuses: [408, 429, 500, 502, 503, 504],
}

/**
 * Determine if a request should be retried
 */
export function shouldRetry(
  error: unknown,
  attempt: number,
  options: Required<RetryOptions>
): boolean {
  if (attempt >= options.maxRetries) {
    return false
  }

  if (error instanceof AxiosError) {
    const status = error.response?.status
    if (status && options.retryOnStatuses.includes(status)) {
      return true
    }
    // Retry on network errors
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
      return true
    }
  }

  return false
}

/**
 * Calculate delay for retry with exponential backoff
 */
export function calculateDelay(attempt: number, options: Required<RetryOptions>): number {
  const delay = options.initialDelay * Math.pow(options.backoffMultiplier, attempt - 1)
  return Math.min(delay, options.maxDelay)
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Execute a function with retry logic
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: Required<RetryOptions>,
  attempt = 1
): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (shouldRetry(error, attempt, options)) {
      const delay = calculateDelay(attempt, options)
      await sleep(delay)
      return withRetry(fn, options, attempt + 1)
    }
    throw error
  }
}
