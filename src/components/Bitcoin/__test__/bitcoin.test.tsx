import { act } from 'react';
import { IntlProvider } from 'react-intl';
import { fireEvent, render, screen, within } from '@/test';
import { DialogProvider } from '@/context/dialog';
import fixture from '../../../../e2e/visual/fixtures/bitcoin.json';
import { messages } from '../../../intl/translations';
import { bitcoinSnapshotSchema, type BitcoinSnapshot } from '../../../types/bitcoin';
import Bitcoin from '..';

// The figures and their messages are what is under test.
jest.mock('react-intl', () => jest.requireActual('react-intl'));

const parse = (document: unknown) => bitcoinSnapshotSchema.parse(document);
const full = parse(fixture);

const open = (snapshot: BitcoinSnapshot | null = full, late = false, locale: 'en' | 'es' = 'en') =>
    render(
        <IntlProvider locale={locale} messages={messages[locale]}>
            <DialogProvider>
                <Bitcoin snapshot={snapshot} late={late} />
            </DialogProvider>
        </IntlProvider>,
    );

const goTo = (hash: string) => {
    act(() => {
        window.location.hash = hash;
        window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
};
const panel = (slug: string) => {
    const found = document.getElementById(`panel-${slug}`);
    if (!found) throw new Error(`There is no panel ${slug}`);
    return found;
};
const visiblePanels = () => [...document.querySelectorAll('[id^="panel-"]:not([hidden])')].map(({ id }) => id);

describe('the Bitcoin window', () => {
    beforeEach(() => {
        window.location.hash = '';
    });

    it('has every detail in the markup and shows the first', () => {
        open();

        expect(document.querySelectorAll('[id^="panel-"]')).toHaveLength(12);
        expect(visiblePanels()).toEqual(['panel-bitcoin']);
        // Only the detail on screen draws.
        expect(screen.getAllByRole('slider', { hidden: true })).toHaveLength(1);
    });

    it('lists the price and the seven signals with their verdicts', () => {
        open();
        const list = screen.getByRole('navigation', { name: 'Bitcoin and its signals' });

        expect(within(list).getAllByRole('link')).toHaveLength(12);
        expect(within(list).getByRole('link', { name: /^ETF flows.*−26 BTC.*bearish$/ })).toHaveAttribute(
            'href',
            '#etf-flows',
        );
        expect(within(list).getByRole('link', { name: /^Bitcoin/ })).toHaveAttribute('aria-current', 'true');
    });

    it('opens the detail the address asks for, and the first for one it does not know', () => {
        open();

        goTo('#mvrv');
        expect(visiblePanels()).toEqual(['panel-mvrv']);
        expect(screen.getByRole('link', { name: /^MVRV/ })).toHaveAttribute('aria-current', 'true');

        goTo('#nothing-here');
        expect(visiblePanels()).toEqual(['panel-bitcoin']);
    });

    it('never turns a missing signal into a neutral one', () => {
        open();
        goTo('#exchange-flow');

        expect(screen.getByRole('link', { name: /^Exchange flow/ })).toHaveTextContent(/—no data$/);
        expect(panel('exchange-flow')).toHaveTextContent(
            'The source published an impossible value. The signal has no verdict and its weight leaves the total.',
        );
        expect(panel('bitcoin')).toHaveTextContent('6 of 7 signals had data');
        expect(panel('bitcoin')).toHaveTextContent('No data 15');
    });

    it('tells an estimated holding from a published one', () => {
        open();
        const row = within(panel('etf-flows')).getByRole('row', { name: /^FBTC/, hidden: true });

        expect(row).toHaveTextContent('180,000 *');
        expect(panel('etf-flows')).toHaveTextContent('* Estimated from the net assets');
    });

    it('judges the dollar by its move and shows its level', () => {
        open();

        expect(panel('dollar-index').querySelector('strong')).toHaveTextContent('98.46');
        expect(panel('dollar-index')).toHaveTextContent(/The last one: −\d/);
    });

    it('says that the model does not beat a naive guess', () => {
        open();

        expect(panel('outlook')).toHaveTextContent('has not beaten a naive guess at any horizon');
    });

    it('says why there is no track record', () => {
        const record = { status: 'unavailable', reason: 'read_failed' } as const;
        open({ ...full, prediction: { ...full.prediction, record } });

        expect(panel('outlook')).toHaveTextContent(
            'There is no track record to compare it with. It could not be read.',
        );
    });

    it('dates a balance that is older than the others', () => {
        const [first, ...rest] = full.institutional.funds;
        const holdings = { ...first!.holdings, observed_at: '2026-12-15' } as typeof first.holdings;
        open({ ...full, institutional: { ...full.institutional, funds: [{ ...first!, holdings }, ...rest] } });

        expect(within(panel('etf-flows')).getByText('(Dec 15)')).toBeInTheDocument();
        expect(within(panel('etf-flows')).getAllByText(/^\(Dec/)).toHaveLength(1);
    });

    it('credits the rates behind the dollar index, which the API computes', () => {
        open();

        expect(panel('dollar-index')).toHaveTextContent('European Central Bank');
        expect(panel('sources')).toHaveTextContent('European Central Bank');
    });

    it('shows that there is not enough data instead of a verdict', () => {
        const confluence = { ...full.confluence, direction: null, conviction_pct: 0 };
        const latest = { ...full.prediction.latest, contradicts_confluence: true } as typeof full.prediction.latest;
        open({ ...full, confluence, prediction: { ...full.prediction, latest } });

        expect(panel('bitcoin')).toHaveTextContent('Not enough data for a verdict 6 of 7 signals had data');
        expect(panel('bitcoin')).not.toHaveTextContent(/Verdict:|conviction/);
        expect(panel('bitcoin')).toHaveTextContent('No data 15');
        expect(panel('outlook')).not.toHaveTextContent('point the other way');
    });

    it('says that a figure is too old', () => {
        const record = { status: 'unavailable', reason: 'stale' } as const;
        open(parse({ ...fixture, prediction: { ...fixture.prediction, record } }), false, 'es');

        expect(panel('outlook')).toHaveTextContent('El último dato es demasiado antiguo.');
    });

    it.each(['ema', 'sma'])('reads the averages of the hash rate named %s', (kind) => {
        const { hash_rate_ema_30d, hash_rate_ema_60d, ...rest } = fixture.onchain;
        const onchain = {
            ...rest,
            [`hash_rate_${kind}_30d`]: { ...hash_rate_ema_30d, value: 900 },
            [`hash_rate_${kind}_60d`]: { ...hash_rate_ema_60d, value: 800 },
        };
        open(parse({ ...fixture, onchain }));

        expect(within(panel('network')).getByRole('row', { name: /^Hash ribbon/, hidden: true })).toHaveTextContent(
            '30d over 60d',
        );
    });

    it('refuses a snapshot without a pair of averages', () => {
        const { hash_rate_ema_60d, ...onchain } = fixture.onchain;
        const mixed = { ...onchain, hash_rate_sma_60d: hash_rate_ema_60d };

        expect(bitcoinSnapshotSchema.safeParse({ ...fixture, onchain: mixed }).success).toBe(false);
    });

    it('shows the notice of a source and links its licence', () => {
        const notice = 'An invented notice.';
        const license_url = 'https://example.com/licence';
        const sources = fixture.sources.map((source) =>
            source.id === 'binance' ? { ...source, notice, license_url } : source,
        );
        open(parse({ ...fixture, sources }));

        const row = within(panel('sources')).getByRole('row', { name: /^Binance/, hidden: true });
        expect(row).toHaveTextContent(notice);
        expect(within(row).getByRole('link', { name: 'CC BY-NC-SA 4.0', hidden: true })).toHaveAttribute(
            'href',
            license_url,
        );
    });

    it('does not link a licence whose address is not of the web', () => {
        const sources = fixture.sources.map((source) => ({ ...source, license_url: 'javascript:alert(1)' }));
        open(parse({ ...fixture, sources }));

        expect(within(panel('sources')).queryByRole('link', { name: /^CC/, hidden: true })).not.toBeInTheDocument();
    });

    it('credits the source of Fear & Greed under the figures', () => {
        open();

        expect(within(panel('bitcoin')).getByRole('link', { name: 'alternative.me' })).toBeInTheDocument();
    });

    it('credits where the headlines were found', () => {
        open();

        expect(within(panel('bitcoin')).getByRole('link', { name: 'The GDELT Project' })).toHaveAttribute(
            'href',
            'https://www.gdeltproject.org',
        );
    });

    it('leaves out a headline without a source', () => {
        const [first, second, ...rest] = fixture.news.headlines;
        const headlines = [{ ...first!, source: undefined }, { ...second!, source: null }, ...rest];
        open(parse({ ...fixture, news: { ...fixture.news, headlines } }));

        expect(screen.queryByRole('link', { name: first!.title })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: second!.title })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: rest[0]!.title })).toBeInTheDocument();
    });

    it('has no headlines section when there is none to show', () => {
        const headlines = fixture.news.headlines.map((headline) => ({ ...headline, source: undefined }));
        open(parse({ ...fixture, news: { ...fixture.news, headlines } }));

        expect(screen.queryByRole('heading', { name: 'Headlines', hidden: true })).not.toBeInTheDocument();
        expect(panel('bitcoin')).not.toHaveTextContent('GDELT');
    });

    it('credits only the sources of the figures it shows', () => {
        const unused = { id: 'unused', name: 'Unused', url: null, license: null };
        open({ ...full, sources: [...full.sources, unused] });

        expect(panel('sources')).toHaveTextContent('cryptoetf.today');
        expect(panel('sources')).not.toHaveTextContent('Unused');
    });

    it('warns about late data only when told', () => {
        const { unmount } = open();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        unmount();

        open(full, true);
        expect(screen.getByRole('status')).toHaveTextContent(/^Fresh data has not arrived since Dec 22, 15:00 UTC/);
    });

    it('says so when there is no reading at all', () => {
        open(null);

        expect(screen.getByRole('dialog', { name: 'Bitcoin' })).toHaveTextContent('No reading yet');
    });

    it('is in the language of the page', () => {
        open(full, false, 'es');

        expect(screen.getByRole('link', { name: /^Flujos de ETF.*bajista$/ })).toBeInTheDocument();
        expect(panel('bitcoin')).toHaveTextContent('Veredicto: neutral');
    });

    it('moves through the list with the arrows', () => {
        window.matchMedia = jest.fn().mockReturnValue({ matches: false });
        open();
        const rows = screen.getAllByRole('link').filter((link) => link.closest('nav'));

        rows[0]!.focus();
        fireEvent.keyDown(rows[0]!, { key: 'ArrowDown' });
        expect(rows[1]).toHaveFocus();
        fireEvent.keyDown(rows[1]!, { key: 'Home' });
        fireEvent.keyDown(rows[0]!, { key: 'ArrowUp' });
        expect(rows.at(-1)).toHaveFocus();
    });
});

