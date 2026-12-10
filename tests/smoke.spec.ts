import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { stageAssessments } from '../src/data/stageAssessments'

// The newsletter prompt appears on the second page viewed. Mark it closed for every test except its own,
// so it never sits over the page a test is checking.
test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.title.includes('newsletter prompt')) return
  await page.addInitScript(() => window.localStorage.setItem('tl-newsletter-prompt', 'closed'))
})

test('homepage exposes onboarding routes and donation link', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Your next step in tech starts with/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Start with your goal.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'I want to become a Python developer' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'I like math and research' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'I want to lead technical work' })).toBeVisible()
  await expect(page.getByText('Free to start', { exact: true })).toBeVisible()
  if (await page.getByRole('button', { name: 'Open menu' }).count()) await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('link', { name: 'Donate' })).toHaveAttribute('target', '_blank')
  await expect(page.getByRole('link', { name: 'Donate' })).toHaveAttribute('href', /buymeacoffee\.com/)
})

test('unknown URLs show useful navigation without redirecting', async ({ page }) => {
  await page.goto('/not-a-real-page')
  await expect(page).toHaveURL(/\/not-a-real-page$/)
  await expect(page.getByRole('heading', { name: "We couldn't find that page." })).toBeVisible()
  for (const label of ['Learn', 'Playground', 'About']) await expect(page.getByRole('navigation', { name: 'Suggested pages' }).getByRole('link', { name: label })).toBeVisible()
})

test('playground directory search and topic filter narrow the choices', async ({ page }) => {
  await page.goto('/playground')
  await page.getByRole('searchbox', { name: 'Search playgrounds' }).fill('embedding')
  await page.getByRole('combobox', { name: 'Filter playgrounds by topic' }).selectOption('Search')
  await expect(page.getByRole('link', { name: /Embeddings/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Python/ })).toHaveCount(0)
})

test('token playground shows real subword pieces', async ({ page }) => {
  await page.goto('/playground/tokens')
  await page.getByLabel('Write something').fill('unbelievable 2026!')
  await expect(page.getByText('un', { exact: true })).toBeVisible()
  await expect(page.getByText('bel', { exact: true })).toBeVisible()
  await expect(page.getByText('ievable', { exact: true })).toBeVisible()
  await expect(page.getByText('202', { exact: true })).toBeVisible()
  await expect(page.getByText('6', { exact: true })).toBeVisible()
})

test('embeddings playground is linked again and loads on demand', async ({ page }) => {
  await page.goto('/playground')
  await page.getByRole('link', { name: /Embeddings/ }).click()
  await expect(page).toHaveURL(/\/playground\/embeddings$/)
  await expect(page.getByRole('heading', { name: 'Can AI compare meaning?' })).toBeVisible()
})

test('retired playground routes redirect and agents require approval', async ({ page }) => {
  await page.goto('/playground/rag')
  await expect(page).toHaveURL(/\/playground$/)
  await page.goto('/playground/agents')
  await page.getByRole('button', { name: '0 free slots' }).click()
  await expect(page.getByText(/checking for 30-minute slots instead/i)).toBeVisible()
  await expect(page.getByText(/Add six 30-minute study blocks/i)).toBeVisible()
  await page.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByText(/Added: Mon 6:00 to 6:30 pm/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible()
})

test('Python playground presents browser-friendly errors', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'platform', { configurable: true, get: () => 'Win32' }))
  await page.goto('/playground/python')
  await expect(page.getByText('Press Ctrl + Enter to run')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search Python exercises' }).fill('binary')
  await page.getByRole('combobox', { name: 'Filter Python exercises by topic' }).selectOption('Algorithms')
  await expect(page.getByRole('button', { name: /Binary search/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Recursion/ })).toHaveCount(0)
  await page.addInitScript(() => Object.defineProperty(navigator, 'platform', { configurable: true, get: () => 'MacIntel' }))
  await page.reload()
  await expect(page.getByText('Press ⌘ + Enter to run')).toBeVisible()
  const code = page.getByLabel('Python code')
  await expect(code).toBeVisible()
  await code.fill('print(input("Name: "))')
  await page.getByRole('button', { name: /Run Python|Loading Python/ }).click()
  await expect(page.getByText(/Input is not interactive in this browser playground/)).toBeVisible({ timeout: 15000 })
})

