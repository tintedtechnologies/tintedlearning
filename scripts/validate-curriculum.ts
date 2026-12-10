import { curriculumModules, curriculumStages, lessons } from '../src/data/curriculum'
import { certifications } from '../src/data/certifications'
import { curriculumLessonTotal, getSectionLessonIds, getSectionModules, learningSections, liveSectionIds } from '../src/data/learningSections'
import { lessonProjects } from '../src/data/lessonProjects'
import { getLearningPlanModules, projectsByGoal } from '../src/data/learningPlans'
import { structuredLessons } from '../src/data/lessons'
import { projectPlans } from '../src/data/projects'
import { projectReadingMinutes, readingMinutes } from '../src/data/lessons/stats'
import { checkStructuredLesson } from './lesson-rules'

const failures: string[] = []
const liveLessonIds = new Set(learningSections.filter((section) => liveSectionIds.includes(section.id)).flatMap((section) => getSectionLessonIds(section)))
const lessonIds = lessons.map((lesson) => lesson.id)
const securityLessonIds = lessons.filter((lesson) => lesson.category === 'AI Security' || lesson.category === 'Application Security').map((lesson) => lesson.id)
const duplicateLessonIds = lessonIds.filter((id, index) => lessonIds.indexOf(id) !== index)

if (duplicateLessonIds.length) failures.push(`Duplicate lesson IDs: ${[...new Set(duplicateLessonIds)].join(', ')}`)

for (const lesson of lessons) {
  // Every lesson is either a structured lesson or a project page. There is no other content format.
  if (!structuredLessons[lesson.id] && !projectPlans[lesson.id]) failures.push(`Missing lesson content: ${lesson.id}`)
  const structured = structuredLessons[lesson.id]
  if (liveLessonIds.has(lesson.id) && !structured && !projectPlans[lesson.id]) failures.push(`Live lesson is missing structured content: ${lesson.id}`)
  if (structured) {
    failures.push(...checkStructuredLesson(lesson.id, structured, lesson.description))
    if (readingMinutes(structured, lessonProjects[lesson.id]) < 1) failures.push(`Invalid reading-time estimate: ${lesson.id}`)
  }
  // Resources are optional: a lesson without them hides its Go deeper links instead of showing generic ones.
  const resources = structured?.resources ?? []
  const invalidResources = resources.filter((resource) => !resource || !resource.url)
  if (invalidResources.length) failures.push(`Invalid resource entry in lesson: ${lesson.id}`)
  const resourceUrls = resources.filter((resource) => resource?.url).map((resource) => resource.url)
  if (new Set(resourceUrls).size !== resourceUrls.length) failures.push(`Duplicate resource URL in lesson: ${lesson.id}`)
}

for (const [lessonId, project] of Object.entries(lessonProjects)) {
  if (!lessonIds.includes(lessonId)) failures.push(`Lesson project references an unknown lesson: ${lessonId}`)
  if (structuredLessons[lessonId]?.tryIt?.project) failures.push(`Lesson has two projects, one in the lesson file and one in lessonProjects: ${lessonId}`)
  if (!project.goal.trim()) failures.push(`Project has no goal: ${lessonId}`)
  if (!project.steps.length) failures.push(`Project has no build steps: ${lessonId}`)
  if (project.steps.some((step) => !step.instructions.length || !step.checkpoint.trim())) failures.push(`Project step is missing instructions or checkpoint: ${lessonId}`)
  if (!project.verification?.length) failures.push(`Project has no verification checklist: ${lessonId}`)
}

for (const [lessonId, plan] of Object.entries(projectPlans)) {
  if (plan.quiz.length !== 5) failures.push(`Project lesson must have five quiz questions: ${lessonId}`)
  if (plan.commonMistakes.length < 3 || plan.commonMistakes.length > 4) failures.push(`Project lesson must have three or four common mistakes: ${lessonId}`)
  if (!plan.workedExample.title.trim() || !plan.workedExample.input.trim() || !plan.workedExample.output.trim()) failures.push(`Project lesson needs a worked example and output: ${lessonId}`)
  if (projectReadingMinutes(plan) < 1) failures.push(`Invalid project reading-time estimate: ${lessonId}`)
  if (plan.quiz.some((question) => !question.question.trim() || question.options.length < 3 || question.answer < 0 || question.answer >= question.options.length || !question.explanation.trim())) failures.push(`Project quiz question is incomplete: ${lessonId}`)
}

