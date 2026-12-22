import { author, employer, jobTitle } from '@/constants/site';

/**
 * SDD-L08/L09: the three catalogues used to live in one 300-line module that every page imported.
 * Splitting them per locale is the seam L09-T9 needs to load only the active one, and it is what
 * makes the survey copy (SDD-L08-T7) tractable — that alone is ~60 strings per language.
 */

const en = {
    'blog.categories': 'Topics',
    'blog.readtime': '{readTime, plural, one {# minute of reading time} other {# minutes of reading time}}',
    'blog.breadcrumb': 'Notes',
    'blog.tags': 'Tags',
    language: 'English',
    'home.breadcrumb': 'Code',
    'home.seo.title': `${author} | ${jobTitle} · Next.js & React`,
    'home.seo.description': `${author}, software architect at ${employer.name}. React, Next.js and TypeScript for banking and retail. Testing, security and web performance.`,
    'settings.seo.title': 'Customized language, theme and region preferences for a web application',
    'settings.seo.description':
        'Web page for user preferences settings for your experience on the web, allows you to change the language, theme and region',
    'settings.title': 'System Preferences',
    'settings.desc': `${jobTitle} · Next.js & React`,
    'settings.lang': 'Language & Region',
    'settings.langAlt': 'Language & Region Icon',
    'settings.lang.preferred': 'Preferred languages:',
    'settings.lang.description':
        'Language & Region preferences control the language you see in menus and dialogues, and the formats of date, times and currencies',
    'settings.search': 'Search',
    'settings.avatar': 'Avatar image',
    'settings.breadcrumb': 'System Preferences',
    'comments.seo.title': 'Web application comments',
    'comments.seo.description':
        'Web page for web application comments, allows users to leave comments on the content of the page',
    'comments.breadcrumb': 'Terminal',
    'legal.title': 'Legal documents',
    'legal.breadcrumb': 'Legals',
    'legal.cookies-policy': 'Cookies Policy',
    'legal.legal-notice': 'Legal Notice',
    'legal.privacy-policy': 'Privacy Policy',
    'consent.title': 'Cookies',
    // SDD-L06: the search field had no label at all; a placeholder is not one.
    'search.label': 'Search',
    // Side-panel toggles (SDD-L05): the grabbers had no accessible name.
    'blog.toggleCategories': 'Show categories and tags',
    'blog.togglePosts': 'Show posts in this category',
    // Landmark names (SDD-L05): four <nav> regions announced as an undifferentiated
    // "navigation, navigation, navigation, navigation" before these.
    'nav.social': 'Social links',
    'nav.applications': 'Applications',
    'nav.taxonomy': 'Categories and tags',
    'nav.posts': 'Posts in this category',
    'nav.legal': 'Legal documents',
    // Window controls (SDD-L05): previously hardcoded English title attributes.
    'controls.close': 'Close window',
    'controls.minimise': 'Minimise window',
    'controls.maximise': 'Maximise window',
    'consent.message':
        'This site would like to use analytics cookies to measure how it is read. They are only set if you accept. More detail in the',
    'consent.accept': 'Accept',
    'consent.reject': 'Reject',
    'legal.search-placeholder': 'Search in legals',
    'clock.label': 'Date and time',
    'weather.tooltip': 'Click above for weather and news updates',
    'countdown.caption': 'Important date',
    'starCounter.label': 'Star this repository on GitHub',
    'starCounter.tooltip': 'Come on, give me a star!',
    'starCounter.error': 'Error getting the number of stars',
    'starCounter.loading': 'Loading... stars',
    'githubStars.open': 'Repository status',
    'githubStars.repo': 'xabierlameiro/the-last-dance',
    'githubStars.tagline': 'The source of this site. Built in the open.',
    'githubStars.stars': 'stars',
    'githubStars.forks': 'forks',
    'githubStars.watchers': 'watching',
    'githubStars.issues': 'issues',
    'githubStars.updated': 'Last commit {when}',
    'githubStars.cta': 'Star on GitHub',
    'starPrompt.title': 'the-last-dance',
    'starPrompt.message': 'Was any of this useful? A star helps other people find it.',
    'starPrompt.accept': 'Star',
    'starPrompt.dismiss': 'Not now',
    'starPrompt.close': 'Dismiss',
    'viewCounter.error': 'Error getting the number of views',
    'viewCounter.loading': 'Loading... views',
    'viewCounter.tooltipAll': 'Number of total website visits from Google analytics',
    'viewCounter.tooltipPage': 'Number of page visits from Google analytics',
    'viewCounter.users.error': 'Error getting the number of users',
    'viewCounter.users.loading': 'Loading... users',
    'viewCounter.users.tooltip': 'Number of users from Google analytics',
    'cryptoPrice.error': 'Error getting the price of the Ripple coin',
    'cryptoPrice.loading': 'Loading... price',
    'cryptoPrice.tooltip': 'Ripple coin price today, percentage {todayPercentage}',
    'heating.error': 'Error getting the temperature',
    'heating.loading': 'Loading... temperature',
    'heating.tooltip': 'Temperature outside {outsideTemp}º and inside {zoneMeasuredTemp}º of my house',
    'indexedCounter.error': 'Error getting the number of indexed pages',
    'indexedCounter.loading': 'Loading... indexed pages',
    'indexedCounter.tooltip': '{num, plural, one {# page indexed in Google} other {# pages indexed in Google}}',
    'news.error': 'Error getting the news',
    'news.empty': 'No recent news',
    'news.loading': 'Loading... news',
    'weather.error': 'Error getting the weather',
    'weather.loading': 'Loading... weather',
    'weather.precipitation': 'Precipitation {precipitation}',
    'weather.humidity': 'Humidity {humidity}',
    'weather.windSpeed': 'Wind {windSpeed}',
    'countdown.years': 'years',
    'countdown.months': 'months',
    'countdown.days': 'days',
    'countdown.hours': 'hours',
    'countdown.minutes': 'minutes',
    'countdown.seconds': 'seconds',
    'settings.dark': 'Theme (Dark)',
    'settings.light': 'Theme (Light)',
    'deploymentstatus.tooltip':
        'Status : {status} The user {username} has deployed to {environment} environment at {createdAt}',
    'rendermanager.error': 'An error has occurred, we are working on it',
    // SDD-L07: three failures used to share one sentence, because the prop carrying them was a
    // boolean. They are different events and a reader can act on the difference — a bad status
    // is worth retrying, a response that no longer matches its contract is not.
    'rendermanager.error.status': 'The service answered with an error. It may work if you try again shortly',
    'rendermanager.error.shape': 'The service answered something unexpected, so this reading is not shown',
    'rendermanager.loading': 'Getting the data...',
    /*
     * SDD-L08. 404, 500 and the error boundary were hardcoded English on a trilingual site, and none
     * of them offered a way out — a visitor who hit one had the Dock and nothing else. Each pair says
     * what happened and what to do next, which is the part that was missing even in English.
     */
    'error.404.title': 'Page not found',
    'error.404.message': 'This address does not lead anywhere. It may have been renamed or removed.',
    'error.500.title': 'Server error',
    'error.500.message': 'Something broke on my side while loading this page. It is not you.',
    'error.boundary.title': 'Something went wrong',
    'error.boundary.message': 'This part of the page could not be displayed. Reloading usually fixes it.',
    'error.home': 'Go to the home page',
    /*
     * Dock labels. These were five English `alt` strings in constants/navMenu.ts — including the
     * typo 'Got to configuration page' — on icons whose only other cue is a tooltip behind
     * `@media (hover: hover)`, which never matches on a touch device.
     */
    'dock.home': 'Home',
    'dock.blog': 'Notes',
    'dock.terminal': 'Terminal',
    'dock.legal': 'Legal documents',
    'dock.settings': 'System Preferences',
    'dock.legal.short': 'Legal',
    'dock.settings.short': 'Settings',
    'dock.nextLeak': 'next-leak',
    'dock.nextCoverage': 'next-coverage',
    'dock.dotenvCodegen': 'dotenv-codegen',
    /* The folder is named after what it holds, and the two packages keep their names in every locale. */
    'dock.tools': 'Tools',
    /*
     * /next-leak. Copy only: route names, figures, retainer chains, issue rows and the verdict words
     * are CLI output and live untranslated in constants/nextLeak.ts.
     */
    'nextLeak.breadcrumb': 'next-leak',
    'nextLeak.seo.title': 'next-leak: find out whether your Next.js app leaks memory',
    'nextLeak.seo.description':
        'A CLI that measures Next.js memory leaks route by route: a verdict from the heap after forced GC and the object that retains it.',
    'nextLeak.pitch':
        'Find out whether your Next.js app actually leaks memory: how much, on which route, and whose fault it is.',
    'nextLeak.copy': 'Copy',
    'nextLeak.copied': 'Copied',
    'nextLeak.copyLabel': 'Copy the command {command}',
    'nextLeak.sections': 'Sections',
    'nextLeak.nav.overview': 'Overview',
    'nextLeak.nav.run': 'Example run',
    'nextLeak.nav.build': 'Build mode',
    'nextLeak.nav.bisect': 'Bisect',
    'nextLeak.nav.verified': 'Verified',
    'nextLeak.nav.apps': 'Real apps',
    'nextLeak.nav.limits': 'Limits',
    'nextLeak.nav.links': 'Links',
    'nextLeak.overview.title': 'What it answers',
    'nextLeak.overview.answer1':
        "You don't have a leak: the spike is transient and drains while idle. The most common case.",
    'nextLeak.overview.answer2': 'Something is filling up, not leaking: a bounded cache on its way to its ceiling.',
    'nextLeak.overview.answer3':
        'The leak is in your code or in a dependency, named down to the source file when possible.',
    'nextLeak.overview.answer4': 'It looks like framework internals, with an issue draft ready to file.',
    'nextLeak.overview.start': 'Start',
    'nextLeak.overview.startText':
        'Build your app with <code>output: "standalone"</code>, then run this from its directory:',
    'nextLeak.overview.dev':
        'Seeing it in development instead? The same measurement runs on <code>next dev</code>, with no build:',
    'nextLeak.overview.how': 'How it measures',
    'nextLeak.overview.howText': 'Each route is measured in a fresh process:',
    'nextLeak.overview.shape':
        'The verdict comes from the shape of the curve after forced GC, not from where the heap sits: 40 MB and 400 MB say nothing on their own.',
    'nextLeak.overview.verdicts': 'Verdicts',
    'nextLeak.verdict.stable':
        'No growth this run could detect. Not proof of absence: the verdict prefers missing a leak to inventing one.',
    'nextLeak.verdict.leak':
        'Retained heap keeps growing every cycle. It names the culprit when the source maps resolve it.',
    'nextLeak.verdict.saturating':
        'Every cycle grew, but by less than the one before: a bounded store running out of new keys.',
    'nextLeak.verdict.pressure':
        'Nothing is retained, but every cycle reaches the same ceiling under load: what a container is sized against, not a leak.',
    'nextLeak.verdict.inconclusive': 'The evidence does not decide. The route is measured again with twice the cycles.',
    'nextLeak.verdict.failed': 'The route errored under load: more than 1% of non-2xx responses stops the measurement.',
    'nextLeak.overview.falsePositives':
        'Across ~{routes} healthy routes on production apps (PPR, MDX, Auth.js, Sentry, i18n) it called none a leak. In its calibration set, 5 of 12 caches still filling read as a leak in short runs.',
    'nextLeak.table.route': 'Route',
    'nextLeak.table.verdict': 'Verdict',
    'nextLeak.table.slope': 'Slope',
    'nextLeak.table.heap': 'Heap',
    'nextLeak.table.retainer': 'Retainer',
    'nextLeak.run.detail': '{route} — reproduction for {issue}, fixed in Next {version}',
    'nextLeak.run.chart': 'Heap after forced GC, per cycle',
    'nextLeak.run.cycle': 'cycle {n} · {mb} MB',
    'nextLeak.run.cycles': 'Heap per cycle',
    'nextLeak.run.stableRetainer': 'Stable routes are not diffed unless you pass <code>--diff-all</code>.',
    'nextLeak.run.leakAside':
        'A healthy route gives back 20–30% of its growth. This one gives back nothing: that is the step shape.',
    'nextLeak.run.stableAside': 'The first cycle is warm-up and stays out of the verdict. After it the curve is flat.',
    'nextLeak.status':
        '{routes, plural, one {# route} other {# routes}} · {leaks, plural, one {# leak} other {# leaks}} · heap after forced GC, per cycle',
    'nextLeak.checked': 'Docs checked {date}',
    'nextLeak.build.title': 'Measure the build, not the server',
    'nextLeak.build.text':
        'A large site can run out of heap while prerendering, before any server exists to measure. This command runs your build unmodified and samples the resident memory of each static-generation worker. It needs neither a previous build nor standalone output.',
    'nextLeak.build.evidence': 'On the reproduction for {issue}, {pages, number} prerendered pages:',
    'nextLeak.build.leaking':
        'Out of heap after {first, number} and {second, number} of {pages, number} pages, in two runs.',
    'nextLeak.build.healthy': 'Finishes at {perPage} per page.',
    'nextLeak.build.fixed': 'Fixed in {version} by the same fix as {issue}. Not re-measured here yet.',
    'nextLeak.build.parent':
        "The build's own process is reported, not judged. On that reproduction it went from {from} down to {to} while the workers climbed, so adding the two would cancel the finding.",
    'nextLeak.build.attribute':
        '<code>--attribute</code> also names what the worker retains. It is opt-in and slow: the worker writes its whole heap to disk.',
    'nextLeak.bisect.title': 'Which version broke it',
    'nextLeak.bisect.text':
        'Give it a version that does not leak and one that does. It installs, builds and measures each release in between in its own copy of the app, and halves the range until one version is left. When the stable answer crosses a minor release, it goes on through the canaries in between.',
    'nextLeak.bisect.evidence': 'On the reproduction for {issue}:',
    'nextLeak.bisect.stableRow': 'Stable releases',
    'nextLeak.bisect.canaryRow': '{count, number} canaries',
    'nextLeak.bisect.commits': '{commits} commits in between',
    'nextLeak.bisect.cause':
        'One of those 16 is {link}. Reverting it in the built 16.3.0 stops the leak. <post>The whole bisect, step by step</post>.',
    'nextLeak.bisect.modes':
        '<code>--build</code> bisects the build’s peak memory instead of a route, <code>--dev</code> measures the route on <code>next dev</code>, and <code>--node-range</code> keeps the build and searches Node.js releases.',
    'nextLeak.verified.title': 'Verified against real Next.js issues',
    'nextLeak.verified.checked': 'Issue states checked {date}.',
    'nextLeak.verified.issue': 'Issue',
    'nextLeak.verified.what': 'What it is',
    'nextLeak.verified.measured': 'Measured',
    'nextLeak.verified.state': 'State',
    'nextLeak.state.fixed': 'fixed in {version}',
    'nextLeak.state.closed': 'closed',
    'nextLeak.state.open': 'open',
    'nextLeak.state.fixProposed': 'fix proposed in {link}',
    'nextLeak.verified.proof':
        'On {issue} it found the leak, {found} across {cycles} cycles. With the workaround from the thread applied ({workaround}), same app and same parameters: {after}, flat.',
    'nextLeak.verified.kept':
        'The fixed ones stay on the list on purpose: they show that the measurements matched what the fixes turned out to be.',
    'nextLeak.verified.full': 'The full table is in the project docs',
    'nextLeak.apps.title': 'Ten real apps under the {minutes} minute budget',
    'nextLeak.apps.text':
        'A run with <code>--quick</code> or <code>--ci</code> that names no routes stops starting new ones after {minutes} minutes. Routes rendered per request go first, then one static page of each kind, then the other static pages. A route that did not fit is reported as not selected, with the reason, and has no verdict. <code>--budget</code> changes the limit, and <code>--all</code> measures every route.',
    'nextLeak.apps.method':
        'Each app was built as it ships and run once with <code>--ci</code>: no config file, 4 cores, between {from} and {to}.',
    'nextLeak.apps.app': 'App',
    'nextLeak.apps.routes': 'Routes',
    'nextLeak.apps.measured': 'Measured',
    'nextLeak.apps.notSelected': 'Not selected',
    'nextLeak.apps.skipped': 'Skipped',
    'nextLeak.apps.failed': 'Failed',
    'nextLeak.apps.time': 'Time',
    'nextLeak.apps.verdicts': 'Verdicts',
    'nextLeak.apps.none':
        'lobe-chat and ai-chatbot measured nothing: no route answered 2xx without the environment and the services those apps need, and the run said so and ended in seconds.',
    'nextLeak.apps.full': 'The report of each run is in the repository',
    'nextLeak.limits.title': 'Scope and limits',
    'nextLeak.limits.supported':
        'The default command needs the App Router, <code>output: "standalone"</code>, Node 22 or later, and Linux or macOS. Pages Router builds are accepted; non-standalone builds and Windows are rejected with a clear message.',
    'nextLeak.limits.stable':
        '<code>stable</code> is not proof of absence. Run <code>--self-check</code> first: it plants a leak of 8 KB per request and proves the harness sees it where you are running.',
    'nextLeak.limits.heapCap':
        'Each measured process runs under a 512 MB heap cap, so a leak reaches a ceiling in minutes. Apps with a larger working set need <code>--max-old-space</code>.',
    'nextLeak.limits.duration':
        'A 60-route app under defaults takes hours. Narrow it with <code>--routes</code> while you iterate, or use <code>--quick</code> or <code>--ci</code>, which stop at 30 minutes.',
    'nextLeak.limits.attribution':
        'Naming the file needs a Turbopack build with server source maps, the Next 15+ default. On webpack builds findings stay unattributed; the measurement does not depend on it.',
    'nextLeak.limits.flip':
        'Borderline routes can flip between <code>stable</code> and <code>leak</code> across runs. More cycles resolve it.',
    'nextLeak.limits.environment':
        'The app runs with its real environment: routes that call external services will call them under load.',
    'nextLeak.links.repository': 'Source code, README and issues',
    'nextLeak.links.npm': 'The package on npm',
    'nextLeak.links.npmx': 'Install size, dependency tree and downloads',
    'nextLeak.links.post': 'The post that explains the method',
    'nextLeak.links.sibling': 'Another tool: which Next.js APIs does your app use?',
    'nextLeak.links.report': 'Got a wrong verdict? Open an issue',
    /*
     * next-coverage. Bucket names, finding text and file paths are data and stay in English in every
     * locale, the way the CLI prints them: they live in `src/constants/nextCoverage.ts`, not here.
     */
    'nextCoverage.breadcrumb': 'next-coverage',
    'nextCoverage.seo.title': 'next-coverage: which Next.js APIs your app uses',
    'nextCoverage.seo.description':
        'A CLI that reads a Next.js App Router project and says which framework APIs it uses, which ones would apply to it, and which it could not judge.',
    'nextCoverage.pitch':
        'See which Next.js APIs your project uses, which ones would apply to it, and why the rest were left alone.',
    'nextCoverage.copy': 'Copy',
    'nextCoverage.copied': 'Copied',
    'nextCoverage.copyLabel': 'Copy the command {command}',
    'nextCoverage.sections': 'Sections',
    'nextCoverage.nav.overview': 'Overview',
    'nextCoverage.nav.run': 'Example run',
    'nextCoverage.nav.buckets': 'The four buckets',
    'nextCoverage.nav.presets': 'Presets',
    'nextCoverage.nav.limits': 'Scope and limits',
    'nextCoverage.nav.links': 'Links',
    'nextCoverage.bucket.used': 'Used',
    'nextCoverage.bucket.used.what': 'the API is in the project',
    'nextCoverage.bucket.wouldApply': 'Would apply',
    'nextCoverage.bucket.wouldApply.what': 'the conditions for it are in the code and it is not there',
    'nextCoverage.bucket.notApplicable': 'Not applicable',
    'nextCoverage.bucket.notApplicable.what': 'ruled out, with the reason printed',
    'nextCoverage.bucket.notEvaluated': 'Not evaluated',
    'nextCoverage.bucket.notEvaluated.what': 'no judgement, broken down by why',
    'nextCoverage.overview.lead':
        'It reads an App Router project and sorts every framework API it knows into four buckets. There is no score and no percentage: <code>29 of 151</code> is not a grade, and the four counts are the answer.',
    'nextCoverage.overview.note':
        '<code>Would apply</code> is an opportunity, not a defect. This tool never says your code is wrong.',
    'nextCoverage.overview.reads':
        'It reads source files. It never builds your app, never runs it and never sends anything anywhere. If a production build happens to be sitting there, it reads that too and contrasts the two.',
    'nextCoverage.run.meta': '{seconds}s · {entries, number} entries examined',
    'nextCoverage.run.lead':
        'Run against {project} at {commit}, on Next.js {version}. Everything below is copied from that run.',
    'nextCoverage.run.findings': '{count, plural, one {The finding} other {The # findings}}',
    'nextCoverage.run.andMore': 'and {count, number} more',
    'nextCoverage.run.docs': 'Next.js documentation for this API',
    'nextCoverage.run.checkTitle': 'Checked by hand',
    'nextCoverage.run.checkMeaning':
        'Set a featured product and the hero updates at once, while the listing can serve the previous one until the <code>minutes</code> profile expires.',
    'nextCoverage.run.checkFair':
        'With <code>cacheLife("minutes")</code> that may well be deliberate. The tool reports it as an observation and so does this page.',
    'nextCoverage.run.weight': 'Client weight',
    'nextCoverage.run.modules': '{count, plural, one {# module} other {# modules}}',
    'nextCoverage.run.weightMore': 'And {count, number} more routes, all lighter than these.',
    'nextCoverage.buckets.opportunity':
        'Only one bucket asks anything of you. <code>Would apply</code> means the conditions the API needs are already in the code and the API is not: worth a look, never a bug. The palette keeps red for a genuine contradiction, and this run has none.',
    'nextCoverage.buckets.silence': 'What it refuses to judge',
    'nextCoverage.buckets.silenceLead':
        'The interesting number is the largest one: {count, number} entries it did not evaluate, broken down rather than swallowed.',
    'nextCoverage.buckets.silenceNote':
        'Abstained means the evidence was not good enough to answer either way. A tool that never abstains is guessing.',
    'nextCoverage.presets.default':
        'The default run prints what it can argue for: {count, plural, one {# finding} other {# findings}} here. Run it with no flags.',
    'nextCoverage.presets.strict':
        '<code>--strict</code> lowers the bar and adds the opt-in suggestions: {count, number} findings on the same project, same second.',
    'nextCoverage.presets.withheld':
        '{count, number} opt-in suggestions withheld by default, and the report says so on every run rather than hiding them. <code>--findings</code> prints the list; <code>--json</code> gives the whole report.',
    'nextCoverage.presets.constraints': '{count, number} documented constraints checked, none contradicted.',
    'nextCoverage.presets.same':
        'Both presets read exactly the same files. <code>--strict</code> changes what gets reported, never what gets analysed.',
    'nextCoverage.limits.reads': 'It reads files. It does not build, run, install or send anything.',
    'nextCoverage.limits.requirements': '{requirements}. Pages Router projects are out of scope.',
    'nextCoverage.limits.build':
        'Build contrast and client weight need a production build in <code>.next</code>. Without one it says so instead of guessing.',
    'nextCoverage.limits.version':
        'It is version {version}. In <code>0.x</code> the CLI output and the JSON shape can change between minors, so the run on this page carries its version and date.',
    'nextCoverage.limits.notLinter':
        'It is not a linter. It says nothing about whether your code is correct, only about which of the framework you are using.',
    'nextCoverage.links.repository': 'Source code, README and issues',
    'nextCoverage.links.npm': 'The package on npm',
    'nextCoverage.links.npmx': 'Install size, dependency tree and downloads',
    'nextCoverage.links.sibling': 'Another tool: does your app leak memory?',
    'nextCoverage.links.report': 'A bucket you disagree with? Open an issue',
    'nextCoverage.status':
        '{used, number} of {evaluated, number} evaluated APIs in use · {findings, plural, one {# finding} other {# findings}}',
    'nextCoverage.checked': 'Run with {version} on {date}',
    'dotenvCodegen.seo.title': 'dotenv-codegen: types and checks from your .env.example',
    'dotenvCodegen.seo.description':
        'A CLI that turns .env.example into TypeScript types, Zod schemas or a t3-env file, and checks that every environment has what it needs.',
    'dotenvCodegen.pitch': 'Turn your .env.example into types and schemas, and check every environment against it.',
    'dotenvCodegen.copy': 'Copy',
    'dotenvCodegen.copied': 'Copied',
    'dotenvCodegen.copyLabel': 'Copy the command {command}',
    'dotenvCodegen.sections': 'Sections',
    'dotenvCodegen.nav.overview': 'Overview',
    'dotenvCodegen.nav.run': 'Example run',
    'dotenvCodegen.nav.check': 'Check',
    'dotenvCodegen.nav.annotations': 'Annotations',
    'dotenvCodegen.nav.limits': 'Scope and limits',
    'dotenvCodegen.nav.links': 'Links',
    'dotenvCodegen.table.name': 'Name',
    'dotenvCodegen.table.type': 'Type',
    'dotenvCodegen.table.required': 'Required',
    'dotenvCodegen.table.where': 'Where',
    'dotenvCodegen.table.limits': 'Limits',
    'dotenvCodegen.table.level': 'Level',
    'dotenvCodegen.table.variable': 'Variable',
    'dotenvCodegen.table.line': 'In .env',
    'dotenvCodegen.table.message': 'Message',
    'dotenvCodegen.required.yes': 'Yes',
    'dotenvCodegen.required.no': 'No',
    'dotenvCodegen.where.server': 'Server',
    'dotenvCodegen.where.browser': 'Browser',
    'dotenvCodegen.overview.lead':
        'Everything in <code>process.env</code> is a string that may not be there. This tool reads the file where you already list your variables and writes the code that says what each one is.',
    'dotenvCodegen.overview.generate': 'Writes TypeScript types, Zod schemas, a t3-env file or a declaration file.',
    'dotenvCodegen.overview.check': 'Validates one environment, and fails when a variable is missing or wrong.',
    'dotenvCodegen.overview.diff': 'Compares several environments, such as staging and production.',
    'dotenvCodegen.overview.contract':
        'The three read the same contract: <code>env.contract.mjs</code> if you have one, or your <code>.env.example</code>.',
    'dotenvCodegen.run.source': 'In .env.example',
    'dotenvCodegen.run.output': 'What it writes for {variable}',
    'dotenvCodegen.check.lead':
        'The same variables, against a <code>.env</code> with {count, plural, one {# problem} other {# problems}}.',
    'dotenvCodegen.check.values':
        'The report names each variable and never prints its value. The lines of the file are here so you can see what was wrong.',
    'dotenvCodegen.check.exit':
        'It exits with <code>1</code>, so CI stops there. It exits with <code>2</code> when it cannot run, for example because a file is missing.',
    'dotenvCodegen.annotations.lead': 'A comment above a variable says what its example value cannot.',
    'dotenvCodegen.annotations.required': 'Whether it can be missing.',
    'dotenvCodegen.annotations.type': 'The type, when the example is not enough.',
    'dotenvCodegen.annotations.enum': 'The only values allowed.',
    'dotenvCodegen.annotations.range': 'The range of a number.',
    'dotenvCodegen.annotations.secret': 'No report includes its value.',
    'dotenvCodegen.annotations.description': 'Text for the tooltips of your editor.',
    'dotenvCodegen.annotations.fileTitle': 'Or a file of its own',
    'dotenvCodegen.annotations.file':
        'When comments are not enough, write <code>env.contract.mjs</code>. The three commands use it instead of the example.',
    'dotenvCodegen.limits.providers':
        'It never connects to your hosting provider, and it never changes your variables.',
    'dotenvCodegen.limits.dependencies':
        'It installs no dependencies. It formats the output with Prettier only if your project already has it.',
    'dotenvCodegen.limits.types':
        'Types alone check nothing while the app runs. For that, use the Zod or t3-env output, or run <code>check</code> before you deploy.',
    'dotenvCodegen.limits.requirements': '{requirements}.',
    'dotenvCodegen.limits.version':
        'It is version {version}. In <code>0.x</code> the options can change between minors, so the run on this page carries its version and date.',
    'dotenvCodegen.links.repository': 'Source code, documentation and issues',
    'dotenvCodegen.links.npm': 'The package on npm',
    'dotenvCodegen.links.npmx': 'Install size, dependency tree and downloads',
    'dotenvCodegen.links.sibling': 'Another tool: does your .env have what your app needs?',
    'dotenvCodegen.links.report': 'Something it gets wrong? Open an issue',
    'dotenvCodegen.status':
        '{variables, plural, one {# variable} other {# variables}} · {files, plural, one {# file} other {# files}} written',
    'dotenvCodegen.checked': 'Run with {version} on {date}',
    /*
     * The countdown's only explanation was a tooltip reading 'Important date'. This says at least
     * what the number is counting towards; what the date signifies is the owner's copy to write.
     */
    'countdown.label': 'Time remaining until {date}',
};

export default en;
