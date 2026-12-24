# Visual baseline

A committed screenshot of every screen that renders, in every locale, so that a change meant to
leave the site looking identical can prove it did. A pixel difference fails the build.

## Running it

```bash
npx playwright test --project=visual-locale --project=visual-dark --project=visual-mobile
```

Baselines are **captured in CI, not on a laptop**: run the `visual-baseline` workflow
(`workflow_dispatch`), download its artifact and commit it. Font rasterisation differs between
macOS and the Linux runner, so a locally captured baseline can never match what CI compares. The
snapshot path carries the platform, so a local run writes beside the committed Linux files rather
than over them — and then fails, because no local baseline exists. That is intended.

## The three projects

Each sweeps one axis across every screen. The axes are not multiplied by each other: a Spanish
dark-mode 404 fails for the same reason its English sibling does.

| Project | Axis | Screens | Captures |
| --- | --- | --- | --- |
| `visual-locale` | `en`, `es`, `gl` — light, 1280×720 | 13 | 39 |
| `visual-dark` | dark theme — `en`, 1280×720 | 13 | 13 |
| `visual-mobile` | 375×812 — `en`, light | 13 | 13 |

**65 captures**, plus 6 redirect assertions.

The mobile width is 375 because nearly every `@media` rule in `src/**` is `max-width`, the
narrowest but one at 420; 375 enters all of them except the 359 of the smallest phones, which
`e2e/routes.test.ts` and `e2e/bitcoin.test.ts` cover. The `min-width` queries, 768, 769 and 1024,
are already entered by the 1280 desktop captures.

## What is faked, and why

A capture must depend on committed inputs alone. Six controls, in `support.ts` unless
noted:

- **The clock is frozen** at `2026-01-15T10:30:00Z`, installed before `goto`. The header renders
  the wall clock on every screen, server-rendered first and replaced on hydration, so each capture
  waits for the pinned time to appear rather than for a delay to elapse.
- **The API is served from `fixtures/`** — one JSON per route under `src/pages/api` that a screen
  reads. The header alone pulls six of them, so this applies to every screen, not just the home
  page. An API call with no fixture is aborted rather than allowed through: a widget visibly broken
  in the diff is better than a screenshot that was only green on the day it was taken.
- **Third-party scripts are blocked** at the route layer: Google Tag Manager, Analytics and
  AdSense.
- **The browser timezone is UTC**, so the clock formats the same everywhere.
- **The server's date for the home is pinned** to the same instant, through `EXPERIENCE_NOW` in
  `playwright.config.ts`. The years of experience are computed on the server and grow every month.
- **The tool versions are pinned** to the checked ones, through `PIN_TOOL_VERSIONS` in the same file.
  The pages of the tools otherwise read the latest release from npm.

## Declared exclusions

Nothing is masked today. These are the screens and states the baseline deliberately does not
cover, recorded because an unrecorded gap is indistinguishable from an oversight.

- **The cookie banner.** `localStorage` is seeded with `cookie-consent: denied` before the page
  loads, so captures show the site as a returning visitor sees it, and no analytics script loads.
  The banner's own behaviour is covered by `e2e/cookie-consent.test.ts`.
- **`/blog` and `/blog/<category>`.** Neither renders: both redirect to the newest post. Capturing them would follow the redirect
  and pin whichever post is newest, so publishing would move two baselines in three locales. They
  are covered by a redirect assertion that matches the destination's *shape*.
- **Interactive states.** A capture records a screen as it loads. `Dialog`, `Tooltip`,
  `Notification`, `StarPrompt`, `Dock`, `SearchInput` and `CountDown` all have an open/closed or
  shown/hidden state that no baseline here exercises.

## Changing a baseline

Re-capture in the same commit that changes the screen, and say in the commit body which screens
changed and why. Refreshing a baseline to clear a failure whose cause has not been identified
disables the gate rather than satisfying it.

If a region ever has to be masked, record the mask and its justification in this file. A masked
region is a region no change can be measured against.

## Pinned constants

In `targets.ts`, never derived from "the newest post":

| Constant | Value |
| --- | --- |
| Post | `make-a-views-counter` — renders Code Hike, exists in all three locales |
| Category | `nextjs` (`generateStaticParams` lowercases the front matter's `Nextjs`) |
| Tag | `node` |
| Legal slug | `privacy-policy` |

The post's slug is **translated per locale**, so a post target is three URLs, not one. If the
pinned post is deleted the suite fails on a 404, loudly, rather than quietly capturing a different
page.
