import { messages } from './translations';

/** The pages of the tools have as much text as the rest of the site together. */
const TOOLS = ['nextLeak', 'nextCoverage', 'dotenvCodegen', 'bitcoin'] as const;
export type Tool = (typeof TOOLS)[number];

const pick = (locale: string, wanted: (id: string) => boolean): Record<string, string> =>
    Object.fromEntries(Object.entries(messages[locale as keyof typeof messages]).filter(([id]) => wanted(id)));

/** The header names the page with it, and the header is outside the page. */
const isBreadcrumb = (id: string) => id.endsWith('.breadcrumb');

/**
 * The messages a page needs, in its language. Picked on the server, so that the browser downloads neither
 * the other languages nor the text of the tools.
 */
export const siteMessages = (locale: string) =>
    pick(locale, (id) => isBreadcrumb(id) || !TOOLS.some((tool) => id.startsWith(`${tool}.`)));

/** Each package links to the other two, with a text of theirs. */
const isSiblingLink = (id: string) => id.endsWith('.links.sibling');

export const toolMessages = (locale: string, tool: Tool) =>
    pick(locale, (id) => isSiblingLink(id) || id.startsWith(`${tool}.`));
