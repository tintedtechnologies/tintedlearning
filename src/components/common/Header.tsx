import { Coffee, Menu, X } from 'lucide-react'
import { useAuth, useClerk, useUser } from '@clerk/react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { UserAvatar } from './UserAvatar'

const navItems = [
  { label: 'Learn', to: '/learn' },
  { label: 'Playground', to: '/playground' },
  { label: 'About', to: '/about' },
]

const donationUrl = 'https://www.buymeacoffee.com/tintedlearning'


type AccountUser = ReturnType<typeof useUser>['user']

/** Clicking the signed-in avatar opens a menu with the dashboard and sign out. */
function AccountName({ user, onNavigate, mobile = false }: { user: AccountUser; onNavigate?: () => void; mobile?: boolean }) {
  const { signOut } = useClerk()
  const [open, setOpen] = useState(false)
  const displayName = user?.firstName || user?.username || user?.fullName || 'Learner'

  useEffect(() => {
    if (!open) return
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!(event.target as Element).closest('[data-account-menu]')) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('click', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('click', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div data-account-menu className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label={`Open account menu for ${displayName}`} aria-expanded={open} aria-haspopup="menu" className={`inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-mist text-sm font-bold text-teal shadow-sm transition-shadow hover:ring-2 hover:ring-teal/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${mobile ? 'ml-3' : ''}`}>
        <UserAvatar hasImage={Boolean(user?.hasImage)} imageUrl={user?.imageUrl} name={displayName} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-20 min-w-40 rounded-2xl border border-line bg-white p-2 shadow-soft">
          <Link role="menuitem" to="/dashboard" onClick={() => { setOpen(false); onNavigate?.() }} className="block rounded-xl px-3 py-2 text-sm font-bold text-teal hover:bg-mist">Dashboard</Link>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); onNavigate?.(); void signOut() }} className="block w-full rounded-xl px-3 py-2 text-left text-sm font-bold text-muted hover:bg-mist hover:text-teal">Sign out</button>
        </div>
      )}
    </div>
  )
}

/**
 * The signed-in state the header shows. It follows Clerk straight away, so sign in and sign out appear
 * instantly.
 */
function useAuthState() {
  const { isLoaded, isSignedIn } = useAuth()
  if (!isLoaded) return 'pending'
  return isSignedIn ? 'in' : 'out'
}

/** Shows the name when signed in, and the Sign in button when signed out. The change is a plain swap. */
function AuthSwitch({ state, user, onNavigate, signInTo, mobile = false }: { state: 'pending' | 'in' | 'out'; user: AccountUser; onNavigate?: () => void; signInTo: string; mobile?: boolean }) {
  if (state === 'pending') return null
  if (state === 'in') return <AccountName user={user} onNavigate={onNavigate} mobile={mobile} />
  return <Link to={signInTo} onClick={onNavigate} className={`text-sm font-bold text-teal hover:text-gold ${mobile ? 'block w-full rounded-xl px-3 py-3 text-left hover:bg-mist' : ''}`}>Sign in</Link>
}

export function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const steadyState = useAuthState()
  const { user } = useUser()
  const location = useLocation()
  const currentPath = `${location.pathname}${location.search}${location.hash}`
  const signInReturnTo = location.pathname === '/' || location.pathname.startsWith('/sign-in') || location.pathname.startsWith('/sign-up') ? '/dashboard' : currentPath
  const signInTo = `/sign-in?redirect_url=${encodeURIComponent(signInReturnTo)}`
  // Keep the last known user, so the avatar keeps its photo or initial while Clerk refreshes the user.
  const lastUser = useRef<AccountUser>(user)
  if (user) lastUser.current = user
  const displayUser = user ?? lastUser.current

  return (
    <header className="site-header sticky top-0 z-40 border-b border-line/80 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-20 w-full items-center justify-between px-2 sm:px-4">
        <Link to="/" className="group flex items-center gap-1" onClick={() => setIsOpen(false)}>
          <img src="/tintedlearninglogo.png" alt="" aria-hidden="true" className="h-16 w-16 shrink-0 object-contain" />
          <span className="font-display text-xl font-bold leading-none text-ink">Tinted Learning</span>
        </Link>

        <nav className="hidden items-center md:flex" aria-label="Main navigation">
          <div className="flex items-center gap-8">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `text-sm font-bold transition-colors ${isActive ? 'text-teal' : 'text-muted hover:text-teal'}`}>
                {item.label}
              </NavLink>
            ))}
            <a href={donationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-teal hover:text-gold"><Coffee size={16} />Donate</a>
          </div>
          <div className="ml-4 flex items-center whitespace-nowrap"><AuthSwitch state={steadyState} user={displayUser} signInTo={signInTo} /></div>
        </nav>

        <button type="button" className="icon-button md:hidden" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen} aria-label={isOpen ? 'Close menu' : 'Open menu'}>
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {isOpen && (
        <nav className="shell border-t border-line py-4 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => setIsOpen(false)} className="rounded-xl px-3 py-3 font-bold text-teal hover:bg-mist">{item.label}</NavLink>
            ))}
            <a href={donationUrl} target="_blank" rel="noreferrer" onClick={() => setIsOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-3 text-left font-bold text-teal hover:bg-mist"><Coffee size={17} />Donate</a>
            <AuthSwitch state={steadyState} user={displayUser} onNavigate={() => setIsOpen(false)} signInTo={signInTo} mobile />
          </div>
        </nav>
      )}
    </header>
  )
}
