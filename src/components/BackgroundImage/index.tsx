import Image from 'next/image';
import styles from './backgroundImage.module.css';
import backgroundImage from '../../../public/background-image.jpeg';

/**
 * @example
 *     <BackgroundImage />;
 *
 * @returns {JSX.Element}
 */
const BackgroundImage = () => {
    return (
        <div className={styles.bgWrap}>
            <Image
                fill
                /**
                 * SDD-L03. This is the LCP candidate on every URL — `Layout` mounts it site-wide,
                 * `fill` + `objectFit: cover` over a fixed full-screen wrapper.
                 *
                 * `preload` because the browser would find it late. The five 60px Dock icons used to be
                 * preloaded in its place. And `quality={100}` delivered 222 KB where the default 75
                 * delivers 19 KB, measured with the project's own sharp against this source.
                 */
                preload
                data-testid="background-image"
                sizes="100vw"
                placeholder="blur"
                src={backgroundImage}
                /*
                 * SDD-L08: this carried a translated sentence — "This is the background image" — so
                 * a screen reader announced it as the first content of every page on the site,
                 * before any of the real content. The wallpaper conveys nothing; an empty alt is
                 * what marks it decorative and skips it. The catalogue key is deleted with it.
                 */
                alt=""
                style={{
                    objectFit: 'cover',
                }}
            />
        </div>
    );
};

export default BackgroundImage;
