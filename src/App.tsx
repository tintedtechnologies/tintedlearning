import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { AboutPage } from './pages/AboutPage'
import { WhyThisMattersPage } from './pages/WhyThisMattersPage'
import { HomePage } from './pages/HomePage'
import { LearnPage } from './pages/LearnPage'
import { LearningSectionPage } from './pages/LearningSectionPage'
import { CertificationsPage } from './pages/CertificationsPage'
import { StageAssessmentPage } from './pages/StageAssessmentPage'
import { LessonPage } from './pages/LessonPage'
import { PlaygroundPage } from './pages/PlaygroundPage'
import { TemperaturePage } from './pages/TemperaturePage'
import { PromptBuilderPage } from './pages/PromptBuilderPage'
import { AgentsPage } from './pages/AgentsPage'
// These playgrounds use large libraries (a tokenizer and an embedding model), so each page
// loads only when someone opens it, instead of with every page of the site.
const TokensPage = lazy(() => import('./pages/TokensPage').then((module) => ({ default: module.TokensPage })))
const ContextPage = lazy(() => import('./pages/ContextPage').then((module) => ({ default: module.ContextPage })))
const EmbeddingsPage = lazy(() => import('./pages/EmbeddingsPage').then((module) => ({ default: module.EmbeddingsPage })))
const playgroundLoading = <p className="shell py-16 text-muted">Loading the playground…</p>
import { ScrollToTop } from './components/common/ScrollToTop'
import { PythonPage } from './pages/PythonPage'
import { DashboardPage } from './pages/DashboardPage'
import { AuthPage } from './pages/AuthPage'
import { TermsPage } from './pages/TermsPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { GoogleAnalytics } from './components/common/GoogleAnalytics'

function NotFoundPage() {
  return (
    <main className="shell py-16 text-center sm:py-24">
      <p className="eyebrow">404</p>
      <h1 className="section-title mt-3">We couldn't find that page.</h1>
      <p className="mx-auto mt-4 max-w-xl text-lg leading-8 text-muted">The address may have changed, or the page may no longer be here.</p>
      <nav aria-label="Suggested pages" className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/learn" className="button button-primary">Learn</Link>
        <Link to="/playground" className="button button-secondary">Playground</Link>
        <Link to="/about" className="button button-secondary">About</Link>
      </nav>
    </main>
  )
}

export default function App() {
  return (
    <>
      <GoogleAnalytics />
      <ScrollToTop />
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
        <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/stage/:stageId/test" element={<StageAssessmentPage />} />
        <Route path="/learn/sections/certifications" element={<CertificationsPage />} />
        <Route path="/learn/sections/foundations" element={<Navigate to="/learn/sections/ai-foundations" replace />} />
        <Route path="/certifications" element={<Navigate to="/learn/sections/certifications" replace />} />
        <Route path="/learn/certifications" element={<Navigate to="/learn/sections/certifications" replace />} />
        <Route path="/learn/certification/:slug" element={<Navigate to="/learn/sections/certifications" replace />} />
        <Route path="/learn/sections/:sectionId" element={<LearningSectionPage />} />
        <Route path="/learn/algorithms-and-data-structures" element={<Navigate to="/learn/python-search-and-sort" replace />} />
        <Route path="/learn/chatbot-openai" element={<Navigate to="/learn/build-a-chatbot" replace />} />
        <Route path="/learn/chatbot-gemini" element={<Navigate to="/learn/build-a-chatbot" replace />} />
        <Route path="/learn/chatbot-local" element={<Navigate to="/learn/build-a-chatbot" replace />} />
        <Route path="/learn/chatbot-production" element={<Navigate to="/learn/build-a-chatbot" replace />} />
        <Route path="/learn/chatbot-concepts" element={<Navigate to="/learn/large-language-models" replace />} />
        <Route path="/learn/:lessonId" element={<LessonPage />} />
        <Route path="/careers/*" element={<Navigate to="/learn" replace />} />
        <Route path="/portfolio" element={<Navigate to="/learn" replace />} />
        <Route path="/portfolio/*" element={<Navigate to="/learn" replace />} />
        <Route path="/playground/python" element={<PythonPage />} />
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route path="/playground/tokens" element={<Suspense fallback={playgroundLoading}><TokensPage /></Suspense>} />
          <Route path="/playground/context" element={<Suspense fallback={playgroundLoading}><ContextPage /></Suspense>} />
          <Route path="/playground/temperature" element={<TemperaturePage />} />
          <Route path="/playground/prompt-builder" element={<PromptBuilderPage />} />
          <Route path="/playground/embeddings" element={<Suspense fallback={playgroundLoading}><EmbeddingsPage /></Suspense>} />
          <Route path="/playground/rag" element={<Navigate to="/playground" replace />} />
          <Route path="/playground/agents" element={<AgentsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/why-this-matters" element={<WhyThisMattersPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </>
  )
}
