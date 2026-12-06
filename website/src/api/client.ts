// The API client, typed from docs/api/openapi.yaml (`npm run api` regenerates schema.d.ts;
// CI fails when it is out of date). Every error comes back in one shape, in Arabic (ApiErrors.php).
// The web signs in with Sanctum's session cookie: every request carries the XSRF token.
import createClient, { type Middleware } from 'openapi-fetch'
import type { components, paths } from './schema'
import { locale, t } from '../lib/i18n'
import { useToast } from '../stores/toast'

export type ApiErrorBody = components['schemas']['Error']
export type Account = components['schemas']['Account']

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly errors: Record<string, string[]>
  constructor(status: number, body: { message?: string; code?: string; errors?: Record<string, string[]> }) {
    super(body.message ?? t('حدث خطأ غير متوقع، حاول مجدداً.'))
    this.status = status
    this.code = body.code ?? 'server_error'
    this.errors = body.errors ?? {}
  }

  /** The first message for a field, for under its input. */
  field(name: string): string {
    return this.errors[name]?.[0] ?? ''
  }
}

function cookie(name: string): string {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : ''
}

// [X50] Each request as it was before it went, so one refused for an expired session (419) is sent once more.
const unsent = new WeakMap<Request, Request>()
const session: Middleware = {
  onRequest({ request }) {
    const xsrf = cookie('XSRF-TOKEN')
    if (xsrf) request.headers.set('X-XSRF-TOKEN', xsrf)
    request.headers.set('Accept-Language', locale.value) // [UP2] the server's words in the coach's language
    unsent.set(request, request.clone())
    return request
  },
  async onResponse({ request, response }) {
    if (response.ok) return changed(request, response)
    // [X50] The session ended under the page (a deploy, a restart): a new XSRF token, then the same request again.
    // The remember-me cookie signs the coach back in on it, so the tap still does what it should.
    const again = unsent.get(request)
    if (response.status === 419 && again && !again.headers.has('X-Retried')) {
      csrf = null
      await ensureCsrf()
      again.headers.set('X-XSRF-TOKEN', cookie('XSRF-TOKEN'))
      again.headers.set('X-Retried', '1')
      // [audit 3.4] The retry's own failure (no network) is told as any other.
      let retried: Response
      try {
        retried = await fetch(again)
      } catch {
        const error = asApiError(null)
        failed(request, error)
        throw error
      }
      // [Sprint 77 1.2] The retried tap tells the top bar too, as a first try that went through does.
      if (retried.ok) return changed(request, retried)
      response = retried
    }
    const body = await response
      .clone()
      .json()
      .catch(() => ({}))
    const error = new ApiError(response.status, body)
    failed(request, error)
    throw error
  },
  // [Sprint 30 Q3] No answer at all (offline, the server down) on a tap that changes something: said at once too.
  onError({ request }) {
    const error = asApiError(null)
    failed(request, error)
    return error
  },
}

/**
 * [X85] A tap that changed something in a league (a sale, a session, a part, a contract…): the club's money on the
 * top bar is asked again (stores/board.ts listens), so it is right the moment the coach looks at it.
 */
function changed(request: Request, response: Response): Response {
  const league = request.method !== 'GET' && /\/leagues\/(\d+)\//.exec(new URL(request.url).pathname)?.[1]
  if (league && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('glm:league-changed', { detail: Number(league) }))
  return response
}

/**
 * [Sprint 30 Q3] A tap that changes something and fails is never silent: the error also shows in the one toast at the
 * top of the screen, whatever the page does with it (its message may sit out of sight). Not the field errors (422,
 * under their inputs), nor the sign-in (401) and the admin's code (423) that their screens ask for; and the same
 * message once in a short while.
 */
let lastToast = { text: '', at: 0 }
function failed(request: Request, error: ApiError) {
  if (request.method === 'GET' || [401, 419, 422, 423].includes(error.status)) return
  const now = Date.now()
  if (error.message === lastToast.text && now - lastToast.at < 2500) return
  lastToast = { text: error.message, at: now }
  try {
    useToast().show(t(error.message), 'error', 4500)
  } catch {
    /* before the app has its store: the page's own message is enough */
  }
}

export const api = createClient<paths>({ baseUrl: '/api/v1', headers: { Accept: 'application/json' }, credentials: 'same-origin' })
api.use(session)

/**
 * Sanctum's XSRF cookie, once, before the first request that changes something. [Sprint 77 1.2] A fetch that failed
 * (offline) is not kept: the next tap asks again, even when an older cookie is still there.
 */
let csrf: Promise<unknown> | null = null
export function ensureCsrf(): Promise<unknown> {
  if (!cookie('XSRF-TOKEN')) csrf = null
  return (csrf ??= fetch('/sanctum/csrf-cookie', { credentials: 'same-origin' }).then(
    (r) => {
      if (!r.ok) csrf = null
      return r
    },
    (e) => {
      csrf = null
      throw e
    },
  ))
}

/** [Sprint 77 1.2] The next ensureCsrf asks the server again (a 419 outside the typed client: api/sim.ts). */
export function forgetCsrf(): void {
  csrf = null
}

/** For a network failure (no answer at all), the same Arabic error the screens show. */
export function asApiError(e: unknown): ApiError {
  return e instanceof ApiError ? e : new ApiError(0, { message: t('تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مجدداً.'), code: 'offline' })
}
