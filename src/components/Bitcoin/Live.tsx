import type { BitcoinSnapshot } from '../../types/bitcoin';
import useBitcoin from '../../hooks/useBitcoin';
import Bitcoin from '.';

/** The window with the snapshot of the page, or the newer one the browser gets. */
const LiveBitcoin = ({ page }: { page: BitcoinSnapshot | null }) => {
    const { snapshot, late } = useBitcoin(page);
    return <Bitcoin snapshot={snapshot} late={late} />;
};

export default LiveBitcoin;