const moduleIds = curriculumModules.map((module) => module.id)
const duplicateModuleIds = moduleIds.filter((id, index) => moduleIds.indexOf(id) !== index)
if (duplicateModuleIds.length) failures.push(`Duplicate module IDs: ${[...new Set(duplicateModuleIds)].join(', ')}`)

for (const stage of curriculumStages) {
  for (const module of stage.modules) {
    if (!module.prerequisites.length || module.prerequisites.some((item) => !item.trim())) failures.push(`Module has missing prerequisites: ${module.id}`)
    if (module.id === 'python' && module.resources?.some((resource) => resource.url.includes('khanacademy.org/math'))) failures.push('Python module contains math-course resources')
  }
  const orders = stage.modules.flatMap((module) => module.lessons.map((lesson) => lesson.order))
  if (orders.some((order) => !Number.isInteger(order) || order < 1)) failures.push(`Invalid lesson order in stage: ${stage.id}`)
}

const cloudStage = curriculumStages.find((stage) => stage.id === 'cloud-engineering')
const expectedCloudModuleIds = ['cloud-fundamentals', 'azure-track', 'aws-track', 'gcp-track']
if (!cloudStage || cloudStage.modules.map((module) => module.id).join(',') !== expectedCloudModuleIds.join(',')) failures.push('Cloud Engineering must contain Cloud Foundations followed by the Azure, AWS, and Google Cloud paths')
const cloudFoundations = cloudStage?.modules.find((module) => module.id === 'cloud-fundamentals')
if (!cloudFoundations || cloudFoundations.lessons.length !== 13) failures.push("Cloud Foundations must contain its thirteen portable cloud lessons")
for (const legacyModuleId of ['iam-security', 'cloud-storage-compute', 'cloud-networking', 'containers-serverless', 'ci-cd', 'infrastructure-as-code']) {
  if (cloudStage?.modules.some((module) => module.id === legacyModuleId)) failures.push(`Legacy generic cloud module must remain consolidated: ${legacyModuleId}`)
}

for (const providerId of ['azure', 'aws', 'gcp'] as const) {
  const providerModule = curriculumModules.find((module) => module.id === `${providerId}-track`)
  if (!providerModule || providerModule.lessons.length !== 16) failures.push(`${providerId.toUpperCase()} path must contain sixteen in-app lessons`)
  const expectedAdvancedLessons = ['governance-landing-zones', 'data-platforms', providerId === 'azure' ? 'containers-aks' : providerId === 'aws' ? 'containers-eks' : 'containers-gke', 'serverless-events', 'security-engineering', 'resilience-disaster-recovery', 'ai-ml-platforms', 'enterprise-capstone']
  for (const lessonSuffix of expectedAdvancedLessons) {
    if (!providerModule?.lessons.some((lesson) => lesson.id === `${providerId}-${lessonSuffix}`)) failures.push(`${providerId.toUpperCase()} path is missing advanced lesson: ${lessonSuffix}`)
  }
  const providerOrders = providerModule?.lessons.map((lesson) => lesson.order).sort((left, right) => left - right) ?? []
  if (providerOrders.join(',') !== Array.from({ length: 16 }, (_, index) => index + 1).join(',')) failures.push(`${providerId.toUpperCase()} lessons must use unique order values 1 through 16`)
  for (const lesson of providerModule?.lessons ?? []) {
    const resources = structuredLessons[lesson.id]?.resources ?? []
    if (resources.length < 2) failures.push(`Provider lesson must include at least two documentation links: ${lesson.id}`)
  }
  const capstone = structuredLessons[`${providerId}-enterprise-capstone`]?.tryIt?.project
  if (!capstone || !capstone.steps.length || !capstone.verification?.length) failures.push(`${providerId.toUpperCase()} path must include a complete enterprise architecture capstone`)

  const providerPlan = getLearningPlanModules({ version: 1, goal: 'cloud-engineer', experience: 'beginner', provider: providerId, objective: 'career-change', weeklyHours: 5 })
  const cloudModuleIds = new Set(curriculumStages.find((stage) => stage.id === 'cloud-engineering')?.modules.map((module) => module.id) ?? [])
  const architectureModuleIds = new Set(curriculumStages.find((stage) => stage.id === 'ai-architecture')?.modules.map((module) => module.id) ?? [])
  const selectedCloudModules = providerPlan.filter((module) => cloudModuleIds.has(module.id)).map((module) => module.id)
  if (selectedCloudModules.length !== 1 || selectedCloudModules[0] !== `${providerId}-track`) failures.push(`${providerId.toUpperCase()} Cloud Engineer plan must contain only its provider-specific cloud module`)
  if (providerPlan.some((module) => architectureModuleIds.has(module.id))) failures.push(`${providerId.toUpperCase()} Cloud Engineer plan must not add generic AI Architecture modules`)
}

