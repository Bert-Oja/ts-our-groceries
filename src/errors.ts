/**
 * Custom error classes for ts-our-groceries
 */

/**
 * Thrown when login fails due to invalid credentials or missing session cookie
 */
export class InvalidLoginException extends Error {
  constructor(message: string = 'Invalid login credentials') {
    super(message)
    this.name = 'InvalidLoginException'
  }
}

/**
 * Thrown when an API request fails
 */
export class ApiException extends Error {
  public readonly statusCode?: number
  public readonly response?: unknown

  constructor(message: string, statusCode?: number, response?: unknown) {
    super(message)
    this.name = 'ApiException'
    this.statusCode = statusCode
    this.response = response
  }
}

/**
 * Thrown when validation fails for API response
 */
export class ValidationException extends Error {
  public readonly issues: unknown

  constructor(message: string, issues: unknown) {
    super(message)
    this.name = 'ValidationException'
    this.issues = issues
  }
}
