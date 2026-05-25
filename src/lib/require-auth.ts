import { redirect } from '@tanstack/react-router'

export const requireAuth = () => {
  if (typeof window === 'undefined') return
  if (!localStorage.getItem('bearer_token')) throw redirect({ to: '/sign-in' })
}
