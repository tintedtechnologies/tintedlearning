import { BookOpen, ChevronDown, LogOut, Trash2 } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Show, useClerk, useUser } from '@clerk/react'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { UserAvatar } from '../components/common/UserAvatar'
import { PlanBuilder } from '../components/learning/PlanBuilder'
import { projectPlans } from '../data/projects'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { curriculumStages, getModuleProgress, lessons } from '../data/curriculum'
import { curriculumLessonTotal, getSectionIdForLesson, getSectionModules, learningSections } from '../data/learningSections'
import { getGoalTitle, getLearningPlanContents, getPlanEvidence, readLearningPlan, type LearningPlanProfile } from '../data/learningPlans'
import { buildProgressMetadataPatch, useProgress } from '../hooks/useProgress'
import { isClerkAPIResponseError } from '@clerk/react/errors'

function planWriteErrorMessage(error: unknown, action: 'saved' | 'removed') {
  const fallback = `Your plan could not be ${action}. Please try again.`
  if (!isClerkAPIResponseError(error)) return fallback
  const details = error.errors.map((apiError) => {
    const field = typeof apiError.meta?.paramName === 'string' ? `${apiError.meta.paramName}: ` : ''
    return `${field}${apiError.longMessage || apiError.message}`
  }).filter(Boolean)
  return details.length ? `Your plan could not be ${action} (HTTP ${error.status}): ${details.join(' ')}` : fallback
}

function accountDeleteErrorMessage(error: unknown) {
  const fallback = 'Clerk could not delete the account. Please try again or manage the account from Clerk.'
  if (!isClerkAPIResponseError(error)) return fallback
  const details = error.errors.map((apiError) => {
    const field = typeof apiError.meta?.paramName === 'string' ? `${apiError.meta.paramName}: ` : ''
    return `${field}${apiError.longMessage || apiError.message}`
  }).filter(Boolean)
  return details.length ? `Clerk could not delete the account (HTTP ${error.status}): ${details.join(' ')}` : `Clerk could not delete the account (HTTP ${error.status}). ${fallback}`
}

const viewIds = ['overview', 'plan', 'settings'] as const
type View = (typeof viewIds)[number]
const viewLabels: Record<View, string> = { overview: 'Overview', plan: 'Plan', settings: 'Settings' }

/** A titled block inside a view. */
function Section({ eyebrow, title, description, children }: { eyebrow: string; title: string; description?: string; children: ReactNode }) {
  return <section className="space-y-6">
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-1 font-display text-2xl font-bold text-teal sm:text-3xl">{title}</h2>
      {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-ink">{description}</p>}
    </div>
    {children}
  </section>
}

/** A single number with a short label. */
function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{label}</p>
    <p className="mt-3 font-display text-4xl font-bold text-teal">{value}</p>
    <p className="mt-2 text-sm leading-6 text-ink">{detail}</p>
  </div>
}

