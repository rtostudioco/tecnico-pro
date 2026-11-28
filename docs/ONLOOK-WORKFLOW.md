# Onlook workflow

Onlook is a visual editor for the React frontend, not a runtime dependency of Técnico Pro.

1. Open the project using Onlook's supported local-project workflow.
2. Keep the Next.js App Router structure intact.
3. Edit reusable React components and Tailwind classes rather than duplicating pages.
4. Keep business logic, database access, secrets and Dify calls in server-side files.
5. After visual edits, run `npm run typecheck` and `npm run build`.
6. Review the Git diff and commit changes to the feature branch before merging.

Anime.js is reserved for intentional UI motion. Respect `prefers-reduced-motion` and avoid continuously animating large dashboard regions.
