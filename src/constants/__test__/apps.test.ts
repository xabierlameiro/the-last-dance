import { messages } from '@/intl/translations';
import { appOf, appOfLink, apps } from '../apps';
import { menu, tools } from '../navMenu';

describe('the apps of the desktop', () => {
    it.each([
        ['/', 'home'],
        ['/blog/[category]/[slug]', 'blog'],
        ['/comments', 'terminal'],
        ['/404', 'error'],
        ['/500', 'error'],
    ])('are found by route: %s is %s', (route, app) => {
        expect(appOf(route)).toBe(app);
    });

    // With an answer, a window that nobody opened stays among the others.
    it.each(['/blog', '/blog/nextjs', '/nothing'])('do not have the route %s', (route) => {
        expect(appOf(route)).toBeUndefined();
    });

    it('are found by the links of the Dock', () => {
        const links = menu.flatMap(({ link }) => (typeof link === 'string' ? [link] : []));

        expect(links.map(appOfLink)).toEqual(['home', 'blog', 'terminal', 'bitcoin', 'legal', 'settings']);
        expect(tools.map(({ link }) => appOfLink(link))).toEqual(tools.map(({ app }) => app));
    });

    it.each(Object.values(messages))('have a name in every language', (texts) => {
        const names = Object.values(apps).map(({ nameId }) => (texts as Record<string, string>)[nameId]);

        expect(names).not.toContain(undefined);
    });
});
