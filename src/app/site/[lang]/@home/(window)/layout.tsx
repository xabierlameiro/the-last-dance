import type { ReactNode } from 'react';
import Window from '@/components/Window';

/** In a group of its own so that the default of the slot has no window. */
const Layout = ({ children }: { children: ReactNode }) => <Window app="home">{children}</Window>;

export default Layout;