export function DashboardPage() {
  const { user } = useUser()
  const { signOut } = useClerk()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const progress = useProgress(curriculumLessonTotal)
  const [deleting, setDeleting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [confirmAction, setConfirmAction] = useState<'clear' | 'delete' | 'image' | 'plan' | null>(null)
  const [planSaving, setPlanSaving] = useState(false)
  const [planError, setPlanError] = useState('')
  const [isEditingPlan, setIsEditingPlan] = useState(false)
  const [accountError, setAccountError] = useState('')

  const requestedView = searchParams.get('view')
  const view: View = (viewIds as readonly string[]).includes(requestedView ?? '') ? (requestedView as View) : 'overview'
  const tabRefs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({})

  const selectView = (next: View, moveFocus = false) => {
    const params = new URLSearchParams(searchParams)
    params.set('view', next)
    setSearchParams(params, { replace: true })
    if (moveFocus) tabRefs.current[next]?.focus()
  }

  /** Arrow keys, Home and End move between tabs, as the tab pattern expects. */
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % viewIds.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + viewIds.length) % viewIds.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = viewIds.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    selectView(viewIds[nextIndex], true)
  }

  const plan = readLearningPlan(user?.unsafeMetadata?.tintedLearningPlan)
  const planContents = plan ? getLearningPlanContents(plan) : { modules: [], projects: [] }
  const planModules = planContents.modules
  const planProjectIds = planContents.projects
  const projectLessons = planProjectIds.flatMap((id) => {
    const lesson = lessons.find((item) => item.id === id)
    return lesson ? [lesson] : []
  })
  const planLessons = Array.from(new Map([...planModules.flatMap((module) => module.lessons), ...projectLessons].map((lesson) => [lesson.id, lesson])).values())
  const completedPlanLessons = planLessons.filter((lesson) => progress.completedLessons.includes(lesson.id)).length
  const nextPlanLesson = planLessons.find((lesson) => !progress.completedLessons.includes(lesson.id))
  const evidence = plan ? getPlanEvidence(plan.goal) : []
  const completedEvidence = evidence.filter((item) => plan?.completedEvidenceIds?.includes(item.id)).length
  const planStepCount = planLessons.length + evidence.length
  const completedPlanSteps = completedPlanLessons + completedEvidence
  const planPercentage = planStepCount ? Math.round((completedPlanSteps / planStepCount) * 100) : 0
  const planModuleSteps = planModules.map((module) => ({
    module,
    stage: curriculumStages.find((candidate) => candidate.modules.some((stageModule) => stageModule.id === module.id)),
    progress: getModuleProgress(module, progress.completedLessons),
  }))
  const nextPlanModuleIndex = planModuleSteps.findIndex(({ progress: moduleProgress }) => !moduleProgress.complete)
  const requestedGoal = searchParams.get('goal')
  const guestSectionId = requestedGoal === 'technical-leadership' ? 'technical-leadership' : requestedGoal === 'ai-mathematics' ? 'math' : requestedGoal === 'python-developer' ? 'python' : requestedGoal === 'cloud-engineer' ? 'cloud-engineering' : requestedGoal === 'ai-engineer' ? 'ai-engineering' : requestedGoal === 'ai-architect' ? 'ai-engineering' : 'foundations'
  const guestSection = learningSections.find((section) => section.id === guestSectionId)
  const guestDestination = `/learn/sections/${guestSectionId}`
  const guestPathTitle = requestedGoal === 'technical-leadership' ? 'Technical Leadership & Communication' : guestSection?.title ?? 'Foundations'
  const currentSectionId = getSectionIdForLesson(progress.currentLesson?.id ?? '')
  const currentSection = learningSections.find((section) => section.id === currentSectionId)
  const currentSectionModule = currentSection ? getSectionModules(currentSection.id).find(({ lessons: sectionLessons }) => sectionLessons.some((lesson) => lesson.id === progress.currentLesson?.id))?.module : undefined
  const uploadProfileImage = async (file: File | undefined) => {
    if (!file || !user) return
    if (!file.type.startsWith('image/')) return setUploadError('Please choose an image file.')
    if (file.size > 5 * 1024 * 1024) return setUploadError('Please choose an image smaller than 5 MB.')
    setUploadError('')
    setUploading(true)
    try {
      await user.setProfileImage({ file })
    } catch {
      setUploadError('The image could not be uploaded. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const removeProfileImage = async () => {
    if (!user) return
    setUploadError('')
    setUploading(true)
    try {
      await user.setProfileImage({ file: null })
    } catch {
      setUploadError('The image could not be removed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const deleteAccount = async () => {
    if (!user) return false
    setDeleting(true)
    setAccountError('')
    try {
      try {
        await user.delete()
      } catch (error) {
        setAccountError(accountDeleteErrorMessage(error))
        return false
      }
      try {
        await signOut()
      } catch {
        window.location.assign('/')
        return true
      }
      navigate('/')
      return true
    } finally {
      setDeleting(false)
    }
  }

  const savePlanProfile = async (profile: LearningPlanProfile) => {
    if (!user) return
    setPlanSaving(true)
    setPlanError('')
    try {
      const compactProgress = buildProgressMetadataPatch({
        completedLessons: progress.completedLessons,
        lessonChecks: progress.lessonChecks,
        lessonEvidenceNotes: progress.lessonEvidenceNotes,
        lessonQuizAnswers: progress.lessonQuizAnswers,
        stageAssessmentResults: progress.stageAssessmentResults,
        stageAssessmentAttempts: progress.stageAssessmentAttempts,
      }, user.unsafeMetadata?.tintedProgress)
      const unsafeMetadata: Record<string, unknown> = { tintedProgress: compactProgress, tintedLearningPlan: profile }
      if (user.unsafeMetadata?.tintedPortfolio !== undefined && user.unsafeMetadata.tintedPortfolio !== null) unsafeMetadata.tintedPortfolio = null
      await user.updateMetadata({ unsafeMetadata })
      setIsEditingPlan(false)
    } catch (error) {
      setPlanError(planWriteErrorMessage(error, 'saved'))
    } finally {
      setPlanSaving(false)
    }
  }

  const removeLearningPlan = async () => {
    if (!user) return false
    setPlanSaving(true)
    setPlanError('')
    try {
      const compactProgress = buildProgressMetadataPatch({
        completedLessons: progress.completedLessons,
        lessonChecks: progress.lessonChecks,
        lessonEvidenceNotes: progress.lessonEvidenceNotes,
        lessonQuizAnswers: progress.lessonQuizAnswers,
        stageAssessmentResults: progress.stageAssessmentResults,
        stageAssessmentAttempts: progress.stageAssessmentAttempts,
      }, user.unsafeMetadata?.tintedProgress)
      const unsafeMetadata: Record<string, unknown> = { tintedProgress: compactProgress, tintedLearningPlan: null }
      if (user.unsafeMetadata?.tintedPortfolio !== undefined && user.unsafeMetadata.tintedPortfolio !== null) unsafeMetadata.tintedPortfolio = null
      await user.updateMetadata({ unsafeMetadata })
      setIsEditingPlan(false)
      return true
    } catch (error) {
      setPlanError(planWriteErrorMessage(error, 'removed'))
      return false
    } finally {
      setPlanSaving(false)
    }
  }

  const toggleEvidence = (evidenceId: string) => {
    if (!plan) return
    const current = plan.completedEvidenceIds ?? []
    const next = current.includes(evidenceId) ? current.filter((id) => id !== evidenceId) : [...current, evidenceId]
    void savePlanProfile({ ...plan, completedEvidenceIds: next })
  }

  const confirmCopy = {
    clear: { title: 'Clear your progress?', description: 'All completed lessons for this account will be removed. Your personalized plan will remain.', label: 'Clear progress' },
    delete: { title: 'Delete your account?', description: 'This permanently deletes your Clerk account, learning plan, and progress. You will be signed out and this action cannot be undone.', label: 'Delete account' },
    image: { title: 'Remove your profile image?', description: 'Your profile will show your first initial instead.', label: 'Remove image' },
    plan: { title: 'Remove your learning plan?', description: 'This removes the saved plan. Your lesson progress will remain.', label: 'Remove plan' },
  }

  const runConfirmedAction = async () => {
    if (confirmAction === 'clear') {
      progress.clearProgress()
      setConfirmAction(null)
    } else if (confirmAction === 'plan' && await removeLearningPlan()) {
      setConfirmAction(null)
    } else if (confirmAction === 'image') {
      await removeProfileImage()
      setConfirmAction(null)
    } else if (confirmAction === 'delete' && await deleteAccount()) {
      setConfirmAction(null)
    }
  }

  const firstName = user?.firstName ?? user?.username ?? 'learner'
  const overallPercent = progress.getProgressPercentage()
  const linkClass = 'font-bold text-teal underline decoration-gold decoration-2 underline-offset-4 hover:text-gold'

  const overviewView = <div className="space-y-8">
    <section aria-label="Next step" className="rounded-3xl bg-teal p-6 text-white shadow-soft sm:p-8">
      {plan ? <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Your plan</p>
          <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">{getGoalTitle(plan.goal)}</h2>
          <p className="mt-3 text-sm text-white/85">{planModules.length} learning modules · {planProjectIds.length} projects · {plan.weeklyHours} hours a week</p>
          <div className="mt-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Next lesson</p>
            {nextPlanLesson ? <Link to={`/learn/${nextPlanLesson.id}`} className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-teal hover:bg-gold">{nextPlanLesson.title}<BookOpen size={16} /></Link> : <p className="mt-2 font-bold text-gold">All plan lessons complete</p>}
          </div>
        </div>
        <button type="button" onClick={() => selectView('plan')} className="button bg-gold text-teal hover:bg-white">View plan</button>
      </div> : <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Get started</p>
          <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Build a plan around your goal.</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/85">Your plan lists the lessons for your goal, then the projects that put those skills into practice.</p>
        </div>
        <button type="button" onClick={() => selectView('plan')} className="button bg-gold text-teal hover:bg-white">Create plan</button>
      </div>}
    </section>

    <section aria-label="Your progress" className="grid gap-4 sm:grid-cols-3">
      <Stat label="Lessons finished" value={`${overallPercent}%`} detail={`${progress.completedLessons.length} of ${lessons.length} lessons`} />
      <Stat label="Plan progress" value={plan ? `${planPercentage}%` : 'No plan'} detail={plan ? `${completedPlanSteps} of ${planStepCount} plan steps` : 'Create a plan to begin'} />
      <Stat label="Evidence ready" value={plan ? `${completedEvidence} of ${evidence.length}` : 'No plan'} detail="Project evidence items completed" />
    </section>

    <section aria-labelledby="position-title" className="rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8">
      <p className="eyebrow">Where you are</p>
      {progress.currentLesson ? <>
        <h2 id="position-title" className="mt-2 font-display text-2xl font-bold text-teal sm:text-3xl">{currentSection?.title ?? 'Learning'}</h2>
        <p className="mt-2 text-sm font-bold text-teal">{currentSectionModule?.title ?? progress.currentModule?.title}</p>
        <p className="mt-3 text-sm leading-6 text-ink">Next: {progress.currentLesson.title}</p>
      </> : <>
        <h2 id="position-title" className="mt-2 font-display text-2xl font-bold text-teal sm:text-3xl">Curriculum complete</h2>
        <p className="mt-3 text-sm leading-6 text-ink">Every lesson in the full track is marked complete.</p>
      </>}
      <Link to="/learn" className="mt-6 inline-flex text-sm font-bold text-teal hover:text-gold">Go to the learning pathway</Link>
    </section>
  </div>

  const planView = <Section eyebrow="Plan" title={plan ? getGoalTitle(plan.goal) : 'Choose your goal'} description={plan ? 'These lessons and projects build toward your goal. Tick each evidence item when you finish it.' : 'Pick the goal closest to where you want to end up.'}>
    {!plan ? <div className="rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8"><PlanBuilder saving={planSaving} error={planError} onSave={(profile) => { void savePlanProfile(profile) }} /></div>
    : isEditingPlan ? <div className="rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8"><PlanBuilder saving={planSaving} error={planError} initialProfile={plan} submitLabel="Save changes" onCancel={() => { setIsEditingPlan(false); setPlanError('') }} onSave={(profile) => { void savePlanProfile(profile) }} /></div>
    : <div className="space-y-6">
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={() => { setPlanError(''); setIsEditingPlan(true) }} disabled={planSaving} className="button button-secondary disabled:opacity-50">Edit plan</button>
        <button type="button" onClick={() => setConfirmAction('plan')} disabled={planSaving} className="button border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50">Remove plan</button>
      </div>
      <section aria-label="Plan progress" className="rounded-2xl border border-line bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Plan progress</p>
            <p className="mt-2 font-display text-3xl font-bold text-teal">{planPercentage}% complete</p>
            <p className="mt-2 text-sm leading-6 text-muted">{completedPlanSteps} of {planStepCount} planned steps completed</p>
          </div>
          <p className="rounded-full bg-mist px-4 py-2 text-sm font-bold text-teal">{plan.weeklyHours} hours a week</p>
        </div>
        <div role="progressbar" aria-label="Learning plan progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={planPercentage} className="mt-5 h-3 overflow-hidden rounded-full bg-mist">
          <span className="block h-full rounded-full bg-teal transition-[width]" style={{ width: `${planPercentage}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs font-bold text-muted">
          <span>{completedPlanLessons} of {planLessons.length} lessons and projects</span>
          <span>{completedEvidence} of {evidence.length} evidence items</span>
        </div>
        {nextPlanLesson ? <Link to={`/learn/${nextPlanLesson.id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-teal hover:text-gold">Continue with {nextPlanLesson.title}<BookOpen size={16} /></Link> : <p className="mt-5 text-sm font-bold text-teal">Every step in this plan is complete.</p>}
      </section>

      <section aria-labelledby="learning-path-title">
        <div className="mb-4">
          <h3 id="learning-path-title" className="font-display text-2xl font-bold text-teal">Learning path</h3>
          <p className="mt-2 text-sm leading-6 text-muted">Work through these modules in order. Open a module to see its lessons and completion status.</p>
        </div>
        <ol className="space-y-3">
          {planModuleSteps.map(({ module, stage, progress: moduleProgress }, index) => (
            <li key={module.id} className="rounded-2xl border border-line bg-white shadow-soft">
              <details open={index === nextPlanModuleIndex} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-4 p-4 sm:p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist text-sm font-bold text-teal">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold uppercase tracking-widest text-muted">{stage ? `${stage.eyebrow} · ${stage.title}` : 'Learning module'}</span>
                    <span className="mt-1 block font-bold text-teal">{module.title}</span>
                    <span className="mt-1 block text-xs text-muted">{moduleProgress.completed} of {moduleProgress.total} lessons complete</span>
                  </span>
                  <ChevronDown size={18} className="shrink-0 text-teal transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="border-t border-line px-4 pb-4 sm:px-5">
                  <p className="pt-4 text-sm leading-6 text-ink">{module.description}</p>
                  <ul className="mt-3 divide-y divide-line">
                    {module.lessons.map((lesson) => {
                      const complete = progress.completedLessons.includes(lesson.id)
                      return <li key={lesson.id} className="py-3"><Link to={`/learn/${lesson.id}`} className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-teal hover:text-gold"><span>{lesson.title}</span><span className="text-xs text-muted">{complete ? 'Complete' : 'Not started'}</span></Link></li>
                    })}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-line bg-white p-6 shadow-soft">
          <h3 className="font-display text-2xl font-bold text-teal">Projects</h3>
          <p className="mt-2 text-sm leading-6 text-ink">Each project ends in finished work you can show.</p>
          <ul className="mt-5 divide-y divide-line">{planProjectIds.map((id) => { const lesson = lessons.find((item) => item.id === id); const project = projectPlans[id]; const complete = progress.completedLessons.includes(id); return <li key={id} className="py-4"><div className="flex flex-wrap items-center justify-between gap-2"><Link to={`/learn/${id}`} className="font-bold text-teal hover:text-gold">{lesson?.title ?? id}</Link><span className="text-xs font-bold text-muted">{complete ? 'Complete' : 'Not started'}</span></div>{project?.time && <p className="mt-1 text-xs font-bold text-muted">{project.time}</p>}</li> })}</ul>
          <Link to="/learn/sections/projects" className="mt-4 inline-flex text-sm font-bold text-teal hover:text-gold">See all projects</Link>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6 shadow-soft">
          <h3 className="font-display text-2xl font-bold text-teal">Evidence checklist</h3>
          <p className="mt-2 text-sm leading-6 text-ink">Tick an item when you have finished it.</p>
          <div className="mt-5 space-y-4">{getPlanEvidence(plan.goal).map((item) => <label key={item.id} className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-ink"><input type="checkbox" className="mt-1 h-4 w-4 accent-teal" checked={(plan.completedEvidenceIds ?? []).includes(item.id)} disabled={planSaving} onChange={() => toggleEvidence(item.id)} /><span>{item.title}</span></label>)}</div>
          {planError && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700" role="alert">{planError}</p>}
        </div>
      </div>
    </div>}
  </Section>

  const settingsView = <Section eyebrow="Settings" title="Profile and data" description="Your profile image, your lesson history and your account.">
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="image-title" className="rounded-3xl border border-line bg-white p-6 shadow-soft">
        <h3 id="image-title" className="font-display text-2xl font-bold text-teal">Profile image</h3>
        <div className="mt-5 flex items-center gap-4">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold text-2xl font-bold text-teal"><UserAvatar hasImage={Boolean(user?.hasImage)} imageUrl={user?.imageUrl} name={user?.firstName || user?.username || user?.fullName || 'Learner'} /></span>
          <div>
            <p className="font-display text-xl font-bold text-teal">{user?.fullName ?? user?.username ?? 'Learner'}</p>
            <p className="mt-1 text-sm text-ink">Signed-in learner</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <label className="button button-secondary cursor-pointer">{uploading ? 'Uploading...' : 'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploading} onChange={(event) => { void uploadProfileImage(event.target.files?.[0]); event.currentTarget.value = '' }} /></label>
          <button type="button" onClick={() => setConfirmAction('image')} disabled={uploading || !user?.hasImage} className="button button-secondary disabled:opacity-40">Remove image</button>
        </div>
        {uploadError && <p className="mt-4 text-sm font-bold text-red-700" role="alert">{uploadError}</p>}
      </section>

      <section aria-labelledby="account-title" className="rounded-3xl border border-line bg-white p-6 shadow-soft">
        <h3 id="account-title" className="font-display text-2xl font-bold text-teal">Account</h3>
        <p className="mt-2 text-sm leading-6 text-ink">Manage your lesson history and your account.</p>
        {progress.saveError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700" role="alert">{progress.saveError}</p>}
        <div className="mt-6 grid gap-3">
          <button type="button" disabled={progress.isSaving} onClick={() => setConfirmAction('clear')} className="button button-secondary justify-start disabled:opacity-50"><Trash2 size={16} className="mr-2" />{progress.isSaving ? 'Saving progress...' : 'Clear lesson progress'}</button>
          <button type="button" onClick={() => signOut()} className="button button-secondary justify-start"><LogOut size={16} className="mr-2" />Sign out</button>
        </div>
        <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-950/50 p-5">
          <p className="font-bold text-red-300">Delete account</p>
          <p className="mt-1 text-sm leading-6 text-red-100">Permanently removes your account, plan and progress. This cannot be undone.</p>
          <button type="button" disabled={deleting} onClick={() => setConfirmAction('delete')} className="button mt-4 border border-red-400/50 bg-red-950 text-red-100 hover:bg-red-900 disabled:opacity-50"><Trash2 size={16} className="mr-2" />{deleting ? 'Deleting...' : 'Delete account'}</button>
        </div>
      </section>
    </div>
  </Section>

  const panels: Record<View, ReactNode> = { overview: overviewView, plan: planView, settings: settingsView }

  return <main className="shell max-w-6xl py-8 sm:py-12">
    <Show when="signed-in" fallback={<section className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-8 text-center shadow-soft"><p className="eyebrow">{guestPathTitle}</p><h1 className="mt-3 font-display text-4xl font-bold text-teal">Choose how to continue</h1><p className="mt-4 leading-7 text-ink">All curriculum content is free to browse without an account. Sign in only if you want Tinted Learning to remember your personalized plan and progress.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link to={guestDestination} className="button button-primary">Continue free</Link><Link to={`/sign-up?redirect_url=${encodeURIComponent('/dashboard?view=plan')}`} className="button button-secondary">Save my plan</Link></div></section>}>
      {!progress.isLoaded ? <section className="rounded-2xl border border-line bg-white p-8 text-center shadow-soft"><p className="font-bold text-teal">Loading your dashboard...</p></section> :
      <div className="space-y-8">
        <header>
          <p className="eyebrow">Dashboard</p>
          <h1 className="mt-2 font-display text-4xl font-bold text-teal sm:text-5xl">Welcome back, {firstName}.</h1>
        </header>

        <div role="tablist" aria-label="Dashboard views" className="flex gap-1 border-b border-line">
          {viewIds.map((id, index) => {
            const selected = id === view
            return <button
              key={id}
              ref={(node) => { tabRefs.current[id] = node }}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectView(id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition-colors ${selected ? 'border-teal text-teal' : 'border-transparent text-ink hover:border-line hover:text-teal'}`}
            >{viewLabels[id]}</button>
          })}
        </div>

        <div role="tabpanel" id={`panel-${view}`} aria-labelledby={`tab-${view}`} tabIndex={0} className="focus:outline-none">
          {panels[view]}
        </div>
      </div>}
    </Show>

    <ConfirmDialog open={Boolean(confirmAction)} title={confirmAction ? confirmCopy[confirmAction].title : ''} description={confirmAction ? confirmCopy[confirmAction].description : ''} confirmLabel={confirmAction ? confirmCopy[confirmAction].label : ''} destructive busy={deleting || uploading || planSaving} error={confirmAction === 'plan' ? planError : accountError || uploadError} onConfirm={() => { void runConfirmedAction() }} onCancel={() => { setAccountError(''); setPlanError(''); setConfirmAction(null) }} />
  </main>
}
