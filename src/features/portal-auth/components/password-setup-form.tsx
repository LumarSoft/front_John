'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BrandMark } from '@/src/components/brand-mark'
import { confirmPasswordSetup, requestPasswordSetup, saveToken } from '@/src/services/portal-auth.service'

const MIN_LENGTH = 8

const LABEL = 'text-[12px] font-semibold uppercase tracking-[0.08em] text-faint'
const INPUT =
  'h-[46px] w-full rounded-xl border border-line-2 bg-canvas px-4 text-[14px] text-ink placeholder:text-faint-2 outline-none transition-[border-color,box-shadow] focus:border-ember focus:shadow-[0_0_0_3px_rgba(232,168,32,0.15)]'
const SUBMIT =
  'mt-1 h-[48px] w-full rounded-xl bg-ink text-paper text-[14px] font-semibold tracking-[-0.01em] transition-[background-color,opacity] hover:bg-ink-2 disabled:opacity-50'

/**
 * "Primera vez" and "olvidé mi contraseña" of the portal. Without a token it asks for the e-mail and has the link
 * mailed; with the token of that link it lets the client choose the password and opens the session.
 */
export function PasswordSetupForm({ token }: { token: string | null }) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-4">
      <Link href="/" className="flex items-center gap-[10px] mb-10 group">
        <BrandMark size={40} className="rounded-xl shadow-sm transition-transform group-hover:rotate-[-4deg]" />
        <div className="leading-none">
          <div className="font-display text-[17px] font-semibold tracking-[-0.025em] text-ink">John Pellegrini</div>
          <div className="mt-[3px] text-[9px] font-medium uppercase tracking-[0.22em] text-faint">
            Seguros · desde 1974
          </div>
        </div>
      </Link>

      <div className="w-full max-w-[400px] rounded-2xl bg-paper shadow-[0_8px_40px_-12px_rgba(15,13,10,0.14),0_0_0_1px_rgba(15,13,10,0.06)] p-8">
        {token ? <ChoosePassword token={token} /> : <AskForLink />}
      </div>

      <Link href="/portal/login" className="mt-8 text-[12.5px] text-faint hover:text-ink transition-colors">
        Volver a ingresar
      </Link>
    </div>
  )
}

function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-[13px] text-red-600">
      {children}
    </div>
  )
}

function AskForLink() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await requestPasswordSetup(email.trim())
      setSentTo(email.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error')
    } finally {
      setLoading(false)
    }
  }

  if (sentTo) {
    return (
      <div role="status">
        <h1 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink mb-3">Revisá tu mail</h1>
        <p className="text-[13.5px] text-ink-2 leading-relaxed">
          Si <strong className="font-semibold">{sentTo}</strong> es el email que tenemos registrado con tu seguro, en
          unos minutos te llega un enlace para elegir tu contraseña. Vale por una hora.
        </p>
        <p className="mt-4 text-[12.5px] text-faint leading-relaxed">
          ¿No llega? Mirá en correo no deseado. Si usás otro email con nosotros, probá con ese, o escribinos por
          WhatsApp.
        </p>
      </div>
    )
  }

  return (
    <>
      <h1 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink mb-1">Crear contraseña</h1>
      <p className="text-[13.5px] text-faint mb-7 leading-relaxed">
        Escribí el email que nos diste al contratar tu seguro y te mandamos un enlace para elegir tu contraseña.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className={LABEL}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="tu@email.com"
            className={INPUT}
          />
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}

        <button type="submit" disabled={loading} className={SUBMIT}>
          {loading ? 'Enviando…' : 'Enviarme el enlace'}
        </button>
      </form>
    </>
  )
}

function ChoosePassword({ token }: { token: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (newPassword.length < MIN_LENGTH) {
      setError(`La contraseña tiene que tener al menos ${MIN_LENGTH} caracteres.`)
      return
    }
    if (newPassword !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    try {
      const { access_token } = await confirmPasswordSetup(token, newPassword)
      // Start the session clean: nothing cached from whoever used this browser before.
      queryClient.clear()
      saveToken(access_token)
      // replace: the address with the spent token does not stay in the history.
      router.replace('/portal/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error')
      setLoading(false)
    }
  }

  return (
    <>
      <h1 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink mb-1">Elegí tu contraseña</h1>
      <p className="text-[13.5px] text-faint mb-7">Mínimo {MIN_LENGTH} caracteres. No uses tu número de documento.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-password" className={LABEL}>
            Nueva contraseña
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            placeholder="••••••••"
            className={INPUT}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirm" className={LABEL}>
            Repetir contraseña
          </label>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            placeholder="••••••••"
            className={INPUT}
          />
        </div>

        {error && (
          <ErrorNote>
            {error}{' '}
            {error.includes('enlace') && (
              <Link href="/portal/crear-clave" className="font-semibold underline">
                Pedir otro
              </Link>
            )}
          </ErrorNote>
        )}

        <button type="submit" disabled={loading} className={SUBMIT}>
          {loading ? 'Guardando…' : 'Guardar y entrar'}
        </button>
      </form>
    </>
  )
}
