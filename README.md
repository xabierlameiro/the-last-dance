# the-last-dance — Personal Website

My personal website and blog, built with Next.js, MDX, TypeScript, Storybook and Jest. Deployed on AWS Amplify.

[![Post-Deploy](https://github.com/xabierlameiro/the-last-dance/actions/workflows/post-deploy.yml/badge.svg)](https://github.com/xabierlameiro/the-last-dance/actions/workflows/post-deploy.yml)

## Stack

| Layer           | Choice                                               |
| --------------- | ---------------------------------------------------- |
| Framework       | Next.js 16 (App Router)                            |
| Language        | TypeScript                                           |
| Content         | MDX                                                  |
| i18n            | `en`, `es`, `gl` (rewrites + react-intl)              |
| Unit tests      | Jest + Testing Library                               |
| Component docs  | Storybook                                            |
| E2E tests       | Playwright                                           |
| Package manager | npm (`package-lock.json`)                            |
| CI/CD           | GitHub Actions + AWS Amplify                         |
| Node.js         | 24 (pinned in `.nvmrc` and `engines`)                |

## Project structure

```
data/             # Blog posts and content in MDX format
docs/             # Editorial and writing standards
e2e/              # Playwright end-to-end tests
lighthouse/       # Lighthouse report generator
public/           # Static assets, coverage reports, generated docs
scripts/          # Build and post-deploy scripts (llms.txt, posters, IndexNow, trending)
specs/            # Design and remediation specs
src/
  app/            # Pages and layouts (App Router), by language, and the API routes in app/api/
  components/     # Reusable components (with Storybook stories + Jest tests)
  constants/      # App-wide constants
  context/        # React context providers
  helpers/        # Utility functions
  hooks/          # Custom React hooks
  intl/           # i18n translations (en + es + gl)
  navigation/     # Links and routes in the language of the page
  services/       # Data of the API routes, only on the server
  types/          # Shared TypeScript types
  views/          # What each page shows
  __tests__/      # Tests for API routes and pages
styles/           # Global CSS styles
```

## Running locally

```bash
git clone https://github.com/xabierlameiro/the-last-dance.git
cd the-last-dance

# Use the correct Node.js version
nvm use

# Copy environment variables
cp .env.example .env.development

# Install dependencies
npm install --legacy-peer-deps

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`--legacy-peer-deps` is not optional. `@code-hike/mdx@0.8.3` declares
`peer react@"^16.8.3 || ^17 || ^18"`, which conflicts with the React 19 this
project runs, so a plain `npm install` fails with `ERESOLVE`. CI installs the
same way.

## Environment variables

`.env.example` lists every key. The ones that change behaviour locally:

| Variable             | Used for                                                            |
| -------------------- | ------------------------------------------------------------------- |
| `NEXT_PUBLIC_DOMAIN` | Canonical URLs and hreflang tags                                    |
| `NEXT_PUBLIC_ENV`    | Gates the Google Analytics scripts — they load only on `production` |
| `NEXT_PUBLIC_GA`     | GA4 measurement ID for the client-side gtag scripts                 |
| `ANALYTICS_*`        | Service-account credentials for the GA4 Data API (view counters)    |
| `GITHUB_TOKEN`       | Repository star counter                                             |
| `BTC_INTEL_API_*`    | Figures of `/bitcoin`; `e2e/bitcoin-api.ts` serves invented ones    |

## Scripts

| Script                      | Description                                      |
| --------------------------- | ------------------------------------------------ |
| `npm run dev`               | Start development server                         |
| `npm run build`             | Production build (runs `prebuild` → `llms.txt`)  |
| `npm start`                 | Start production server                          |
| `npm run lint`              | ESLint                                           |
| `npm run typecheck`         | `tsc --noEmit`                                   |
| `npm test`                  | Jest unit tests                                  |
| `npm run coverage`          | Jest with coverage, written to `public/coverage` |
| `npm run test:e2e`          | Playwright end-to-end tests                      |
| `npm run storybook`         | Start Storybook dev server on port 6006          |
| `npm run jsdoc`             | Generate API docs into `public/docs`             |
| `npm run posters`           | Regenerate the blog og:image posters             |
| `npm run lighthouse-report` | Lighthouse report for every sitemap URL          |
| `npm run trending`          | Trending-content radar                           |
| `npm run prettier`          | Format the repository                            |

## CI/CD

| Workflow             | Trigger                  | What it does                                                                                |
| -------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `post-deploy.yml`    | after `Deploy` succeeds  | Opens the newest post, pings IndexNow (Bing) and notifies the indexability guard            |
| `trending-radar.yml` | Mondays 07:00 UTC        | Opens an issue with data-driven post briefs; never publishes content itself                 |
| `pre-deploy.yml`     | PRs and push to `master` | Lint, typecheck, `npm audit`, unit + e2e tests on every PR; version bump after merge        |
| `next-leak.yml`      | PRs and push to `master` | Per-route memory check with next-leak; comments the result on the PR (not a required check) |

Production deploys to [AWS Amplify](https://aws.amazon.com/amplify/) on every push to `master`, from `deploy.yml`.

## License

[MIT](./LICENSE.txt)
