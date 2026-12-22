import { fireEvent, render, screen, waitFor, within } from '@/test';
import NextLeak from '../../pages/next-leak';
import { nextLeak, VERDICTS } from '@/constants/nextLeak';

/** Not the checked version, so a test tells which of the two is on the page. */
const LATEST = '99.0.0';

describe('/next-leak', () => {
    /*
     * The page exists to be read by crawlers and AI assistants, which do not click tabs. Every section
     * has to be in the rendered HTML, with the inactive ones `hidden` rather than not rendered.
     */
    it('renders all eight sections, with only the example run visible', () => {
        render(<NextLeak latestVersion={LATEST} />);

        const panels = screen.getAllByRole('tabpanel', { hidden: true });
        expect(panels).toHaveLength(8);
        expect(panels.filter((panel) => !panel.hidden)).toHaveLength(1);
        expect(screen.getByRole('tab', { name: 'nextLeak.nav.run' })).toHaveAttribute('aria-selected', 'true');
    });

    it('carries the install command, every verdict word and every verified issue', () => {
        const { container } = render(<NextLeak latestVersion={LATEST} />);
        const text = container.textContent ?? '';

        expect(screen.getByText(nextLeak.install)).toBeInTheDocument();
        VERDICTS.forEach((verdict) => expect(text).toContain(verdict));
        nextLeak.issues.forEach(({ issue }) => expect(text).toContain(`#${issue}`));
    });

    it('carries the ten real apps with the figures of each run', () => {
        render(<NextLeak latestVersion={LATEST} />);
        fireEvent.click(screen.getByRole('tab', { name: 'nextLeak.nav.apps' }));
        const apps = screen.getByRole('tabpanel', { name: 'nextLeak.nav.apps' });

        expect(nextLeak.realApps.rows).toHaveLength(10);
        nextLeak.realApps.rows.forEach(({ app, seconds }) => {
            const row = within(apps).getByRole('rowheader', { name: app }).closest('tr');
            expect(row).toHaveTextContent(`${seconds} s`);
        });
    });

    it('carries the bisect command, its two ranges and the dev command', () => {
        const { container } = render(<NextLeak latestVersion={LATEST} />);
        const text = container.textContent ?? '';
        const { command, stable, canary } = nextLeak.bisect;

        expect(text).toContain(command);
        expect(text).toContain(`${stable.lastGood} → ${stable.firstBad}`);
        expect(text).toContain(`${canary.lastGood} → ${canary.firstBad}`);
        expect(text).toContain(nextLeak.devCommand);
    });

    it('emits the SoftwareApplication structured data and a Home → next-leak breadcrumb', () => {
        render(<NextLeak latestVersion={LATEST} />);

        const payload = JSON.parse(screen.getByTestId('page-jsonld').innerHTML);
        const [software, breadcrumb] = payload;
        expect(software['@type']).toBe('SoftwareApplication');
        expect(software.softwareVersion).toBe(LATEST);
        expect(breadcrumb['@type']).toBe('BreadcrumbList');
        expect(breadcrumb.itemListElement.map(({ name }: { name: string }) => name)).toEqual(['Home', 'next-leak']);
    });

    it('switches sections by click and by arrow key', () => {
        render(<NextLeak latestVersion={LATEST} />);

        fireEvent.click(screen.getByRole('tab', { name: 'nextLeak.nav.limits' }));
        expect(screen.getByRole('tabpanel', { name: 'nextLeak.nav.limits' })).toBeVisible();

        fireEvent.keyDown(screen.getByRole('tab', { name: 'nextLeak.nav.limits' }), { key: 'ArrowDown' });
        const links = screen.getByRole('tab', { name: 'nextLeak.nav.links' });
        expect(links).toHaveAttribute('aria-selected', 'true');
        expect(links).toHaveFocus();

        // Wraps around from the last section to the first.
        fireEvent.keyDown(links, { key: 'ArrowRight' });
        expect(screen.getByRole('tab', { name: 'nextLeak.nav.overview' })).toHaveAttribute('aria-selected', 'true');
    });

    it('shows the retainer chain for the leaking route and the --diff-all note for a stable one', () => {
        render(<NextLeak latestVersion={LATEST} />);
        const run = screen.getByRole('tabpanel', { name: 'nextLeak.nav.run' });
        const [leaking, stable] = nextLeak.exampleRun.routes;

        expect(within(run).getByText(leaking.retainer as string)).toBeInTheDocument();

        fireEvent.click(within(run).getAllByRole('button', { pressed: false })[0]);
        expect(within(run).getByRole('button', { pressed: true })).toHaveTextContent(stable.route);
        expect(within(run).getByText('nextLeak.run.stableRetainer')).toBeInTheDocument();
    });

    it('copies the install command', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });
        render(<NextLeak latestVersion={LATEST} />);

        fireEvent.click(screen.getByRole('button', { name: 'nextLeak.copyLabel' }));

        expect(writeText).toHaveBeenCalledWith(nextLeak.install);
        await waitFor(() => expect(screen.getByText('nextLeak.copied')).toBeInTheDocument());
    });
});
