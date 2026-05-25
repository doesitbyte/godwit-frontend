import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { BASE_URL } from '@/lib/auth-client'

export const Route = createFileRoute('/callback')({
  component: OAuthCallback,
})

function OAuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    ;(async () => {
      try {
        const resp = await fetch(`${BASE_URL}/api/auth/get-session`, {
          credentials: 'include',
        })
        if (resp.ok) {
          const data = (await resp.json()) as { session?: { token?: string } }
          // session.token is the bearer token; set-auth-token header is the fallback
          const token = data.session?.token ?? resp.headers.get('set-auth-token')
          if (token) localStorage.setItem('bearer_token', token)
        }
      } catch {
        // if fetch fails, requireAuth will redirect to sign-in
      }
      navigate({ to: '/' })
    })()
  }, [navigate])

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">Signing in…</p>
    </div>
  )
}
