import LangeSelect from '..';
import { inWindow, render, screen } from '@/test';

describe('LangeSelect', () => {
    it('should render the lang select', () => {
        render(inWindow('settings', <LangeSelect />));
        expect(screen.getByTestId('lang-select')).toBeInTheDocument();
    });
});
