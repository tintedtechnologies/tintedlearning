import { SignIn, SignUp } from '@clerk/react'
import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SeoMetadata } from '../components/common/SeoMetadata'

type AuthMode = 'sign-in' | 'sign-up'

function getRedirectUrl(value: string | null, origin: string) {
  if (!value) return '/dashboard'
  try {
    const url = new URL(value, origin)
    if (url.origin !== origin || url.username || url.password) return '/dashboard'
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return '/dashboard'
  }
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const [searchParams] = useSearchParams()
  const isDevLoopback = import.meta.env.DEV && window.location.hostname === '127.0.0.1'
  const redirectUrl = getRedirectUrl(searchParams.get('redirect_url'), window.location.origin)
  const redirectQuery = `?redirect_url=${encodeURIComponent(redirectUrl)}`

  useEffect(() => {
    if (!isDevLoopback) return
    const url = new URL(window.location.href)
    const currentOrigin = url.origin
    url.hostname = 'localhost'
    for (const key of ['redirect_url', 'sign_in_force_redirect_url', 'sign_up_force_redirect_url']) {
      const value = url.searchParams.get(key)
      if (value) url.searchParams.set(key, getRedirectUrl(value, currentOrigin))
    }
    window.location.replace(url.toString())
  }, [isDevLoopback])

  if (isDevLoopback) return <main className="shell grid min-h-[calc(100svh-10rem)] place-items-center py-12"><p role="status" className="text-sm font-bold text-muted">Opening account page on localhost...</p></main>

  return <>
    <SeoMetadata title={mode === 'sign-in' ? 'Sign in' : 'Create an account'} description="Sign in or create a Tinted Learning account to save your learning plan and progress." />
    <main className="shell flex min-h-[calc(100svh-10rem)] items-center justify-center py-12">
      <section className="w-full max-w-md">
        <p className="eyebrow mb-5 text-center">Tinted Learning account</p>
        {mode === 'sign-in'
          ? <SignIn routing="path" path="/sign-in" signUpUrl={`/sign-up${redirectQuery}`} forceRedirectUrl={redirectUrl} />
          : <SignUp routing="path" path="/sign-up" signInUrl={`/sign-in${redirectQuery}`} forceRedirectUrl={redirectUrl} />}
      </section>
    </main>
  </>
}