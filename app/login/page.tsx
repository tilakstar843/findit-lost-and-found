import { AuthForm } from '@/components/auth-form'
import { Suspense } from 'react'

export const metadata = { title: 'Sign in · FindIt' }

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  )
}
