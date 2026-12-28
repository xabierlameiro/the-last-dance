import { render, screen } from '@/test';
import Dock from '../';
import { DialogProvider } from '@/context/dialog';

describe('Dock component', () => {
    it('Should render the Dock and check if blog is selected', () => {
        render(
            <DialogProvider>
                <Dock />
            </DialogProvider>,
        );
        expect(screen.getByTestId('dock')).toBeInTheDocument();
        expect(screen.getByTestId('dock').querySelector('.selected')).toBeInTheDocument();
    });

    /*
     * SDD-015: the last slot is a folder, and the tools live inside it. Seven slots of 44px are what
     * fits at 320px.
     */
    it('lists the Tools folder as the seventh app, with the tools as links in the markup', () => {
        render(
            <DialogProvider>
                <Dock />
            </DialogProvider>,
        );
        const items = screen.getByTestId('dock').querySelectorAll(':scope > ul > li');
        expect(items).toHaveLength(7);
        expect(items[6]).toHaveAttribute('data-testid', 'tools');
        expect(screen.getByRole('link', { name: 'dock.bitcoin' })).toHaveAttribute('href', '/bitcoin');
        // Rendered whether or not the panel is open: this is how a crawler reaches both pages.
        expect(screen.getByRole('link', { name: 'dock.nextLeak', hidden: true })).toHaveAttribute('href', '/next-leak');
        expect(screen.getByRole('link', { name: 'dock.nextCoverage', hidden: true })).toHaveAttribute(
            'href',
            '/next-coverage',
        );
    });

    // The short label is for touch screens only; assistive tech keeps hearing the full name.
    it('keeps the full name as the accessible name where a short label is shown', () => {
        render(
            <DialogProvider>
                <Dock />
            </DialogProvider>,
        );
        const legal = screen.getByRole('link', { name: 'dock.legal' });
        expect(legal.querySelector('[aria-hidden="true"]')).toHaveTextContent('dock.legal.short');
        expect(screen.getByRole('link', { name: 'dock.settings' })).toBeInTheDocument();
    });
});