test('prompt builder has four fields and copies the assembled prompt', async ({ page }) => {
  await page.goto('/playground/prompt-builder')
  await expect(page.getByLabel('Desired output')).toBeVisible()
  await page.getByRole('button', { name: 'Copy prompt' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
})

test('key lesson and certification links resolve', async ({ page }) => {
  for (const route of ['/learn/math-research-capstone', '/learn/sections/certifications']) {
    await page.goto(route)
    await expect(page).not.toHaveURL(/\/$/)
    await expect(page.locator('h1')).toBeVisible()
  }
})

test('legacy stage links redirect to their compatible section', async ({ page }) => {
  await page.goto('/learn?stage=professional-practice')
  await expect(page).toHaveURL(/\/learn\/sections\/technical-leadership$/)
  await expect(page.getByRole('heading', { name: 'Technical Leadership & Communication', level: 1 })).toBeVisible()
  await expect(page.getByText('Customer Discovery and Conversations', { exact: true })).toBeVisible()
})

test('every live section has a direct route and the old Foundations URL redirects', async ({ page }) => {
  const sections = ['ai-foundations', 'math', 'python', 'research', 'software-engineering', 'technical-leadership', 'ai-engineering', 'cloud-engineering', 'security', 'projects', 'certifications']
  for (const section of sections) {
    await page.goto(`/learn/sections/${section}`)
    await expect(page).toHaveURL(new RegExp(`/learn/sections/${section}$`))
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', '')
  }
  await page.goto('/learn/sections/foundations')
  await expect(page).toHaveURL(/\/learn\/sections\/ai-foundations$/)
  await expect(page.getByRole('heading', { name: 'AI Foundations', level: 1 })).toBeVisible()
})

test('new learners get a clear Learn-page starting point', async ({ page }) => {
  await page.goto('/learn')
  await expect(page.getByText('New here?', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Start here' }).first()).toHaveAttribute('href', '/dashboard?view=plan')
  await expect(page.getByRole('heading', { name: 'Choose a goal to get started' })).toBeVisible()
  await expect(page.getByText('Each section stands on its own. New to tech? Start with Foundations, or jump straight to what you need.', { exact: true })).toBeVisible()
  await expect(page.getByText('Looking for certifications?')).toBeVisible()
})

test('portfolio builder copy is absent from public learning pages', async ({ page }) => {
  for (const route of ['/', '/learn', '/about', '/dashboard']) {
    await page.goto(route)
    await expect(page.locator('main').first()).not.toContainText(/portfolio/i)
  }
})

test('legacy Foundations URL redirects to AI Foundations', async ({ page }) => {
  await page.goto('/learn/sections/foundations')
  await expect(page).toHaveURL(/\/learn\/sections\/ai-foundations$/)
  await expect(page.getByRole('heading', { name: 'AI Foundations', level: 1 })).toBeVisible()
})

test('certifications catalog says Tinted Learning does not issue credentials, and filters work', async ({ page }) => {
  await page.goto('/learn/sections/certifications')
  await expect(page.getByRole('heading', { name: /Credentials that count on a resume/, level: 1 })).toBeVisible()
  await expect(page.getByText('Tinted Learning does not issue these credentials.')).toBeVisible()
  await expect(page.getByText(/Showing 25 of 25/)).toBeVisible()
  await page.getByRole('button', { name: 'AI', exact: true }).click()
  await expect(page.getByText(/Showing 3 of 25/)).toBeVisible()
  await page.getByRole('button', { name: 'Free', exact: true }).click()
  await expect(page.getByText(/No credentials match|Showing 1 of 25/)).toBeVisible()
})

test('old certification detail URLs redirect to the catalog', async ({ page }) => {
  await page.goto('/learn/certification/cloud-architect')
  await expect(page).toHaveURL(/\/learn\/sections\/certifications$/)
})

test('lesson pages expose unique clean-url metadata', async ({ page }) => {
  await page.goto('/learn/what-is-ai')
  await expect(page).toHaveTitle(/What is Artificial Intelligence\? \| Tinted Learning/)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Define AI/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/learn\/what-is-ai$/)
})

test('first lesson turns learning into saved evidence', async ({ page }) => {
  await page.goto('/learn/what-is-ai')
  await expect(page.getByRole('link', { name: 'Start the 5-minute AI lesson' })).toHaveCount(0)
  const evidence = page.getByLabel('Your example')
  await expect(evidence).toBeVisible()
  await evidence.fill('My music app takes in listening history and predicts songs I may enjoy.')
  await evidence.blur()
  await expect(evidence).toHaveValue('My music app takes in listening history and predicts songs I may enjoy.')
  await expect(page.getByRole('link', { name: 'Sign in to save your progress' })).toHaveAttribute('href', /\/sign-in\?redirect_url=/)
  await expect(page.getByRole('button', { name: 'Mark lesson complete' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Next lesson' })).toBeVisible()
  await expect(page.getByText('Learning loop')).toHaveCount(0)
  const quickChecks = page.getByRole('heading', { name: 'Check your understanding' })
  const optionalReading = page.getByRole('heading', { name: 'Go deeper (optional)' })
  await expect(quickChecks).toBeVisible()
  await expect(optionalReading).toBeVisible()
  const headings = await page.locator('h2').allTextContents()
  expect(headings.indexOf('Check your understanding')).toBeLessThan(headings.indexOf('Go deeper (optional)'))
  expect(headings.slice(0, 3)).toEqual(["What you'll learn", 'The big idea', 'Why it matters'])
})

test('lesson quiz advances numbering after each answer', async ({ page }) => {
  await page.goto('/learn/what-is-ai')
  await expect(page.getByText('Question 1 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'A music app suggesting a song you may like' }).click()
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.getByText('Question 2 of 3')).toBeVisible()
  await page.getByRole('button', { name: /Using patterns learned from many faces/ }).click()
  await expect(page.getByText(/Correct\. The model learned what makes faces similar/)).toBeVisible()
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.getByText('Question 3 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Previous question' }).click()
  await expect(page.getByText('Question 2 of 3')).toBeVisible()
  await page.getByRole('button', { name: 'Retry quiz' }).click()
  await expect(page.getByText('Question 1 of 3')).toBeVisible()
})

test('section assessments open in their own view', async ({ page }) => {
  await page.goto('/learn/sections/foundations')
  await page.getByRole('link', { name: 'Foundations assessment' }).click()
  await expect(page).toHaveURL(/learn\/stage\/foundation\/test/)
  await expect(page.locator('h1', { hasText: 'Foundations assessment' })).toBeVisible()
  await expect(page.getByText('This assessment contains 5 questions.')).toBeVisible()
})

test('stage assessment shows one question at a time and passes at 80 percent', async ({ page }) => {
  await page.goto('/learn/stage/foundation/test')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
  const questions = stageAssessments.foundation.questions
  await expect(page.getByText(`This assessment contains ${questions.length} questions.`)).toBeVisible()
  for (const [index, question] of questions.entries()) {
    const answer = index === 0 ? question.options.find((option) => option !== question.answer)! : question.answer
    await page.getByRole('radio', { name: answer }).check()
    await page.getByRole('button', { name: index === questions.length - 1 ? 'Finish assessment' : 'Next question' }).click()
    if (index < questions.length - 1) await expect(page.getByText(`Question ${index + 2} of ${questions.length}`)).toBeVisible()
  }
  await expect(page.getByText('4/5')).toBeVisible()
  await expect(page.getByText('Assessment passed. Keep working through the section lessons.')).toBeVisible()
  await expect(page.getByText('Sign in to save your result between visits.').first()).toBeVisible()
})

test('authenticated learners can complete a lesson and save assessment results', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'authenticated', 'Set E2E_AUTH_STORAGE_STATE to run authenticated coverage.')

  await page.goto('/learn/what-is-ai')
  await page.getByRole('radio', { name: 'A music app suggesting a song you may like' }).check()
  await page.getByRole('radio', { name: 'Different methods can help software find patterns, make predictions, understand language, or choose useful actions' }).check()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'A music app suggesting a song you may like' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Different methods can help software find patterns, make predictions, understand language, or choose useful actions' })).toBeChecked()
  for (const label of ['Practice', 'Explain', 'Evidence']) await page.getByRole('checkbox', { name: new RegExp(label) }).check()
  await page.getByRole('button', { name: 'Mark lesson complete' }).click()

  await page.goto('/learn/stage/foundation/test')
  const foundationQuestions = stageAssessments.foundation.questions
  await page.getByRole('radio', { name: foundationQuestions[0].answer }).check()
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.reload()
  await expect(page.getByText(`Question 2 of ${foundationQuestions.length}`)).toBeVisible()

  for (let index = 1; index < foundationQuestions.length; index += 1) {
    const question = foundationQuestions[index]
    await page.getByRole('radio', { name: question.answer }).check()
    await page.getByRole('button', { name: index === foundationQuestions.length - 1 ? 'Finish assessment' : 'Next question' }).click()
  }
  await expect(page.getByText(`${foundationQuestions.length}/${foundationQuestions.length}`)).toBeVisible()
  await page.reload()
  await expect(page.getByText('Previous pass saved')).toBeVisible()
})

test('invalid lesson routes redirect without crashing', async ({ page }) => {
  await page.goto('/learn/not-a-real-lesson')
  await expect(page).toHaveURL(/\/learn$/)
  await expect(page.getByRole('heading', { name: 'Choose what you want to learn.' })).toBeVisible()
})

test('guest plan route offers free continuation', async ({ page }) => {
  await page.goto('/dashboard?section=plan&goal=python-developer')
  await expect(page.getByRole('heading', { name: 'Choose how to continue' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Continue free' })).toHaveAttribute('href', /learn\/sections\/python/)
  await expect(page.getByRole('link', { name: 'Save my plan' })).toHaveAttribute('href', /\/sign-up\?redirect_url=/)
})

test('every learning goal resolves to ordered modules, projects, and evidence', async () => {
  const [{ goalOptions, getLearningPlanContents, getPlanEvidence }, { lessons }] = await Promise.all([
    import('../src/data/learningPlans'),
    import('../src/data/curriculum'),
  ])
  const makeProfile = (goal: typeof goalOptions[number]['id'], provider: 'undecided' | 'azure' | 'aws' | 'gcp' = 'undecided') => ({
    version: 1 as const,
    goal,
    experience: 'beginner' as const,
    provider,
    objective: 'build-project' as const,
    weeklyHours: 5 as const,
  })

  for (const { id: goal } of goalOptions) {
    const contents = getLearningPlanContents(makeProfile(goal))
    expect(contents.modules.length, goal).toBeGreaterThan(0)
    expect(contents.projects.length, goal).toBeGreaterThan(0)
    expect(getPlanEvidence(goal).length, goal).toBeGreaterThan(0)
    expect(contents.modules.some((module) => module.id.endsWith('-project')), goal).toBe(false)
    expect(contents.projects.every((id) => lessons.some((lesson) => lesson.id === id)), goal).toBe(true)
  }

  const leadership = getLearningPlanContents(makeProfile('technical-leadership'))
  expect(leadership.modules.slice(0, 3).map((module) => module.id)).toEqual(['customer-discovery', 'scope-and-requirements', 'value-and-business-cases'])
  const awsCloud = getLearningPlanContents(makeProfile('cloud-engineer', 'aws'))
  expect(awsCloud.modules.some((module) => module.id === 'aws-track')).toBe(true)
})

test('guest math route selects the independent Math section', async ({ page }) => {
  await page.goto('/dashboard?section=plan&goal=ai-mathematics')
  await page.getByRole('link', { name: 'Continue free' }).click()
  await expect(page).toHaveURL(/\/learn\/sections\/math$/)
  await expect(page.getByRole('heading', { name: 'Math', level: 1 })).toBeVisible()
})

test('homepage has no horizontal overflow on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('learning sections have no horizontal overflow on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/learn')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.goto('/learn/sections/certifications')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('key public pages have no serious accessibility violations', async ({ page }) => {
  for (const route of ['/', '/learn', '/learn/sections/foundations', '/learn/sections/certifications', '/about']) {
    await page.goto(route)
    const results = await new AxeBuilder({ page }).analyze()
    const serious = results.violations.filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
    expect(serious, `${route} accessibility violations: ${serious.map((violation) => violation.id).join(', ')}`).toEqual([])
  }
})

test('representative lessons render the standard sections without generic filler', async ({ page }) => {
  const { structuredLessons } = await import('../src/data/lessons')
  const lessonIds = ['what-is-ai', 'python-basics', 'config-and-secrets', 'rag', 'ai-security', 'azure-identity-resources', 'geometry-and-trigonometry', 'godot-first-project', 'research-questions', 'professional-leadership-practicum']
  const fillerPatterns = [/Which situation best matches/, /What should you inspect first when applying/, /The important implementation detail/, /Read the example, then change one input/, /Part 1/]
  for (const lessonId of lessonIds) {
    const lesson = structuredLessons[lessonId]
    await page.goto(`/learn/${lessonId}`, { waitUntil: 'commit' })
    await expect(page.locator('article h1'), lessonId).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('Question 1 of 3'), lessonId).toBeVisible({ timeout: 20_000 })
    const headings = await page.locator('h2').allTextContents()
    const expected = ["What you'll learn", 'The big idea', 'Why it matters', ...lesson.goalSections.map((section) => section.heading), 'See it in action', ...(lesson.tryIt ? ['Try it yourself'] : []), 'Common mistakes', 'Check your understanding', 'Key takeaway', 'Go deeper (optional)']
    expect(headings.slice(0, expected.length), lessonId).toEqual(expected)
    const body = await page.locator('article').innerText()
    for (const pattern of fillerPatterns) expect(body, `${lessonId} contains ${pattern}`).not.toMatch(pattern)
  }
})

test('python playground opens the lesson starter code', async ({ page }) => {
  await page.goto('/playground/python?lesson=python-control-flow')
  await expect(page.getByLabel('Python code')).toHaveValue(/scores = \[82, 45, 67, 91, 58\]/)
})

test('unfinished sections show as coming soon while finished ones link', async ({ page }) => {
  await page.goto('/learn')
  await expect(page.getByRole('link', { name: /Software Engineering/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^AI Engineering/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Cloud Engineering/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Security/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Research/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Technical Leadership/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Projects/ }).first()).toBeVisible()
})

test('removed algorithms lesson redirects to python search and sort', async ({ page }) => {
  await page.goto('/learn/algorithms-and-data-structures')
  await expect(page).toHaveURL(/\/learn\/python-search-and-sort$/)
})

test('every revised project page shows the project sections in order, with the show-your-work parts', async ({ page }) => {
  for (const slug of ['build-a-chatbot', 'capstone-rag', 'capstone-agent', 'capstone-evaluation', 'math-research-capstone', 'automate-a-real-task', 'analyze-a-public-dataset', 'build-for-a-real-client']) {
    await page.goto(`/learn/${slug}`, { waitUntil: 'networkidle' })
    const headings = await page.locator('h2').allTextContents()
    expect(headings.slice(0, 3), slug).toEqual(['What you\'ll build', 'Before you start', 'Requirements'])
    expect(headings[3], slug).toMatch(/^Worked example:/)
    expect(headings.slice(4), slug).toEqual(['Milestones', 'Finished means', 'Show your work', 'Stretch goals', 'Common mistakes', 'Check your understanding'])
    await expect(page.getByText('Expected output', { exact: true }), slug).toBeVisible()
    await expect(page.getByText(/\d+ min reading/).first(), slug).toBeVisible()
    await expect(page.getByRole('radio'), slug).toHaveCount(20)
    await expect(page.getByRole('button', { name: 'Check answers' }), slug).toBeDisabled()
    await expect(page.getByText('A short write-up (about 300 words)'), slug).toBeVisible()
    await expect(page.getByText('A demo GIF or screen recording (under 60 seconds)'), slug).toBeVisible()
    await expect(page.getByText('Quick checks'), slug).toHaveCount(0)
    if (slug === 'build-a-chatbot') {
      const answers = page.getByRole('radio')
      await answers.nth(0).check()
      await answers.nth(4).check()
      await answers.nth(8).check()
      await answers.nth(12).check()
      await answers.nth(16).check()
      await page.getByRole('button', { name: 'Check answers' }).click()
      await expect(page.getByRole('status')).toContainText(/\d of 5 correct/)
    }
  }
})

test('the old production project URL redirects to the merged chatbot project', async ({ page }) => {
  await page.goto('/learn/chatbot-production')
  await expect(page).toHaveURL(/\/learn\/build-a-chatbot$/)
})

test('the Projects section cards show real project times and no old template lines', async ({ page }) => {
  await page.goto('/learn/sections/projects', { waitUntil: 'networkidle' })
  await expect(page.getByText('about 8 hours, plus the deploy')).toBeVisible()
  await expect(page.getByText(/How to design a complete RAG workflow/)).toHaveCount(0)
  await expect(page.getByText(/Helpful context:/)).toHaveCount(0)
})

test('footer newsletter sends only the email address to the Google Form response endpoint', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const input = page.locator('#newsletter-email')
  test.skip((await input.count()) === 0, 'Set VITE_NEWSLETTER_FORM_URL to show the newsletter form.')
  let posted = ''
  await page.route('**/formResponse**', async (route) => {
    posted = route.request().postData() ?? ''
    await route.fulfill({ status: 200, body: '' })
  })
  await input.fill('reader@example.com')
  await page.getByRole('button', { name: 'Subscribe' }).click()
  await expect(page.getByText('Thanks. You are on the list.')).toBeVisible()
  expect(new URLSearchParams(posted).get('entry.1332342356')).toBe('reader@example.com')
  expect([...new URLSearchParams(posted).keys()]).toEqual(['entry.1332342356'])
})

test('section totals are shown in hours, and no minute totals remain', async ({ page }) => {
  await page.goto('/learn/sections/projects', { waitUntil: 'networkidle' })
  await expect(page.getByText('About 3 hours total', { exact: true }).first()).toBeVisible()
  await expect(page.getByText(/\d+ min total/)).toHaveCount(0)
})

test('the Learn page links to the certifications catalog, and the old URLs redirect there', async ({ page }) => {
  await page.goto('/learn', { waitUntil: 'networkidle' })
  await expect(page.getByRole('link', { name: /Open the catalog/ })).toHaveAttribute('href', '/learn/sections/certifications')
  for (const path of ['/certifications', '/learn/certifications']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/learn\/sections\/certifications$/)
  }
})

test('the ISC2 card says the free program closed and shows the exam as paid', async ({ page }) => {
  await page.goto('/learn/sections/certifications', { waitUntil: 'networkidle' })
  await expect(page.getByText(/closed its free One Million Certified in Cybersecurity program on May 20, 2026/)).toBeVisible()
  await expect(page.getByText(/exam codes issued under it can be used until December 31, 2026/i)).toBeVisible()
})

test('the public header has no sign-up prompt', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.getByRole('button', { name: /^Sign up$/ })).toHaveCount(0)
})

test('sign-in and sign-up use dedicated pages and retain the return destination', async ({ page }) => {
  const returnQuery = 'redirect_url=%2Fdashboard%3Fview%3Dplan'
  await page.goto(`/sign-in?${returnQuery}`)
  await expect(page.getByRole('heading', { name: /sign in/i }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /sign up/i }).first()).toHaveAttribute('href', /\/sign-up.*redirect_url/)

  await page.goto(`/sign-up?${returnQuery}`)
  await expect(page.getByRole('heading', { name: /create your account|sign up/i }).first()).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Email address' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled()
  await expect(page.getByRole('link', { name: /sign in/i }).first()).toHaveAttribute('href', /\/sign-in.*redirect_url/)
})

