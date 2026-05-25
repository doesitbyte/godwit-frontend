import { createAuthClient } from 'better-auth/react'

export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8787'

export const authClient = createAuthClient({
  baseURL: BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
})

export const getToken = () => {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem('bearer_token') ?? ''
}
