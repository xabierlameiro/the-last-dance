'use client';

import dynamic from 'next/dynamic';
import { useIntl } from 'react-intl';
import SEO from '@/components/SEO';
import { pageBreadcrumbJsonLd } from '@/components/SEO/jsonLd';
import { useWindow } from '@/context/windows';
import type { BitcoinSnapshot } from '../types/bitcoin';

// The Dock is on every screen and prefetches this page. The window waits until it opens.
const LiveBitcoin = dynamic(() => import('@/components/Bitcoin/Live'));

const BitcoinView = ({ snapshot }: { snapshot: BitcoinSnapshot | null }) => {
    const { formatMessage: f } = useIntl();
    const isFront = useWindow()?.isFront ?? true;

    return (
        <>
            <SEO
                meta={{
                    title: f({ id: 'bitcoin.seo.title' }),
                    description: f({ id: 'bitcoin.seo.description' }),
                    image: '/og-bitcoin.png',
                }}
                jsonLd={({ url, domain, langPrefix }) =>
                    pageBreadcrumbJsonLd({ name: 'Bitcoin', url, langPrefix, domain })
                }
            />
            {isFront && <h1 className="visuallyHidden">{f({ id: 'bitcoin.seo.title' })}</h1>}
            <LiveBitcoin page={snapshot} />
        </>
    );
};

export default BitcoinView;