test('development sign-up on 127.0.0.1 switches to the working localhost origin', async ({ page }) => {
  await page.goto('http://127.0.0.1:5173/sign-up?redirect_url=%2Fdashboard%3Fview%3Dplan')
  await expect(page).toHaveURL(/http:\/\/localhost:5173\/sign-up/)
  await expect(page.getByRole('textbox', { name: 'Email address' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled()
})

test('the Instagram link appears in the footer on public pages', async ({ page }) => {
  await page.goto('/about', { waitUntil: 'networkidle' })
  await expect(page.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/tintedtechnologies')
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/tintedtechnologies')
})

test('the About page shows its call to action near the top, and the statistics page links every source', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/about', { waitUntil: 'networkidle' })
  await expect(page.getByRole('link', { name: /Start with AI Foundations/ }).first()).toBeInViewport()
  await expect(page.getByRole('link', { name: /Browse all sections/ }).first()).toBeInViewport()
  await page.goto('/why-this-matters', { waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Black students')
  await expect(page.locator('a[href="https://www.pewresearch.org/internet/2026/02/24/demographic-differences-in-how-teens-use-and-view-ai/"]').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /primary data source/ })).toHaveAttribute('href', 'https://civilrightsdata.ed.gov/data')
  await expect(page.getByRole('link', { name: /Gopalan and Frankenberg/ }).first()).toHaveAttribute('href', 'https://www.advancedequity.org/briefs/a-second-look-202324crdc')
  await expect(page.getByText(/OECD|UNESCO|PISA/)).toHaveCount(0)
})

test('removed careers URLs redirect to Learn', async ({ page }) => {
  await page.goto('/careers/ai-engineer')
  await expect(page).toHaveURL(/\/learn$/)
})

test('legacy portfolio URLs redirect to Learn', async ({ page }) => {
  for (const route of ['/portfolio', '/portfolio/example', '/portfolio/share?profile=legacy', '/portfolio/cloud-deployment']) {
    await page.goto(route)
    await expect(page).toHaveURL(/\/learn$/)
  }
})

test('the newsletter prompt appears on the second page on desktop, never on phones, and never again once closed', async ({ page }, testInfo) => {
  await page.goto('/')
  test.skip((await page.locator('#newsletter-email').count()) === 0, 'Set VITE_NEWSLETTER_FORM_URL to show the newsletter form.')
  const prompt = page.getByRole('complementary', { name: 'Get new lessons when they drop' })
  await expect(prompt).toHaveCount(0)

  // Move to a second page inside the app.
  if (await page.getByRole('button', { name: 'Open menu' }).count()) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'About', exact: true }).first().click()
  await expect(page).toHaveURL(/\/about$/)

  if (testInfo.project.name === 'mobile') {
    await expect(prompt).toHaveCount(0)
    return
  }

  await expect(prompt).toBeVisible()
  await prompt.getByRole('button', { name: 'No thanks' }).click()
  await expect(prompt).toHaveCount(0)

  // It stays closed on later pages and after a reload.
  await page.getByRole('link', { name: 'Learn', exact: true }).first().click()
  await expect(prompt).toHaveCount(0)
  await page.reload()
  await page.goto('/about')
  await expect(prompt).toHaveCount(0)
})
