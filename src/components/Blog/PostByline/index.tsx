'use client';

import { Link } from '@/navigation';
import { useIntl } from 'react-intl';
import { author } from '@/constants/site';
import styles from '@/styles/blog.module.css';

/**
 * @description Who wrote the post and when, under its title. In the server HTML, so that a crawler reads it.
 * @param {string} date - The publication date.
 * @returns {JSX.Element}
 */
const PostByline = ({ date }: { date?: string | null }) => {
    const { formatDate } = useIntl();

    return (
        <p className={styles.byline}>
            {/* The entity page is the home: its editor window holds the bio and contact tabs */}
            <Link href="/">{author}</Link>
            {date ? (
                <>
                    {' · '}
                    {/* UTC pins the calendar day: date is a date-only ISO string, which parses as UTC
                        midnight and would format one day early behind UTC (see #135). */}
                    <time dateTime={date}>
                        {formatDate(date, {
                            timeZone: 'UTC',
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                        })}
                    </time>
                </>
            ) : null}
        </p>
    );
};

export default PostByline;
