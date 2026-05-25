const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8787'

type Pagination = {
  total: number
  page: number
  limit: number
  totalPages: number
}

function handleUnauthorized() {
  localStorage.removeItem('bearer_token')
  window.location.href = '/sign-in'
}

export async function apiFetch<T>(token: string, path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
  })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Unauthorized')
  }
  const json = (await res.json()) as {
    success: boolean
    data: T
    error: { message: string } | null
  }
  if (!json.success) throw new Error(json.error?.message ?? 'Request failed')
  return json.data
}

export async function apiFetchPaginated<T>(
  token: string,
  path: string,
): Promise<{ data: T; pagination: Pagination }> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Unauthorized')
  }
  const json = (await res.json()) as {
    success: boolean
    data: T
    error: { message: string } | null
    meta: { timestamp: string; pagination: Pagination }
  }
  if (!json.success) throw new Error(json.error?.message ?? 'Request failed')
  return { data: json.data, pagination: json.meta.pagination }
}
