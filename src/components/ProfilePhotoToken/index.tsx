import React from 'react';
import { createPortal } from 'react-dom';
import { authorAlternateName } from '@/constants/site';
import styles from './profilePhotoToken.module.css';

/** The `withClass` annotation in data/home/*.mdx wraps the `src` string of the `<img>` line in this class. */
export const PROFILE_SRC_CLASS = 'ch-profile-src';
export const PROFILE_PHOTO_SRC = '/xabier-lameiro-cardama.jpg';

/**
 * @description An inline image preview on the `<img>` line of the home editor, the way VS Code
 * previews an image path: a thumbnail after the `src` string and the full photo in a popover on
 * hover or focus. Both are real `<img>` elements of the same file as the Person JSON-LD `image`,
 * so the photo on the page and the one in the structured data are one and the same.
 *
 * Code Hike only knows a fixed set of annotations and none takes a component, so the annotation
 * marks the token with a class and this mounts into it after hydration. A container appended to
 * the span keeps React's portal clear of the token text Code Hike owns. The observer re-mounts it
 * when switching editor tabs replaces the code.
 * @returns {JSX.Element}
 */
const ProfilePhotoToken = () => {
    const [targets, setTargets] = React.useState<HTMLElement[]>([]);

    React.useEffect(() => {
        const sync = () => {
            const spans = Array.from(document.querySelectorAll<HTMLElement>(`.${PROFILE_SRC_CLASS}`));
            const mounts = spans.map((span) => {
                let mount = span.querySelector<HTMLElement>(`:scope > .${styles.mount}`);
                if (!mount) {
                    mount = document.createElement('span');
                    mount.className = styles.mount ?? '';
                    span.appendChild(mount);
                }
                return mount;
            });
            setTargets((current) =>
                current.length === mounts.length && current.every((node, i) => node === mounts[i]) ? current : mounts,
            );
        };
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(document.body, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, []);

    return <>{targets.map((target, index) => createPortal(<Preview />, target, String(index)))}</>;
};

const POPOVER_SIZE = 228;
const POPOVER_GAP = 6;

/**
 * @description The thumbnail and its popover. Hover opens it for a mouse only: a tap also emits a
 * synthetic `mouseleave` right after its click, which closed it again. A tap opens it through focus
 * and click, and tapping anywhere else blurs the button and closes it. The popover is portalled to `document.body` with a
 * fixed position: inside the editor, every later Code Hike line is its own stacking context and
 * painted over it, and the editor frame would clip it near the bottom.
 * @returns {JSX.Element}
 */
const Preview = () => {
    const [anchor, setAnchor] = React.useState<DOMRect | null>(null);
    const open = (event: React.SyntheticEvent<HTMLButtonElement>) =>
        setAnchor(event.currentTarget.getBoundingClientRect());
    const close = () => setAnchor(null);

    const fitsBelow = anchor ? anchor.bottom + POPOVER_GAP + POPOVER_SIZE <= window.innerHeight : true;
    const position = anchor && {
        left: Math.min(anchor.left, window.innerWidth - POPOVER_SIZE - POPOVER_GAP),
        top: fitsBelow ? anchor.bottom + POPOVER_GAP : anchor.top - POPOVER_GAP - POPOVER_SIZE,
    };

    return (
        <button
            type="button"
            className={styles.preview}
            data-testid="profile-photo-token"
            aria-expanded={Boolean(anchor)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && open(event)}
            onPointerLeave={(event) => event.pointerType === 'mouse' && close()}
            onFocus={open}
            onBlur={close}
            onClick={open}
        >
            {/* eslint-disable-next-line @next/next/no-img-element -- next/image would serve
                /_next/image?url=…, and this must be the exact URL of the JSON-LD image */}
            <img
                className={styles.thumbnail}
                src={PROFILE_PHOTO_SRC}
                alt={authorAlternateName}
                width={1000}
                height={1000}
                decoding="async"
            />
            {position &&
                createPortal(
                    <span className={styles.popover} role="tooltip" style={position}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- same file, already cached */}
                        <img src={PROFILE_PHOTO_SRC} alt="" width={1000} height={1000} />
                    </span>,
                    document.body,
                )}
        </button>
    );
};

export default ProfilePhotoToken;
