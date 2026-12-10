import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useNavigate } from 'react-router-dom'
import App from './App'
import './styles/index.css'
import { ClerkProvider } from '@clerk/react'

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const clerkSetupRequired = !clerkPublishableKey || (import.meta.env.PROD && clerkPublishableKey.startsWith('pk_test_'))
const clerkSetupTitle = clerkPublishableKey ? 'Use production Clerk keys before launch.' : 'Add your Clerk publishable key.'
const clerkSetupMessage = clerkPublishableKey
  ? 'This production build has a Clerk development key. Set VITE_CLERK_PUBLISHABLE_KEY to your pk_live_ key in the deployment environment.'
  : 'Create a .env.local file in the project root with VITE_CLERK_PUBLISHABLE_KEY=pk_test_... for development, then restart the server.'

const root = document.getElementById('root')!

const clerkAppearance = {
  variables: {
    colorPrimary: '#3FB950',
    colorBackground: '#161B22',
    colorText: '#E6EDF3',
    colorTextSecondary: '#9AA4B2',
    colorInputBackground: '#0F1419',
    colorInputText: '#E6EDF3',
    borderRadius: '1rem',
    fontFamily: 'Inter, sans-serif',
  },
  elements: {
    card: 'border border-line bg-mist shadow-soft',
    headerTitle: 'font-display text-teal',
    headerSubtitle: 'text-muted',
    formButtonPrimary: 'bg-teal text-cream hover:bg-[#2EA043]',
    socialButtonsBlockButton: 'border-line bg-cream text-ink hover:bg-sand',
    formFieldInput: 'border-line bg-cream text-ink focus:border-gold focus:ring-gold',
    footerActionLink: 'text-gold hover:text-teal',
    identityPreviewEditButton: 'text-teal hover:text-gold',
  },
}

/**
 * Clerk moves the page itself after sign in and sign out unless it is given the app's router.
 * Passing React Router's navigation keeps those moves inside the app, so the page does not reload.
 */
function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      afterSignOutUrl="/"
      appearance={clerkAppearance}
    >
      {children}
    </ClerkProvider>
  )
}

if (clerkSetupRequired) {
  root.innerHTML = `<main style="min-height:100vh;display:grid;place-items:center;padding:2rem;background:#0F1419;color:#E6EDF3;font-family:Inter,sans-serif"><section style="max-width:38rem"><p style="font-size:.75rem;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#9AA4B2">Tinted Learning setup</p><h1 style="margin:1rem 0;font-family:Plus Jakarta Sans,sans-serif;font-size:clamp(2.25rem,7vw,4rem);line-height:1.05;color:#3FB950">${clerkSetupTitle}</h1><p style="font-size:1.1rem;line-height:1.7;color:#9AA4B2">${clerkSetupMessage}</p></section></main>`
} else {
  createRoot(root).render(
    <StrictMode>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
    </StrictMode>,
  )
}
