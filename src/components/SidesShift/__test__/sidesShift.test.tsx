import SidesShift from '..';
import { fireEvent, render, screen } from '@/test';

describe('SidesShift', () => {
    it('should render', () => {
        render(<SidesShift handleClick={() => undefined} label="Show posts" />);
        expect(screen.getByTestId('sides-shift')).toBeInTheDocument();
    });

    it('is a button with a name that says if its panel is open', () => {
        const toggle = jest.fn();
        render(<SidesShift handleClick={toggle} label="Show posts" expanded className="handle" />);
        const button = screen.getByRole('button', { name: 'Show posts', expanded: true });

        fireEvent.click(button);
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(button).toHaveClass('grabber', 'handle');
    });
});