const curriculumLessonIds = curriculumStages.flatMap((stage) => stage.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)))
for (const id of lessonIds) {
  if (!curriculumLessonIds.includes(id)) failures.push(`Lesson is not placed in a curriculum module: ${id}`)
}

const expectedSectionIds = ['ai-foundations', 'cloud-foundations', 'networking-foundations', 'iot-foundations', 'math', 'python', 'python-next-steps', 'research', 'software-engineering', 'technical-leadership', 'ai-engineering', 'projects', 'cloud-engineering', 'security', 'game-development', 'vibe-coding', 'certifications']
if (learningSections.map((section) => section.id).join(',') !== expectedSectionIds.join(',')) failures.push('Learning sections do not match the defined section catalog and order')
if (new Set(learningSections.map((section) => section.id)).size !== learningSections.length) failures.push('Duplicate learning section IDs')
const sectionLessonReferences = learningSections.flatMap((section) => getSectionLessonIds(section))
const duplicateSectionLessonReferences = sectionLessonReferences.filter((id, index) => sectionLessonReferences.indexOf(id) !== index)
if (duplicateSectionLessonReferences.length) failures.push(`Duplicate section lesson references: ${[...new Set(duplicateSectionLessonReferences)].join(', ')}`)
for (const lessonId of lessonIds) {
  if (!sectionLessonReferences.includes(lessonId)) failures.push(`Lesson is not assigned to a learning section: ${lessonId}`)
}
for (const lessonId of sectionLessonReferences) {
  if (!lessonIds.includes(lessonId)) failures.push(`Learning section references an unknown lesson: ${lessonId}`)
}
for (const section of learningSections) {
  const sectionModuleIds = section.modules.map((reference) => reference.moduleId)
  if (new Set(sectionModuleIds).size !== sectionModuleIds.length) failures.push(`Section ${section.id} repeats a module reference`)
  for (const reference of section.modules) {
    if (!moduleIds.includes(reference.moduleId)) failures.push(`Section ${section.id} references an unknown module: ${reference.moduleId}`)
    if (new Set(reference.lessonIds).size !== reference.lessonIds.length) failures.push(`Section ${section.id} repeats lessons in module ${reference.moduleId}`)
    const moduleLessonIds = new Set(curriculumModules.find((module) => module.id === reference.moduleId)?.lessons.map((lesson) => lesson.id) ?? [])
    for (const lessonId of reference.lessonIds) {
      if (!moduleLessonIds.has(lessonId)) failures.push(`Section ${section.id} lesson ${lessonId} is not in referenced module ${reference.moduleId}`)
    }
  }
  for (const assessmentStageId of section.assessmentStageIds ?? []) {
    if (!curriculumStages.some((stage) => stage.id === assessmentStageId && stage.assessment)) failures.push(`Section ${section.id} references an unavailable assessment: ${assessmentStageId}`)
  }
}
const aiFoundationsSection = learningSections.find((section) => section.id === 'ai-foundations')
const cloudFoundationsSection = learningSections.find((section) => section.id === 'cloud-foundations')
if (aiFoundationsSection?.modules.map((reference) => reference.moduleId).join(',') !== 'ai-fundamentals') failures.push('AI Foundations must reference only the AI fundamentals module')
if (cloudFoundationsSection?.modules.map((reference) => reference.moduleId).join(',') !== 'cloud-fundamentals') failures.push('Cloud Foundations must reference only the cloud fundamentals module')
const pythonSection = learningSections.find((section) => section.id === 'python')
if (pythonSection?.modules.map((reference) => reference.moduleId).join(',') !== 'programming-fundamentals,python' || pythonSection.modules[0]?.lessonIds.join(',') !== 'install-python-in-vs-code,python-basics,python-control-flow,python-functions,programming-and-data-workflows' || pythonSection.modules[1]?.lessonIds[0] !== 'python-data-structures') failures.push('Python must begin with setup, core programming lessons, and data workflows before Python essentials')
const foundationsLessonsOutside = [...getSectionModules('ai-foundations'), ...getSectionModules('cloud-foundations')].flatMap((module) => module.lessons).filter((lesson) => lesson.category !== 'AI Foundations' && lesson.category !== 'Cloud Engineering')
if (foundationsLessonsOutside.length) failures.push('Foundations sections contain material outside AI and cloud fundamentals')
for (const sectionId of ['math', 'python', 'research']) {
  if (!learningSections.some((section) => section.id === sectionId)) failures.push(`${sectionId} must be an independent learning section`)
  if (learningSections.find((section) => section.id === sectionId)?.kind !== 'learning') failures.push(`${sectionId} must be an independent learning section, not a reference catalog`)
}
const researchSection = learningSections.find((section) => section.id === 'research')
if (researchSection?.modules.some((reference) => reference.moduleId === 'math-project' || reference.lessonIds.includes('mathematical-modeling-for-ai'))) failures.push('Research must not contain the mathematics project or mathematical modeling lesson')
if (!researchSection?.modules.some((reference) => reference.lessonIds.includes('experiment-design') && reference.lessonIds.includes('statistical-inference-and-experiments'))) failures.push('Research must include experiment design and statistical inference')
const leadershipSection = learningSections.find((section) => section.id === 'technical-leadership')
if (!leadershipSection || leadershipSection.modules.length !== 11) failures.push('Technical Leadership & Communication must be its own section with all professional practice modules')
if (learningSections.find((section) => section.id === 'software-engineering')?.modules.some((reference) => reference.moduleId === 'customer-discovery')) failures.push('Technical Leadership modules must not be included in Software Engineering')
const projectsSection = learningSections.find((section) => section.id === 'projects')
if (projectsSection?.modules.map((reference) => reference.moduleId).join(',') !== 'starter-project,developer-project,data-project,engineer-project,architecture-project,math-project,client-project') failures.push('Projects must be its own section with the starter, developer, data, engineer, architecture, math and client projects')
for (const projectModuleId of ['developer-project', 'engineer-project', 'architecture-project', 'math-project']) {
  if (learningSections.filter((section) => section.modules.some((reference) => reference.moduleId === projectModuleId)).length !== 1) failures.push(`Project module must have one section owner: ${projectModuleId}`)
}
const pythonSectionIds = new Set(getSectionLessonIds(learningSections.find((section) => section.id === 'python')!))
if ([...getSectionLessonIds(learningSections.find((section) => section.id === 'ai-foundations')!), ...getSectionLessonIds(learningSections.find((section) => section.id === 'cloud-foundations')!)].some((lessonId) => pythonSectionIds.has(lessonId) && lessonId !== 'programming-and-data-workflows')) failures.push('Python lessons must not be assigned to the Foundations sections')
if (getSectionModules('certifications').length || getSectionLessonIds(learningSections.find((section) => section.id === 'certifications')!).length) failures.push('Certifications must not count as modules or lessons')
const expectedSoftwareOrder = ['linux-cli', 'git-github', 'code-quality', 'software-design', 'http-networking', 'apis-rest', 'databases-sql', 'testing-debugging', 'error-handling', 'logging', 'docker', 'team-practice', 'software-engineering-capstone']
const softwareSectionModuleIds = learningSections.find((section) => section.id === 'software-engineering')?.modules.map((reference) => reference.moduleId) ?? []
if (softwareSectionModuleIds.join(',') !== expectedSoftwareOrder.join(',')) failures.push('Software Engineering modules must follow the 11-lesson order in CLAUDE.md')
const expectedAiOrder = ['llms', 'prompting', 'ai-apis', 'observability', 'system-design', 'scalability', 'reliability', 'distributed-systems', 'architecture-patterns', 'enterprise-integration', 'cost-optimization', 'architecture-decision-records']
const aiSectionModuleIds = learningSections.find((section) => section.id === 'ai-engineering')?.modules.map((reference) => reference.moduleId) ?? []
if (aiSectionModuleIds.slice(0, expectedAiOrder.length).join(',') !== expectedAiOrder.join(',')) failures.push('AI Engineering does not begin with model concepts and progress through retrieval, tools, agents, and evaluation')
const cloudSection = learningSections.find((section) => section.id === 'cloud-engineering')
if (cloudSection?.modules.map((reference) => reference.moduleId).join(',') !== 'azure-track,aws-track,gcp-track') failures.push('Cloud Engineering must contain provider-specific operational content, not Cloud Fundamentals')
const securitySection = learningSections.find((section) => section.id === 'security')
if (!securitySection?.modules.some((reference) => reference.lessonIds.length === securityLessonIds.length)) failures.push('Security must include the AI security lessons')
if (new Set(certifications.map((certification) => certification.id)).size !== certifications.length) failures.push('Duplicate certification IDs')
const certificationAreas = ['Cloud', 'AI', 'Security', 'Networking', 'Programming & Developer Tools']
const certificationLevels = ['Entry', 'Associate', 'Professional']
const certificationCosts = ['Free', 'Free training, paid exam', 'Paid exam']
for (const certification of certifications) {
  if (!certificationAreas.includes(certification.area)) failures.push(`Certification ${certification.id} has an unknown area`)
  if (!certificationLevels.includes(certification.level)) failures.push(`Certification ${certification.id} has an unknown level`)
  if (!certificationCosts.includes(certification.cost)) failures.push(`Certification ${certification.id} must show a cost type, not a price`)
  if (!certification.officialUrl.startsWith('https://')) failures.push(`Certification ${certification.id} needs an https official link`)
  if (!certification.lastChecked.trim()) failures.push(`Certification ${certification.id} needs a last checked date`)
  for (const link of certification.prepare.links) {
    const target = link.to.split('/').pop() ?? ''
    const resolves = link.to.startsWith('/learn/sections/') ? learningSections.some((section) => section.id === target) : lessonIds.includes(target)
    if (!resolves) failures.push(`Certification ${certification.id} links to an unknown page: ${link.to}`)
  }
}
const securitySectionLessonIds = new Set(securitySection ? getSectionLessonIds(securitySection) : [])
for (const lessonId of securitySection?.crossReferenceLessonIds ?? []) {
  if (!lessonIds.includes(lessonId) || securitySectionLessonIds.has(lessonId)) failures.push(`Security provider cross-reference must be a valid related lesson not duplicated in Security: ${lessonId}`)
}

