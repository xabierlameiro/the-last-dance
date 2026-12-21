import ProfilePhotoToken, { PROFILE_PHOTO_SRC, PROFILE_SRC_CLASS } from '..';
import { act, cleanup, fireEvent, render, screen } from '@/test';

/** Stands in for the span Code Hike renders for the `withClass` annotation of the `<img>` line. */
/** Async act: mounting appends a container, and the observer reacts to it in a microtask. */
const renderToken = async () => {
    await act(async () => {
        render(<ProfilePhotoToken />);
    });
};

const addAnnotatedToken = () => {
    const span = document.createElement('span');
    span.className = PROFILE_SRC_CLASS;
    span.textContent = `"${PROFILE_PHOTO_SRC}"`;
    document.body.appendChild(span);
    return span;
};

describe('ProfilePhotoToken', () => {
    afterEach(() => {
        cleanup();
        document.body.innerHTML = '';
    });

    it('mounts a real img of the JSON-LD photo after the annotated token, keeping its text', async () => {
        const span = addAnnotatedToken();
        await renderToken();

        const img = screen.getByAltText('Xabier Lameiro Cardama');
        expect(img).toHaveAttribute('src', PROFILE_PHOTO_SRC);
        expect(span).toContainElement(img);
        expect(span.firstChild?.textContent).toBe(`"${PROFILE_PHOTO_SRC}"`);
    });

    it('shows the popover on focus and hides it on blur', async () => {
        addAnnotatedToken();
        await renderToken();
        const button = screen.getByTestId('profile-photo-token');

        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
        await act(async () => {
            fireEvent.focus(button);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
        expect(button).toHaveAttribute('aria-expanded', 'true');
        await act(async () => {
            fireEvent.blur(button);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('mounts again when the code is replaced, as switching editor tabs does', async () => {
        const first = addAnnotatedToken();
        await renderToken();
        expect(screen.getAllByTestId('profile-photo-token')).toHaveLength(1);

        await act(async () => {
            first.remove();
            addAnnotatedToken();
        });
        expect(screen.getAllByTestId('profile-photo-token')).toHaveLength(1);
    });
});
