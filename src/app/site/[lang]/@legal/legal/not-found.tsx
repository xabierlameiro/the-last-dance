import WindowNotice from '@/components/Window/Notice';

/** Only for a client navigation: an unknown address that loads from the server gets the 404 page. */
const NotFound = () => <WindowNotice inset messageId="window.notFound.message" />;

export default NotFound;
