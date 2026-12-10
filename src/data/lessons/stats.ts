import type { StructuredLesson } from '../../types/lesson'
import type { GuidedProject } from '../../types/curriculum'
import type { ProjectPlan } from '../../types/project'

export const WORDS_PER_MINUTE = 200

function countWords(text: string) {
  return text.replace(/`/g, '').trim().split(/\s+/).filter(Boolean).length
}

/** Words in the explanation sections (2 to 5): big idea, why it matters, goal sections, see it in action. */
export function explanationWordCount(lesson: StructuredLesson) {
  const parts = [
    lesson.bigIdea,
    lesson.whyItMatters,
    ...lesson.goalSections.flatMap((section) => [section.heading, ...section.paragraphs]),
    lesson.seeItInAction.title,
    lesson.seeItInAction.intro,
    ...lesson.seeItInAction.steps.map((step) => step.explanation),
  ]
  return countWords(parts.join(' '))
}

export function readingMinutes(lesson: StructuredLesson, project?: GuidedProject) {
  const readingParts = [
    lesson.assumes,
    ...lesson.goals,
    ...lesson.mistakes.flatMap((item) => [item.mistake, item.fix]),
    ...lesson.quiz.flatMap((question) => [question.question, ...question.options.flatMap((option) => [option.text, option.explanation])]),
    lesson.takeaway,
    ...(lesson.tryIt?.instructions ?? []),
    lesson.tryIt?.evidencePrompt?.label,
    lesson.tryIt?.evidencePrompt?.placeholder,
    ...(lesson.underTheHood ? [lesson.underTheHood.heading, ...lesson.underTheHood.paragraphs] : []),
  ]
  const includedProject = lesson.tryIt?.project ?? project
  const projectParts = includedProject ? guidedProjectReadingParts(includedProject) : []
  const words = explanationWordCount(lesson) + countWords([...readingParts, ...projectParts].filter((part): part is string => Boolean(part)).join(' '))
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

function guidedProjectReadingParts(project: GuidedProject) {
  return [
    project.goal,
    ...project.prerequisites,
    ...project.setup,
    ...(project.files?.map((file) => file.purpose) ?? []),
    ...(project.platformNotes ?? []),
    ...project.steps.flatMap((step) => [step.title, ...step.instructions, step.checkpoint]),
    ...(project.verification ?? []),
    ...project.nextSteps,
  ]
}

export function projectReadingMinutes(plan: ProjectPlan) {
  const parts = [
    plan.whatYouBuild,
    plan.diagram,
    ...plan.tools,
    ...plan.requirements,
    plan.workedExample.title,
    plan.workedExample.input,
    plan.workedExample.output,
    plan.workedExample.explanation,
    ...plan.commonMistakes.flatMap((item) => [item.mistake, item.fix]),
    ...plan.quiz.flatMap((question) => [question.question, ...question.options, question.explanation]),
    ...plan.milestones.flatMap((milestone) => [milestone.title, milestone.goal, ...milestone.hints, milestone.checkpoint]),
    ...plan.finishedMeans,
    plan.readmeTemplate,
    ...plan.writeUpPrompts,
    plan.demoGuidance,
    plan.interviewGuidance,
    ...plan.stretchGoals,
  ]
  return Math.max(1, Math.ceil(countWords(parts.join(' ')) / WORDS_PER_MINUTE))
}

export function underTheHoodWordCount(lesson: StructuredLesson) {
  return lesson.underTheHood ? countWords([lesson.underTheHood.heading, ...lesson.underTheHood.paragraphs].join(' ')) : 0
}

/** Build time for a hands-on project, from its steps and files (same rule as the legacy lessons). */
export function buildMinutes(lesson: StructuredLesson) {
  const project = lesson.tryIt?.project
  return project ? Math.max(20, Math.ceil(project.steps.length * 12 + (project.files?.length ?? 0) * 3)) : undefined
}
