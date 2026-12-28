import { BsListUl } from 'react-icons/bs';
import { fireEvent, render, screen, waitFor } from '@/test';
import ToolWindow from '..';

const SECTIONS = [
    { id: 'first', labelId: 'demo.nav.first', Icon: BsListUl },
    { id: 'second', labelId: 'demo.nav.second', Icon: BsListUl },
    { id: 'third', labelId: 'demo.nav.third', Icon: BsListUl },
] as const;

const tab = (id: string) => screen.getByRole('tab', { name: `demo.nav.${id}` });

describe('ToolWindow', () => {
    beforeEach(() => {
        render(
            <ToolWindow
                name="demo"
                messages="demo"
                version="1.2.3"
                install="npx demo"
                sections={SECTIONS}
                initialSection="second"
                panels={{ first: 'one', second: 'two', third: 'three' }}
                status={['left', 'right']}
            />,
        );
    });

    it('opens on the initial section and keeps the other panels in the document', () => {
        expect(screen.getByRole('tabpanel', { name: 'demo.nav.second' })).toHaveTextContent('two');
        expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(3);
        expect(screen.getByText('1.2.3 · CLI')).toBeInTheDocument();
        expect(screen.getByText('left')).toBeInTheDocument();
        expect(screen.getByText('right')).toBeInTheDocument();
    });

    it('moves through the tabs with the keyboard, wrapping at both ends', () => {
        const press = (from: string, key: string, to: string) => {
            fireEvent.keyDown(tab(from), { key });
            expect(tab(to)).toHaveFocus();
            expect(tab(to)).toHaveAttribute('aria-selected', 'true');
            expect(tab(from)).toHaveAttribute('tabindex', '-1');
        };
        press('second', 'ArrowDown', 'third');
        press('third', 'ArrowRight', 'first');
        press('first', 'ArrowUp', 'third');
        press('third', 'Home', 'first');
        press('first', 'End', 'third');
    });

    it('copies the install command and says so', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

        fireEvent.click(screen.getByRole('button', { name: 'demo.copyLabel' }));

        expect(writeText).toHaveBeenCalledWith('npx demo');
        await waitFor(() => expect(screen.getByText('demo.copied')).toBeInTheDocument());
    });
});
