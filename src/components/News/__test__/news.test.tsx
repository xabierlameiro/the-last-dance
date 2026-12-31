import News from '..';
import { render, screen } from '@/test';
import useNews from '@/hooks/useNews';

jest.mock('@/hooks/useNews');

const answer = (value: Partial<ReturnType<typeof useNews>>) =>
    jest.mocked(useNews).mockReturnValue({ data: undefined, error: undefined, loading: false, ...value });

describe('News', () => {
    it('should list the news of the city', () => {
        answer({ data: { news: [{ link: 'https://a', title: 'One', published: '', description: '' }] } });
        render(<News city="limerick" />);

        expect(useNews).toHaveBeenCalledWith('limerick');
        expect(screen.getByTestId('news')).toHaveTextContent('One');
    });

    it('should show an error when the city has none', () => {
        answer({ error: new Error('down') });
        render(<News city="limerick" />);

        expect(screen.getByTestId('error')).toBeInTheDocument();
    });
});
