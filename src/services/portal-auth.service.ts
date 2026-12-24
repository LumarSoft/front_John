const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
const PRODUCER_ID = Number(process.env.NEXT_PUBLIC_PRODUCER_ID ?? '1')

export interface LoginClientPayload {
  email: string
  password: string
}

export interface LoginClientResponse {
  access_token: string
  requiresPasswordChange: boolean
}

/** The login answered that the password is still the document number: the link went to this (masked) address. */
export class PasswordSetupRequiredError extends Error {
  constructor(readonly emailHint: string | null) {
    super('Password setup required')
  }
}

interface ApiError {
  code?: string
  emailHint?: string | null
}

const TOO_MANY = 'Probaste muchas veces. Esperá unos minutos y volvé a intentar.'

async function post<T>(path: string, body: object, messages: Record<number, string>, fallback: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.ok) return res.json() as Promise<T>

  const error = (await res.json().catch(() => ({}))) as ApiError
  if (error.code === 'PASSWORD_SETUP_REQUIRED') throw new PasswordSetupRequiredError(error.emailHint ?? null)
  if (error.code === 'PASSWORD_IS_DOCUMENT') throw new Error(PASSWORD_IS_DOCUMENT_MESSAGE)
  throw new Error(res.status === 429 ? TOO_MANY : (messages[res.status] ?? fallback))
}

export const PASSWORD_IS_DOCUMENT_MESSAGE = 'La contraseña no puede ser tu número de documento. Elegí otra.'

/** Throws PasswordSetupRequiredError when the password is right but it is the document number. */
export function loginClient(payload: LoginClientPayload): Promise<LoginClientResponse> {
  return post(
    '/auth/client/login',
    { ...payload, producerId: PRODUCER_ID },
    { 401: 'El email o la contraseña no son correctos.' },
    'No pudimos iniciar sesión. Probá de nuevo en un momento.',
  )
}

/** Asks for the link to choose a password. Answers the same whether the e-mail has an account or not. */
export async function requestPasswordSetup(email: string): Promise<void> {
  await post(
    '/auth/client/password-setup/request',
    { email, producerId: PRODUCER_ID },
    { 400: 'Revisá el email: no parece una dirección válida.' },
    'No pudimos enviar el enlace. Probá de nuevo en un momento.',
  )
}

/** Spends the mailed link: sets the password and returns the session. */
export function confirmPasswordSetup(token: string, newPassword: string): Promise<LoginClientResponse> {
  return post(
    '/auth/client/password-setup/confirm',
    { token, newPassword },
    {
      400: 'La contraseña tiene que tener al menos 8 caracteres.',
      410: 'Este enlace ya no sirve: venció o ya lo usaste. Pedí uno nuevo.',
    },
    'No pudimos guardar la contraseña. Probá de nuevo en un momento.',
  )
}

export function saveToken(token: string) {
  document.cookie = `portal_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
}

export function getToken(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)portal_token=([^;]*)/)
  return match ? match[1] : null
}

export function clearToken() {
  document.cookie = 'portal_token=; path=/; max-age=0'
}