if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Curriculum valid: ${lessons.length} lessons, ${curriculumModules.length} modules, ${curriculumStages.length} stages.`)
}
// The Learn page section totals and the dashboard total must describe the same lessons.
const sectionTotalSum = learningSections.filter((section) => section.kind === 'learning').reduce((total, section) => total + getSectionLessonIds(section).length, 0)
if (sectionTotalSum !== curriculumLessonTotal) failures.push(`Section lesson totals (${sectionTotalSum}) must add up to the curriculum total (${curriculumLessonTotal})`)
if (curriculumLessonTotal !== lessonIds.length) failures.push(`Every curriculum lesson must be in a learning section (${curriculumLessonTotal} of ${lessonIds.length})`)

// Every goal's Projects step must point at real projects in the Projects section.
const projectSectionLessonIds = new Set(learningSections.find((section) => section.id === 'projects') ? getSectionLessonIds(learningSections.find((section) => section.id === 'projects')!) : [])
for (const [goal, ids] of Object.entries(projectsByGoal)) {
  if (!ids.length) failures.push(`Goal ${goal} has no projects`)
  for (const id of ids) {
    if (!projectSectionLessonIds.has(id)) failures.push(`Goal ${goal} links to ${id}, which is not in the Projects section`)
    if (!projectPlans[id]) failures.push(`Goal ${goal} links to ${id}, which has no project plan`)
  }
}
