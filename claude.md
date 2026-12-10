Plan: Accuracy And Learning UX
I’ve mapped the requested changes and verified several source facts. The plan is to make one focused change at a time, check it in the browser before moving on, run locally on port 5173, and not deploy.

Correct source-backed content in WhyThisMattersPage.tsx, preserving the 10-section structure. Pew confirms the 2018 sample of 743 teens and the 17% overall / 25% Black teen figures. The 2026 report confirms the survey dates, September 25 to October 9, 2025. The exact denominators and wording for the chatbot figures will be checked against the report before editing. Credit OCR as the primary CRDC source and AdvancED as secondary analysis. The official 2023–24 CRDC page on ed.gov is confirmed. Keep the Gopalan and Frankenberg line only if its wording accurately reflects the linked AdvancED brief.

Fix routing and the homepage in App.tsx and HomePage.tsx: add a useful 404 with Learn, Playground, and About links; preserve verified legacy redirects; broaden the headline and keep “Choose a route.” Check the unknown path and existing redirects in the browser.

Add a visible learning path in LearnPage.tsx using existing plan and progress data. Link “Start here” to the Dashboard’s plan flow and show completed lessons along the path. Do not create plans or mark lessons complete on a personal account.

Improve playground and portfolio workflows in PythonPage.tsx, PlaygroundPage.tsx, and PortfolioPage.tsx: add search and topic filters, separate the irreversible resume-clear action from Save with an explicit confirmation, and reuse or extend the existing portfolio example rather than duplicating it. Verify the keyboard shortcut hint on both platform branches.

Check footer, legal copy, and version in Footer.tsx, PrivacyPage.tsx, TermsPage.tsx, and package.json. Make analytics settings accessible from the footer and verify feedback availability. Compare the Privacy effective date with publication evidence, report the recommended date, and leave it unchanged until you confirm. Target version 1.10.0 for the added features, checking the footer’s version source for consistency.

Verify and report: browser-check each focused change before continuing; run the available build, curriculum, lesson, and Playwright checks; check redirects and changed-file unused code; do not deploy. Report file changes, verification gaps, test outcomes, version, and a draft commit message.

Constraints and gaps

No CLAUDE.md exists in the workspace. You authorized proceeding without it; I’ll follow your written rules and won’t claim to have read its deployment checklist.
No .env* file or disposable Clerk test-account state was found in the initial review. The app needs a Clerk publishable key to render normally. If an isolated test account/state is unavailable, progress and portfolio persistence tests will be marked not tested, with safe test steps provided. No personal account data will be changed.
The unused-code search has no configured script in the repo. I’ll use an available analyzer or a focused import audit and remove packages only when confirmed unused.
The Privacy effective date and legal accuracy remain subject to evidence review; the date will not be changed without your confirmation.