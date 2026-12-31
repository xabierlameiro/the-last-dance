import Weather from '..';
import { render, screen } from '@/test';
import userEvent from '@testing-library/user-event';

describe('Weather', () => {
    it('should render', () => {
        render(<Weather open />);
        expect(screen.getByTestId('weather')).toBeInTheDocument();
    });

    /**
     * Closed, the panel is parked off-screen by a transform, which hides it from the eye and from
     * nothing else: its news links stayed in the tab order and in the accessibility tree, so a
     * keyboard user tabbed through 28 links they could not see.
     */
    it('should take a closed panel out of the tab order and the accessibility tree', () => {
        render(<Weather />);
        expect(screen.getByTestId('weather')).toHaveAttribute('inert');
    });

    it('should leave an open panel interactive', () => {
        render(<Weather open />);
        expect(screen.getByTestId('weather')).not.toHaveAttribute('inert');
    });

    it('should close from its button', async () => {
        const handleClose = jest.fn();
        render(<Weather open handleClose={handleClose} />);
        await userEvent.click(screen.getByRole('button', { name: 'controls.close' }));
        expect(handleClose).toHaveBeenCalledTimes(1);
    });
});
