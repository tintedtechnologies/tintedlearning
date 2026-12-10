import { useState } from 'react'
import { Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SeoMetadata } from '../common/SeoMetadata'
import { projectReadingMinutes } from '../../data/lessons/stats'
import type { ProjectPlan } from '../../types/project'
import type { Lesson } from '../../types/curriculum'

interface ProjectPageProps {
  lesson: Lesson
  plan: ProjectPlan
  lessonTitles: Record<string, string>
}

const sectionClass = 'mt-12'
const headingClass = 'font-display text-3xl font-bold leading-tight text-teal'
const preClass = 'mt-5 overflow-x-auto whitespace-pre rounded-2xl bg-cream p-4 text-sm leading-6 text-ink'

function ProjectQuiz({ plan }: { plan: ProjectPlan }) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [checked, setChecked] = useState(false)
  const allAnswered = plan.quiz.every((_, index) => answers[index] !== undefined)
  const score = plan.quiz.reduce((total, question, index) => total + Number(answers[index] === question.answer), 0)

  return <div className="mt-6 space-y-6">
    {plan.quiz.map((question, questionIndex) => <fieldset key={question.question} className="border-t border-line pt-5">
      <legend className="font-bold leading-7 text-ink">{questionIndex + 1}. {question.question}</legend>
      <div className="mt-3 grid gap-2">
        {question.options.map((option, optionIndex) => {
          const inputId = `${plan.id}-quiz-${questionIndex}-${optionIndex}`
          return <label key={option} htmlFor={inputId} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-4 text-sm leading-6 text-ink">
            <input id={inputId} type="radio" name={`${plan.id}-quiz-${questionIndex}`} checked={answers[questionIndex] === optionIndex} onChange={() => { setAnswers((current) => ({ ...current, [questionIndex]: optionIndex })); setChecked(false) }} className="mt-1 h-4 w-4 shrink-0 accent-teal" />
            <span>{option}</span>
          </label>
        })}
      </div>
      {checked && <p className={`mt-3 text-sm leading-6 ${answers[questionIndex] === question.answer ? 'text-teal' : 'text-muted'}`}>
        {answers[questionIndex] === question.answer ? 'Correct. ' : `Not quite. The answer is: ${question.options[question.answer]}. `}{question.explanation}
      </p>}
    </fieldset>)}
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" onClick={() => setChecked(true)} disabled={!allAnswered} className="button button-primary disabled:opacity-50">Check answers</button>
      {checked && <p role="status" className="text-sm font-bold text-teal">{score} of {plan.quiz.length} correct.</p>}
    </div>
  </div>
}

