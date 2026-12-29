import { useParams } from 'next/navigation';
import { fireEvent, render, screen } from '@/test';
import DocumentLink from '../DocumentLink';

/** The language of the page is what tells `Link` from a plain anchor. */
const hrefOf = (href?: string, lang = 'es') => {
    (useParams as jest.Mock).mockReturnValue({ lang });
    render(<DocumentLink href={href}>Text</DocumentLink>);
    return screen.getByText('Text').getAttribute('href');
};

describe('a link of a document', () => {
    it.each([
        ['https://xabierlameiro.com/survey?name=Ana', '/es/survey?name=Ana'],
        ['https://xabierlameiro.com/es/blog/nextjs/medir', '/es/blog/nextjs/medir'],
        ['https://xabierlameiro.com/', '/es'],
        ['/bitcoin#technical', '/es/bitcoin#technical'],
        ['/legal/cookies-policy?from=1.2', '/es/legal/cookies-policy?from=1.2'],
    ])('opens %s on the desktop, in the language of the page', (href, target) => {
        expect(hrefOf(href)).toBe(target);
    });

    it.each([
        'https://github.com/xabierlameiro',
        'https://docs.xabierlameiro.com',
        'https://xabierlameiro.com.example.org/survey',
        '//example.org/survey',
        '/xabierlameiro.com.pdf',
        '/posts/hydration-mismatch.png',
        '/api/analytics',
        '#section',
        'mailto:someone@example.org',
    ])('leaves %s as it is', (href) => {
        expect(hrefOf(href)).toBe(href);
    });

    it('keeps the rest of its attributes', () => {
        render(
            <>
                <DocumentLink href="/survey" title="Page">
                    One
                </DocumentLink>
                <DocumentLink title="Nowhere">Two</DocumentLink>
            </>,
        );

        fireEvent.mouseEnter(screen.getByText('One'));
        expect(screen.getByText('One')).toHaveAttribute('title', 'Page');
        expect(screen.getByText('Two')).toHaveAttribute('title', 'Nowhere');
    });
});
