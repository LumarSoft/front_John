import type { Metadata } from 'next'
import { PasswordSetupForm } from '@/src/features/portal-auth/components/password-setup-form'

export const metadata: Metadata = {
  title: 'Crear contraseña · John Pellegrini & Asoc.',
  // The address carries the one-time token of the mailed link.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function PasswordSetupPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return <PasswordSetupForm token={typeof token === 'string' && token ? token : null} />
}
