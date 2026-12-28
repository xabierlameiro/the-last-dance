import SEO from '..';
import { render, screen } from '@/test';

const headTag = (selector: string) => document.head.querySelector(selector);

describe('SEO', () => {
    it('writes the article data of a post', () => {
        render(<SEO meta={{ title: 'test title', noindex: true }} isBlog />);

        expect(screen.getByTestId('json-ld')).toBeInTheDocument();
        expect(headTag('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    });

    it('puts the title, the description and the canonical in the head', () => {
        render(<SEO meta={{ title: 'test title', description: 'test description' }} />);

        expect(document.title).toBe('test title');
        expect(headTag('meta[name="description"]')).toHaveAttribute('content', 'test description');
        expect(headTag('link[rel="canonical"]')).toHaveAttribute('href', process.env.NEXT_PUBLIC_DOMAIN);
    });
});
