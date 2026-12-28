// Weekly, from .github/workflows/tool-versions.yml. `--dry-run` prints the actions and changes nothing.
import { execFileSync } from 'node:child_process';
import { dotenvCodegen } from '../../src/constants/dotenvCodegen.ts';
import { nextCoverage } from '../../src/constants/nextCoverage.ts';
import { nextLeak } from '../../src/constants/nextLeak.ts';
import { planIssues } from './lib.ts';
import type { OpenIssue } from './lib.ts';

const run = (command: string, args: string[]): string => execFileSync(command, args, { encoding: 'utf8' }).trim();

const pages = [
    { tool: 'next-leak', checked: nextLeak.checkedVersion },
    { tool: 'next-coverage', checked: nextCoverage.checkedVersion },
    { tool: 'dotenv-codegen', checked: dotenvCodegen.checkedVersion },
].map((page) => ({ ...page, latest: run('npm', ['view', page.tool, 'version']) }));

for (const { tool, checked, latest } of pages)
    console.log(`[tool-versions] ${tool}: figures ${checked}, npm ${latest}`);

const dryRun = process.argv.includes('--dry-run');
const openIssues: OpenIssue[] = dryRun
    ? []
    : JSON.parse(run('gh', ['issue', 'list', '--state', 'open', '--limit', '200', '--json', 'number,title']));

for (const { title, body, number } of planIssues(pages, openIssues)) {
    const target = number === undefined ? ['create'] : ['edit', String(number)];
    console.log(`[tool-versions] ${target.join(' ')}: ${title}`);
    if (!dryRun) run('gh', ['issue', ...target, '--title', title, '--body', body]);
}
