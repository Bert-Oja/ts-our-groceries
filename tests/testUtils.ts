/**
 * Shared test utilities and fixtures
 */
import { vi } from 'vitest'
import axios from 'axios'
import MockAdapter from 'axios-mock-adapter'
import {
  mockSessionCookie,
  mockYourListsHtml,
  mockGetMyListsResponse,
  mockGetListItemsResponse,
  mockGetCategoryItemsResponse,
  mockApiResponse,
} from './fixtures/apiResponses.js'
import { SIGN_IN, YOUR_LISTS } from '../src/constants.js'

export {
  mockSessionCookie,
  mockYourListsHtml,
  mockGetMyListsResponse,
  mockGetListItemsResponse,
  mockGetCategoryItemsResponse,
  mockApiResponse,
}
export { SIGN_IN, YOUR_LISTS }

/** Mock headers with session cookie for login responses */
export const loginHeaders: Record<string, string[]> = { 'set-cookie': [mockSessionCookie] }

/** Create a fresh mock adapter for each test */
export function createMockAdapter(): MockAdapter {
  return new MockAdapter(axios)
}

/** Reset environment variables before each test */
export function resetEnv(): void {
  vi.unstubAllEnvs()
}

/** Setup standard login mocks */
export function mockLogin(mockAxios: MockAdapter): void {
  mockAxios.onPost(SIGN_IN).reply(302, '', loginHeaders)
  mockAxios.onGet(YOUR_LISTS).reply(200, mockYourListsHtml)
}

/** Setup mock for API calls to YOUR_LISTS */
export function mockApiCall(mockAxios: MockAdapter, response: unknown, status = 200): void {
  mockAxios.onPost(YOUR_LISTS).reply(status, response)
}
