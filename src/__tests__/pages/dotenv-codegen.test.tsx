import { fireEvent, render, screen, within } from '@/test';
import DotenvCodegen from '../../pages/dotenv-codegen';
import { FORMATS, issues, variables } from '@/constants/dotenvCodegen';

/** Not the checked version, so a test tells which of the two is on the page. */
const LATEST = '99.0.0';

describe('/dotenv-codegen', () => {
    beforeEach(() => {
        render(<DotenvCodegen latestVersion={LATEST} />);
    });

    it('renders all six sections, with only the example run visible', () => {
        const panels = screen.getAllByRole('tabpanel', { hidden: true });
        expect(panels).toHaveLength(6);
        expect(panels.filter((panel) => !panel.hidden)).toHaveLength(1);
        expect(screen.getByRole('tab', { name: 'dotenvCodegen.nav.run' })).toHaveAttribute('aria-selected', 'true');
    });

    it('shows the latest version in the heading', () => {
        expect(screen.getByText(`${LATEST} · CLI`)).toBeInTheDocument();
    });

    it.each(variables.map((variable) => [variable.name, variable] as const))(
        'shows the source of %s beside its line in every format',
        (name, variable) => {
            const button = screen.getByRole('button', { name });
            fireEvent.click(button);

            expect(button).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getAllByRole('button', { pressed: true })).toEqual([button]);
            const panel = screen.getByRole('tabpanel', { name: 'dotenvCodegen.nav.run' });
            const snippets = [variable.source, ...FORMATS.map(({ id }) => variable.output[id])];
            for (const snippet of snippets) expect(panel.textContent).toContain(snippet);
        },
    );

    it('lists what `check` reports, with the line that caused it', () => {
        fireEvent.click(screen.getByRole('tab', { name: 'dotenvCodegen.nav.check' }));
        const panel = within(screen.getByRole('tabpanel', { name: 'dotenvCodegen.nav.check' }));

        for (const { variable, severity, line, message } of issues) {
            const row = within(panel.getByRole('rowheader', { name: variable }).closest('tr') as HTMLElement);
            expect(row.getByText(severity)).toBeInTheDocument();
            expect(row.getByText(message)).toBeInTheDocument();
            expect(row.getByText(line ?? '—')).toBeInTheDocument();
        }
    });

    it('emits the SoftwareApplication structured data and a Home → dotenv-codegen breadcrumb', () => {
        const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((node) =>
            JSON.parse(node.textContent ?? '[]'),
        );
        const software = blocks.find((block) => block['@type'] === 'SoftwareApplication');
        const breadcrumb = blocks.find((block) => block['@type'] === 'BreadcrumbList');

        expect(software).toMatchObject({ name: 'dotenv-codegen', softwareVersion: LATEST });
        expect(breadcrumb.itemListElement.map(({ name }: { name: string }) => name)).toEqual([
            'Home',
            'dotenv-codegen',
        ]);
    });
});
