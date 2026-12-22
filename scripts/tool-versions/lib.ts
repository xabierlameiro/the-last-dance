/**
 * Compares the release behind the figures of each tool page with the one on npm. A page that is behind gets one
 * open issue, not a new number: the heading reads npm by itself, but the figures need a run.
 */
export type ToolPage = { tool: string; checked: string; latest: string };

export type OpenIssue = { number: number; title: string };

export type IssueAction = { title: string; body: string; number?: number };

const majorMinor = (version: string): [number, number] => {
    const match = /^(\d+)\.(\d+)\.\d+/.exec(version);
    if (!match) throw new Error(`Not a version: "${version}"`);
    return [Number(match[1]), Number(match[2])];
};

/** @description Whether npm is ahead by a minor or a major release. Patches do not count. */
export const isBehind = (checked: string, latest: string): boolean => {
    const [checkedMajor, checkedMinor] = majorMinor(checked);
    const [latestMajor, latestMinor] = majorMinor(latest);
    return latestMajor > checkedMajor || (latestMajor === checkedMajor && latestMinor > checkedMinor);
};

const titlePrefix = (tool: string): string => `Update /${tool}: `;

/**
 * @description The issues to open, or to retitle when one is already open for that page. A page
 * whose issue is up to date gives no action, so a second run changes nothing.
 */
export const planIssues = (pages: ToolPage[], openIssues: OpenIssue[]): IssueAction[] =>
    pages
        .filter(({ checked, latest }) => isBehind(checked, latest))
        .map(({ tool, checked, latest }) => ({
            tool,
            title: `${titlePrefix(tool)}figures from ${checked}, npm has ${latest}`,
            body: `Run ${tool} ${latest} on the example of the page, then update its checked version, date and figures together.`,
        }))
        .filter(({ title }) => !openIssues.some((issue) => issue.title === title))
        .map(({ tool, title, body }) => {
            const number = openIssues.find((issue) => issue.title.startsWith(titlePrefix(tool)))?.number;
            return number === undefined ? { title, body } : { title, body, number };
        });
