import { ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react'
import { useUser } from '@clerk/react'
import { useEffect } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { SeoMetadata } from '../components/common/SeoMetadata'
import { lessons } from '../data/curriculum'
import { curriculumLessonTotal, getSectionIdForLegacyStage, getSectionIdForModule, getSectionLessonIds, getSectionModules, isSectionLive, learningSections } from '../data/learningSections'
import { useProgress } from '../hooks/useProgress'
import { getGoalTitle, getLearningPlanModules, readLearningPlan } from '../data/learningPlans'

const sectionGroups = [
  { title: 'Start here', ids: ['ai-foundations', 'cloud-foundations', 'networking-foundations', 'iot-foundations', 'python', 'math'] },
  { title: 'Build skills', ids: ['python-next-steps', 'software-engineering', 'ai-engineering', 'cloud-engineering', 'security'] },
  { title: 'Grow', ids: ['research', 'technical-leadership'] },
  { title: 'Make things', ids: ['game-development', 'vibe-coding'] },
  { title: 'Prove it', ids: ['projects'] },
] as const

export function LearnPage() {
  const { user } = useUser()
  const progress = useProgress(curriculumLessonTotal)
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const nextLesson = lessons.find((lesson) => !progress.isLessonComplete(lesson.id))
  const hasProgress = progress.completedLessons.length > 0
  const learningPlan = readLearningPlan(user?.unsafeMetadata?.tintedLearningPlan)
  const plannedModules = learningPlan ? getLearningPlanModules(learningPlan) : []

  useEffect(() => {
    const stageId = searchParams.get('stage')
    const pathway = searchParams.get('pathway')
    if (pathway === 'ai-mathematics') {
      navigate('/learn/sections/math', { replace: true })
      return
    }
    if (!stageId) return
    const legacySectionId = getSectionIdForLegacyStage(stageId)
    if (!legacySectionId) return
    const hash = location.hash.replace(/^#/, '')
    const moduleSectionId = hash ? getSectionIdForModule(hash) : undefined
    const sectionId = moduleSectionId ?? legacySectionId
    const sectionHasModule = getSectionModules(sectionId).some(({ module }) => module.id === hash)
    navigate(`/learn/sections/${sectionId}${sectionHasModule ? `#${hash}` : ''}`, { replace: true })
  }, [location.hash, navigate, searchParams])

  const renderSectionCard = (sectionId: string) => {
    const section = learningSections.find((item) => item.id === sectionId)
    if (!section) return null
    const sectionLessonIds = getSectionLessonIds(section)
    const completed = sectionLessonIds.filter((lessonId) => progress.completedLessons.includes(lessonId)).length
    const totalMinutes = getSectionModules(section.id).reduce((total, { lessons: moduleLessons }) => total + moduleLessons.reduce((minutes, lesson) => minutes + lesson.duration, 0), 0)
    const estimatedHours = Math.max(1, Math.ceil(totalMinutes / 60))
    if (!isSectionLive(section.id)) return <div key={section.id} aria-disabled="true" className="flex min-h-52 flex-col rounded-3xl border border-dashed border-line bg-cream/60 p-6 opacity-70">
      <span className="flex items-start justify-between gap-3"><span className="font-display text-2xl font-bold text-muted">{section.title}</span><span className="shrink-0 rounded-full bg-sand px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-muted">Coming soon</span></span>
      <span className="mt-3 flex-1 text-sm leading-6 text-muted">{section.description}</span>
      <span className="mt-5 text-xs font-bold text-muted">We are rewriting this section. It will open when every lesson is ready.</span>
    </div>
    return <Link key={section.id} to={`/learn/sections/${section.id}`} className="group flex min-h-52 flex-col rounded-3xl border border-line bg-white p-6 shadow-soft transition-colors hover:border-teal/30 hover:bg-mist">
      <span className="flex items-start justify-between gap-3"><span className="font-display text-2xl font-bold text-teal">{section.title}</span><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist text-teal group-hover:bg-white"><BookOpen size={17} /></span></span>
      <span className="mt-3 flex-1 text-sm leading-6 text-muted">{section.description}</span>
      <span className="mt-5 flex items-center justify-between gap-3 text-xs font-bold text-teal"><>{completed}/{sectionLessonIds.length} lessons · About {estimatedHours} hour{estimatedHours === 1 ? '' : 's'}</><span className="inline-flex items-center gap-1">{completed === sectionLessonIds.length && sectionLessonIds.length > 0 ? <><CheckCircle2 size={15} />Complete</> : 'Explore'}<ArrowRight size={15} /></span></span>
    </Link>
  }

  return <div>
    <SeoMetadata title="Learn" description="Explore independent sections in tech, from Python and software engineering to cloud, security, AI engineering, math, research, and certifications." />
    <section className="shell py-12 sm:py-16">
      <p className="eyebrow">Learn by section</p>
      <div className="mt-3 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="section-title">Choose what you want to learn.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">Each section stands on its own. New to tech? Start with Foundations, or jump straight to what you need.</p>
        </div>
        {nextLesson && <div className="max-w-sm"><p className="eyebrow">{hasProgress ? 'Continue learning' : 'New here?'}</p><Link to={hasProgress ? `/learn/${nextLesson.id}` : '/dashboard?view=plan'} className="mt-2 inline-flex items-start gap-2 font-bold leading-6 text-teal hover:text-gold"><span>{hasProgress ? nextLesson.title : 'Start here'}</span><ArrowRight size={17} className="mt-1 shrink-0" /></Link>{!hasProgress && <span className="mt-1 block text-xs text-muted">Choose a goal to shape your learning plan.</span>}</div>}
      </div>
    </section>

    <section className="shell pb-10" aria-labelledby="learning-path-title">
      <div className="border-y border-line py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Your learning path</p>
            <h2 id="learning-path-title" className="mt-2 font-display text-2xl font-bold text-teal sm:text-3xl">{learningPlan ? getGoalTitle(learningPlan.goal) : 'Choose a goal to get started'}</h2>
            {learningPlan && <p className="mt-2 text-sm text-muted">Progress follows your saved plan. Completed lessons are marked below.</p>}
          </div>
          <Link to="/dashboard?view=plan" className="button button-secondary shrink-0">{learningPlan ? 'View your plan' : 'Start here'}<ArrowRight size={16} className="ml-2" /></Link>
        </div>
        {learningPlan ? <ol className="mt-6 space-y-3">
          {plannedModules.map((module, index) => {
            const completedLessons = module.lessons.filter((lesson) => progress.completedLessons.includes(lesson.id))
            const nextModuleLesson = module.lessons.find((lesson) => !progress.completedLessons.includes(lesson.id))
            const destination = nextModuleLesson ?? module.lessons[0]
            return <li key={module.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${completedLessons.length === module.lessons.length ? 'bg-teal text-white' : 'bg-mist text-teal'}`} aria-hidden="true">{completedLessons.length === module.lessons.length ? <CheckCircle2 size={17} /> : index + 1}</span>
                <div className="min-w-0 flex-1">
                  {destination ? <Link to={`/learn/${destination.id}`} className="font-bold text-teal hover:text-gold">{module.title}</Link> : <span className="font-bold text-teal">{module.title}</span>}
                  <p className="mt-1 text-xs text-muted">{completedLessons.length} of {module.lessons.length} lessons complete</p>
                </div>
                {nextModuleLesson && <Link to={`/learn/${nextModuleLesson.id}`} className="shrink-0 text-sm font-bold text-teal hover:text-gold">Continue</Link>}
              </div>
              {completedLessons.length > 0 && <ul className="ml-11 mt-3 space-y-2 border-l border-line pl-4">
                {completedLessons.map((lesson) => <li key={lesson.id} className="flex items-center gap-2 text-sm text-ink"><CheckCircle2 size={15} className="shrink-0 text-teal" aria-hidden="true" /><Link to={`/learn/${lesson.id}`} className="hover:text-teal">{lesson.title}</Link></li>)}
              </ul>}
            </li>
          })}
        </ol> : <p className="mt-4 max-w-2xl text-sm leading-6 text-muted">Your plan will map lessons to your goal. You can still browse every section below without signing in.</p>}
      </div>
    </section>

    <section className="shell pb-20" aria-label="Learning sections">
      <div className="space-y-10">
        {sectionGroups.map((group) => <section key={group.title} aria-labelledby={`group-${group.title.toLowerCase().replaceAll(' ', '-')}`}>
          <div className="flex items-end justify-between gap-4 border-b border-line pb-3"><h2 id={`group-${group.title.toLowerCase().replaceAll(' ', '-')}`} className="font-display text-2xl font-bold text-teal">{group.title}</h2><span className="text-xs font-bold uppercase tracking-widest text-muted">{group.ids.length} {group.ids.length === 1 ? 'section' : 'sections'}</span></div>
          <div className={`mt-4 grid gap-4 ${group.title === 'Start here' ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>{group.ids.map(renderSectionCard)}</div>
        </section>)}
      </div>
      <Link to="/learn/sections/certifications" className="mt-8 flex flex-col rounded-3xl border border-line bg-white p-6 shadow-soft transition-colors hover:border-teal sm:flex-row sm:items-center sm:justify-between"><span><span className="block font-display text-2xl font-bold text-teal">Certifications</span><span className="mt-2 block max-w-2xl text-sm leading-6 text-muted">Looking for certifications? Browse the certifications catalog: real credentials from recognized organizations, free options first, with a guide to preparing for each one.</span></span><span className="mt-4 text-sm font-bold text-teal sm:mt-0">Open the catalog</span></Link>
    </section>
  </div>
}
