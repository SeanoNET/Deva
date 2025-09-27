# Repository Guidelines

## Project Structure & Module Organization
- Monorepo managed by PNPM + Turborepo.
- Apps: `apps/web` (Next.js UI), `apps/cli` (Node CLI).
- Shared packages: `packages/@deva/{types,linear,ai,convex-shared,utils}` with TypeScript `src/` and built `dist/`.
- Web app uses Next.js App Router in `apps/web/app/`; UI components in `apps/web/components/`; tests in `apps/web/__tests__/` and e2e in `apps/web/e2e/`.

## Build, Test, and Development Commands
- Install: `pnpm install`
- Dev all (orchestration via Turbo): `pnpm dev`
- Dev single app: `pnpm --filter @deva/web dev` or `pnpm --filter @deva/cli dev`
- Build all: `pnpm build`
- Test all: `pnpm test`
- Lint all: `pnpm lint` • Format: `pnpm format`
- Type-check per pkg: `pnpm --filter @scope/name run type-check`
- E2E (web): `pnpm --filter @deva/web e2e` (UI mode: `e2e:ui`)

## Coding Style & Naming Conventions
- Language: TypeScript (strict mode; see `tsconfig.base.json`).
- Formatting: Prettier (`pnpm format`).
- Linting: ESLint; web extends `next/core-web-vitals` (`apps/web/.eslintrc.json`).
- Indentation: 2 spaces; 100–120 char soft wrap.
- Names: camelCase (vars/functions), PascalCase (React components/types), kebab-case for filenames except React component files may use `PascalCase.tsx`.
- Exports: prefer named exports for libraries under `packages/`.

## Testing Guidelines
- Unit tests: Jest. Place near code or in `__tests__/`. Name `*.test.ts` / `*.test.tsx`.
- Web UI tests: Testing Library + JSDOM; E2E in Playwright under `apps/web/e2e/`.
- Run focused tests: `pnpm --filter @deva/cli test` or `pnpm --filter @deva/web test`.
- Keep tests deterministic; use data-testids for complex DOM.

## Commit & Pull Request Guidelines
- Use Conventional Commits (e.g., `feat: ...`, `fix: ...`, `chore: ...`).
- PRs must include: concise description, affected workspace(s) (e.g., `apps/web`, `packages/ai`), linked issue, test plan/steps, screenshots for UI or sample CLI output, and notes on env/config changes.

## Security & Configuration
- Never commit secrets. Use `.env.local` (see `.env.local.example`).
- Relevant envs (Turbo global): `LINEAR_CLIENT_ID`, `LINEAR_CLIENT_SECRET`, `NEXT_PUBLIC_CONVEX_URL`, `CONVEX_DEPLOYMENT`.
- For Convex backend, initialize in `apps/web`: `npx convex init`.

## Agent-Specific Notes
- See `CLAUDE.md` and "Claude Code SDK.md" for agent workflows and capabilities.