describe('the chart', () => {
    beforeEach(() => {
        window.location.hash = '';
    });

    it('starts at three months and changes range', () => {
        open();
        const days = () => Number(screen.getByRole('slider').getAttribute('aria-valuemax')) + 1;

        expect(screen.getByRole('button', { name: '3M' })).toHaveAttribute('aria-pressed', 'true');
        expect(days()).toBe(91);

        fireEvent.click(screen.getByRole('button', { name: '1W' }));
        expect(days()).toBe(8);
        expect(panel('bitcoin')).toHaveTextContent(/[+−][\d.]+% in a week/);
    });

    it('reads a day with the arrows', () => {
        open();
        const chart = screen.getByRole('slider', { name: 'Bitcoin. BTC / USD' });
        const last = chart.getAttribute('aria-valuetext');

        fireEvent.keyDown(chart, { key: 'ArrowLeft' });
        const previous = String(chart.getAttribute('aria-valuetext'));
        expect(previous).not.toBe(last);
        expect(chart).toHaveTextContent(previous);

        fireEvent.keyDown(chart, { key: 'End' });
        expect(chart).toHaveAttribute('aria-valuetext', String(last));
        fireEvent.blur(chart);
        expect(chart).not.toHaveTextContent(String(last));
    });

    it('says that a day has no data', () => {
        const exchange_netflow = full.history.exchange_netflow?.map(([day, value], index, { length }) => [
            day,
            index === length - 1 ? null : value,
        ]) as BitcoinSnapshot['history']['exchange_netflow'];
        open({ ...full, history: { ...full.history, exchange_netflow } });
        goTo('#exchange-flow');

        expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', expect.stringMatching(/: no data$/));
    });

    it('says that there is nothing to draw', () => {
        open({ ...full, history: { ...full.history, mvrv: null } });
        goTo('#mvrv');

        expect(panel('mvrv')).toHaveTextContent('There is no history to draw.');
    });
});
