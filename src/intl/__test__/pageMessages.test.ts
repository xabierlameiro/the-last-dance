import { siteMessages, toolMessages, type Tool } from '../pageMessages';
import { messages } from '../translations';

const TOOLS: Tool[] = ['nextLeak', 'nextCoverage', 'dotenvCodegen', 'bitcoin'];

describe.each(['en', 'es', 'gl'] as const)('the messages of a page in %s', (locale) => {
    it('are all there between the site and its tools', () => {
        const all = Object.assign(siteMessages(locale), ...TOOLS.map((tool) => toolMessages(locale, tool)));

        expect(all).toEqual(messages[locale]);
    });

    it('leave the text of the tools out of the rest, but not the name the header shows', () => {
        const ids = Object.keys(siteMessages(locale));

        expect(ids.filter((id) => /^(?:nextLeak|nextCoverage|dotenvCodegen|bitcoin)\./.test(id))).toEqual(
            Object.keys(messages[locale]).filter((id) => /^(?:nextLeak|nextCoverage|dotenvCodegen|bitcoin)\.breadcrumb$/.test(id)),
        );
    });
});