/** The project layout from CLAUDE.md: what you'll build, before you start, requirements, milestones, finished means, show your work, stretch goals. */
export function ProjectPage({ lesson, plan, lessonTitles }: ProjectPageProps) {
  const readingTime = projectReadingMinutes(plan)
  return <><SeoMetadata title={lesson.title} description={lesson.description} /><article className="shell max-w-4xl py-12 sm:py-16">
    <div className="text-sm font-bold text-muted"><Link to="/learn" className="hover:text-teal">Learn</Link><span className="mx-2">/</span><span>Project</span></div>
    <header className="mt-10 border-b border-line pb-10">
      <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-muted"><span className="rounded-full bg-sand px-3 py-1 text-teal">{lesson.difficulty}</span><span className="inline-flex items-center"><Clock3 size={16} className="mr-2" />{readingTime} min reading</span><span className="inline-flex items-center"><Clock3 size={16} className="mr-2" />Build: {plan.time}</span></div>
      <h1 className="mt-5 max-w-3xl break-words font-display text-4xl font-bold leading-[1.05] tracking-[-0.025em] text-teal sm:text-6xl">{lesson.title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">{lesson.description}</p>
    </header>

    <section className={sectionClass}>
      <p className="eyebrow">Section 1</p>
      <h2 className={headingClass}>What you&apos;ll build</h2>
      <p className="mt-4 text-lg leading-8 text-muted">{plan.whatYouBuild}</p>
      <pre tabIndex={0} className={preClass}>{plan.diagram}</pre>
    </section>

    <section className={sectionClass}>
      <p className="eyebrow">Section 2</p>
      <h2 className={headingClass}>Before you start</h2>
      <p className="mt-4 text-muted">Work through these lessons first. Each one is linked.</p>
      <ul className="mt-4 space-y-2">{plan.lessons.map((id) => <li key={id}><Link to={`/learn/${id}`} className="font-bold text-teal underline-offset-4 hover:underline">{lessonTitles[id] ?? id}</Link></li>)}</ul>
      <p className="mt-6 font-bold text-teal">Tools</p>
      <ul className="mt-2 list-disc space-y-1 pl-6 text-muted">{plan.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
      <p className="mt-6 text-muted"><span className="font-bold text-teal">Time: </span>{plan.time}</p>
    </section>

    <section className={sectionClass}>
      <p className="eyebrow">Section 3</p>
      <h2 className={headingClass}>Requirements</h2>
      <ul className="mt-4 space-y-2 text-muted">{plan.requirements.map((item) => <li key={item} className="flex gap-3"><span aria-hidden="true">☐</span><span>{item}</span></li>)}</ul>
    </section>

    <section className={sectionClass} aria-labelledby="worked-example-heading">
      <p className="eyebrow">Section 4</p>
      <h2 id="worked-example-heading" className={headingClass}>Worked example: {plan.workedExample.title}</h2>
      <div className="mt-5 grid min-w-0 gap-5 md:grid-cols-2">
        <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">Input</p><pre tabIndex={0} className={preClass}><code>{plan.workedExample.input}</code></pre></div>
        <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">Expected output</p><pre tabIndex={0} className={preClass}><code>{plan.workedExample.output}</code></pre></div>
      </div>
      <p className="mt-4 text-base leading-7 text-muted">{plan.workedExample.explanation}</p>
    </section>

    <section className={sectionClass}>
      <p className="eyebrow">Section 5</p>
      <h2 className={headingClass}>Milestones</h2>
      <div className="mt-6 space-y-10">{plan.milestones.map((milestone, index) => <div key={milestone.title} className="rounded-3xl border border-line p-6 sm:p-8">
        <p className="eyebrow">Milestone {index + 1}</p>
        <h3 className="mt-2 font-display text-2xl font-bold text-teal">{milestone.title}</h3>
        <p className="mt-3 text-muted">{milestone.goal}</p>
        <p className="mt-5 font-bold text-teal">Hints</p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-muted">{milestone.hints.map((hint) => <li key={hint}>{hint}</li>)}</ul>
        {milestone.code && <>
          {milestone.code.filename && <p className="mt-5 text-sm font-bold text-muted">{milestone.code.filename}</p>}
          <pre tabIndex={0} className={preClass}>{milestone.code.code}</pre>
          {milestone.code.output && <><p className="mt-4 text-sm font-bold text-muted">Output</p><pre tabIndex={0} className={preClass}>{milestone.code.output}</pre></>}
        </>}
        <p className="mt-5 rounded-2xl bg-mist p-4 text-teal"><span className="font-bold">Checkpoint: </span>{milestone.checkpoint}</p>
      </div>)}</div>
    </section>

    <section className={sectionClass}>
      <p className="eyebrow">Section 6</p>
      <h2 className={headingClass}>Finished means</h2>
      <ul className="mt-4 space-y-2 text-muted">{plan.finishedMeans.map((item) => <li key={item} className="flex gap-3"><span aria-hidden="true">☐</span><span>{item}</span></li>)}</ul>
    </section>

    <section className={sectionClass}>
      <p className="eyebrow">Section 7</p>
      <h2 className={headingClass}>Show your work</h2>
      <p className="mt-4 text-muted">Start your README from this template. Replace each square-bracket placeholder with your own words.</p>
      <pre tabIndex={0} className={preClass}>{plan.readmeTemplate}</pre>
      <p className="mt-8 font-bold text-teal">A short write-up (about 300 words)</p>
      <p className="mt-2 text-muted">Post it on LinkedIn or a blog. Answer each prompt in a short paragraph.</p>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-muted">{plan.writeUpPrompts.map((prompt) => <li key={prompt}>{prompt}</li>)}</ol>
      <p className="mt-8 font-bold text-teal">A demo GIF or screen recording (under 60 seconds)</p>
      <p className="mt-2 text-muted">{plan.demoGuidance}</p>
      <p className="mt-8 font-bold text-teal">Describing it in an interview</p>
      <p className="mt-2 text-muted">{plan.interviewGuidance}</p>
    </section>

    <section className={sectionClass}>
      <p className="eyebrow">Section 8</p>
      <h2 className={headingClass}>Stretch goals</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-muted">{plan.stretchGoals.map((goal) => <li key={goal}>{goal}</li>)}</ul>
    </section>

    <section className={sectionClass} aria-labelledby="project-mistakes-heading">
      <p className="eyebrow">Section 9</p>
      <h2 id="project-mistakes-heading" className={headingClass}>Common mistakes</h2>
      <ul className="mt-5 space-y-0">{plan.commonMistakes.map((item, index) => <li key={item.mistake} className="border-t border-line py-5">
        <p className="font-bold leading-7 text-teal">{index + 1}. {item.mistake}</p>
        <p className="mt-2 text-sm leading-6 text-ink"><span className="font-bold">Better approach: </span>{item.fix}</p>
      </li>)}</ul>
    </section>

    <section className={sectionClass} aria-labelledby="project-quiz-heading">
      <p className="eyebrow">Section 10</p>
      <h2 id="project-quiz-heading" className={headingClass}>Check your understanding</h2>
      <ProjectQuiz plan={plan} />
    </section>

    <div className="mt-14 border-t border-line pt-8"><Link to="/learn" className="text-sm font-bold text-muted hover:text-teal">Back to Learn</Link></div>
  </article></>
}
