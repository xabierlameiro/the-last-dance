# Contributing

Thank you for your interest in contributing to this project!

## Getting started

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Make your changes
4. Run the quality gates (see below)
5. Commit using [Conventional Commits](https://www.conventionalcommits.org/)
6. Open a Pull Request

## Development setup

This project requires **Node.js 24** (pinned in `.nvmrc`).

```bash
git clone https://github.com/xabierlameiro/the-last-dance.git
cd the-last-dance
nvm use
npm install --legacy-peer-deps
npm run dev
```

## Quality gates

All must pass before submitting a PR:

```bash
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm test           # Jest unit tests
npm run build      # Next.js production build
```

## Project structure

- `src/components/` — Reusable React components (each with co-located Storybook story and Jest test)
- `src/app/` — Pages and layouts (App Router)
- `src/views/` — What each page shows
- `src/app/api/` — API routes: they read the request and choose the cache
- `src/services/` — Where the API routes get their data
- `data/` — Blog posts and content in MDX format
- `src/intl/` — Translations (English, Spanish and Galician)
- `src/hooks/` — Custom React hooks

## Coding conventions

- TypeScript strict mode — no `any`
- Every component should have its Storybook story and Jest test
- Translations must be added for the `en`, `es` and `gl` locales
- Use npm — do not mix with Yarn or pnpm

## Reporting bugs

Open a [GitHub issue](https://github.com/xabierlameiro/the-last-dance/issues) with:
- A clear title and description
- Steps to reproduce
- Expected vs actual behavior

## Questions

Feel free to open a [GitHub Discussion](https://github.com/xabierlameiro/the-last-dance/discussions) or reach out to [@xabierlameiro](https://github.com/xabierlameiro).
