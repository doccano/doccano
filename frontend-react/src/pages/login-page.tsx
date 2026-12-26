import { LoginForm } from '@/features/auth/components/login-form'

export function LoginPage() {
  return (
    <main className="mx-auto max-w-page px-gutter py-[clamp(2.5rem,8vw,6rem)]">
      <LoginForm />
    </main>
  )
}
