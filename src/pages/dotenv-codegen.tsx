/**
 * /dotenv-codegen — the third tool page, next to /next-leak and /next-coverage.
 *
 * The example run is an inspector: pick a variable and see its lines in `.env.example` beside what the
 * tool writes for it. All of it comes from one run of the published CLI, in
 * `src/constants/dotenvCodegen.ts` with its date and its version.
 */
import React from 'react';
import { useIntl } from 'react-intl';
import Link from 'next/link';
import {
    BsBoxArrowUpRight,
    BsBraces,
    BsEyeSlash,
    BsGlobe2,
    BsHddStack,
    BsListUl,
    BsLock,
    BsShieldCheck,
    BsTag,
} from 'react-icons/bs';
import SEO from '@/components/SEO';
import ToolWindow from '@/components/ToolWindow';
import shell from '@/components/ToolWindow/toolWindow.module.css';
import { pageBreadcrumbJsonLd, softwareApplicationJsonLd } from '@/components/SEO/jsonLd';
import { clx } from '@/helpers';
import { latestVersionProps, type LatestVersionProps } from '@/helpers/latestVersion';
import { ANNOTATIONS, dotenvCodegen, FORMATS, issues, variables, type EnvVariable } from '@/constants/dotenvCodegen';
import styles from '@/styles/dotenv-codegen.module.css';

const SECTIONS = [
    { id: 'overview', labelId: 'dotenvCodegen.nav.overview', Icon: BsListUl },
    { id: 'run', labelId: 'dotenvCodegen.nav.run', Icon: BsBraces },
    { id: 'check', labelId: 'dotenvCodegen.nav.check', Icon: BsShieldCheck },
    { id: 'annotations', labelId: 'dotenvCodegen.nav.annotations', Icon: BsTag },
    { id: 'limits', labelId: 'dotenvCodegen.nav.limits', Icon: BsEyeSlash },
    { id: 'links', labelId: 'dotenvCodegen.nav.links', Icon: BsBoxArrowUpRight },
] as const;

type Section = (typeof SECTIONS)[number]['id'];

const COMMANDS = ['generate', 'check', 'diff'] as const;

const code = (chunks: React.ReactNode) => <code className={shell.code}>{chunks}</code>;

const VariableIcon = ({ variable }: { variable: EnvVariable }) => {
    if (variable.secret) return <BsLock aria-hidden="true" />;
    return variable.where === 'browser' ? <BsGlobe2 aria-hidden="true" /> : <BsHddStack aria-hidden="true" />;
};

const Overview = () => {
    const { formatMessage: f } = useIntl();
    return (
        <div className={shell.prose}>
            <h2>{f({ id: 'dotenvCodegen.nav.overview' })}</h2>
            <p>{f({ id: 'dotenvCodegen.overview.lead' }, { code })}</p>
            <dl className={styles.commands}>
                {COMMANDS.map((command) => (
                    <React.Fragment key={command}>
                        <dt className={shell.mono}>{command}</dt>
                        <dd>{f({ id: `dotenvCodegen.overview.${command}` })}</dd>
                    </React.Fragment>
                ))}
            </dl>
            <p>{f({ id: 'dotenvCodegen.overview.contract' }, { code })}</p>
        </div>
    );
};

const Run = () => {
    const { formatMessage: f } = useIntl();
    const [selected, setSelected] = React.useState('PORT');
    const current = variables.find(({ name }) => name === selected);
    if (!current) return null;

    return (
        <div className={styles.run}>
            <h2 className="visuallyHidden">{f({ id: 'dotenvCodegen.nav.run' })}</h2>
            <table className={styles.table}>
                <thead>
                    <tr>
                        {['name', 'type', 'required', 'where', 'limits'].map((column) => (
                            <th key={column} scope="col">
                                {f({ id: `dotenvCodegen.table.${column}` })}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {variables.map((variable) => (
                        <tr key={variable.name} className={variable === current ? styles.selected : undefined}>
                            <th scope="row">
                                <button
                                    type="button"
                                    className={styles.variable}
                                    aria-pressed={variable === current}
                                    onClick={() => setSelected(variable.name)}
                                >
                                    <VariableIcon variable={variable} />
                                    {variable.name}
                                </button>
                            </th>
                            <td className={shell.mono}>{variable.type}</td>
                            <td>{f({ id: `dotenvCodegen.required.${variable.required ? 'yes' : 'no'}` })}</td>
                            <td>{f({ id: `dotenvCodegen.where.${variable.where}` })}</td>
                            <td className={shell.mono}>{variable.limits ?? '—'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className={styles.detail}>
                <section>
                    <h3>{f({ id: 'dotenvCodegen.run.source' })}</h3>
                    <pre className={styles.snippet}>{current.source}</pre>
                </section>
                <section>
                    <h3>{f({ id: 'dotenvCodegen.run.output' }, { variable: current.name })}</h3>
                    <dl className={styles.outputs}>
                        {FORMATS.map(({ id, label }) => (
                            <React.Fragment key={id}>
                                <dt>{label}</dt>
                                <dd className={styles.snippet}>{current.output[id]}</dd>
                            </React.Fragment>
                        ))}
                    </dl>
                </section>
            </div>
        </div>
    );
};

const Check = () => {
    const { formatMessage: f } = useIntl();
    return (
        <div className={shell.prose}>
            <h2>{f({ id: 'dotenvCodegen.nav.check' })}</h2>
            <pre className={shell.block}>{dotenvCodegen.check}</pre>
            <p>{f({ id: 'dotenvCodegen.check.lead' }, { code, count: issues.length })}</p>
            <div className={styles.scroll}>
                <table className={clx(styles.table, styles.issues)}>
                    <thead>
                        <tr>
                            {['level', 'variable', 'line', 'message'].map((column) => (
                                <th key={column} scope="col">
                                    {f({ id: `dotenvCodegen.table.${column}` })}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {issues.map(({ severity, variable, line, message }) => (
                            <tr key={variable}>
                                <td>
                                    <span className={clx(styles.badge, styles[severity])}>{severity}</span>
                                </td>
                                <th scope="row" className={shell.mono}>
                                    {variable}
                                </th>
                                <td className={shell.mono}>{line ?? '—'}</td>
                                <td>{message}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p>{f({ id: 'dotenvCodegen.check.values' })}</p>
            <p className={shell.note}>{f({ id: 'dotenvCodegen.check.exit' }, { code })}</p>
        </div>
    );
};

const Annotations = () => {
    const { formatMessage: f } = useIntl();
    return (
        <div className={shell.prose}>
            <h2>{f({ id: 'dotenvCodegen.nav.annotations' })}</h2>
            <p>{f({ id: 'dotenvCodegen.annotations.lead' }, { code })}</p>
            <dl className={styles.commands}>
                {ANNOTATIONS.map(({ id, syntax }) => (
                    <React.Fragment key={id}>
                        <dt className={shell.mono}>{syntax}</dt>
                        <dd>{f({ id: `dotenvCodegen.annotations.${id}` })}</dd>
                    </React.Fragment>
                ))}
            </dl>
            <h2>{f({ id: 'dotenvCodegen.annotations.fileTitle' })}</h2>
            <p>{f({ id: 'dotenvCodegen.annotations.file' }, { code })}</p>
        </div>
    );
};

const Limits = ({ latestVersion }: LatestVersionProps) => {
    const { formatMessage: f } = useIntl();
    return (
        <div className={shell.prose}>
            <h2>{f({ id: 'dotenvCodegen.nav.limits' })}</h2>
            <ul>
                <li>{f({ id: 'dotenvCodegen.limits.providers' })}</li>
                <li>{f({ id: 'dotenvCodegen.limits.dependencies' })}</li>
                <li>{f({ id: 'dotenvCodegen.limits.types' }, { code })}</li>
                <li>{f({ id: 'dotenvCodegen.limits.requirements' }, { requirements: dotenvCodegen.requirements })}</li>
                <li>{f({ id: 'dotenvCodegen.limits.version' }, { version: latestVersion, code })}</li>
            </ul>
        </div>
    );
};

const Links = () => {
    const { formatMessage: f } = useIntl();
    return (
        <div className={shell.prose}>
            <h2>{f({ id: 'dotenvCodegen.nav.links' })}</h2>
            <ul className={shell.links}>
                <li>
                    <a href={dotenvCodegen.repository}>github.com/xabierlameiro/dotenv-codegen</a>
                    <span>{f({ id: 'dotenvCodegen.links.repository' })}</span>
                </li>
                <li>
                    <a href={dotenvCodegen.npm}>npmjs.com/package/dotenv-codegen</a>
                    <span>{f({ id: 'dotenvCodegen.links.npm' })}</span>
                </li>
                <li>
                    <a href={dotenvCodegen.npmx}>npmx.dev/package/dotenv-codegen</a>
                    <span>{f({ id: 'dotenvCodegen.links.npmx' })}</span>
                </li>
                <li>
                    <Link href="/next-leak">next-leak</Link>
                    <span>{f({ id: 'nextCoverage.links.sibling' })}</span>
                </li>
                <li>
                    <Link href="/next-coverage">next-coverage</Link>
                    <span>{f({ id: 'nextLeak.links.sibling' })}</span>
                </li>
                <li>
                    <a href={dotenvCodegen.newIssue}>{f({ id: 'dotenvCodegen.links.report' })}</a>
                </li>
            </ul>
        </div>
    );
};

const DotenvCodegen = ({ latestVersion }: LatestVersionProps) => {
    const { formatMessage: f, formatDate } = useIntl();

    // UTC so the server and the browser agree on the day and hydration does not mismatch.
    const checkedAt = formatDate(dotenvCodegen.checkedAt, { dateStyle: 'medium', timeZone: 'UTC' });

    const panels: Record<Section, React.ReactNode> = {
        overview: <Overview />,
        run: <Run />,
        check: <Check />,
        annotations: <Annotations />,
        limits: <Limits latestVersion={latestVersion} />,
        links: <Links />,
    };

    return (
        <>
            <SEO
                meta={{
                    title: f({ id: 'dotenvCodegen.seo.title' }),
                    description: f({ id: 'dotenvCodegen.seo.description' }),
                    image: '/og-dotenv-codegen.png',
                }}
                jsonLd={({ url, domain, author, langPrefix }) => [
                    softwareApplicationJsonLd({
                        name: 'dotenv-codegen',
                        description: f({ id: 'dotenvCodegen.seo.description' }),
                        url,
                        version: latestVersion,
                        operatingSystem: 'Linux, macOS, Windows',
                        requirements: 'Node.js 22.18 or later, or 24 or later',
                        sameAs: [dotenvCodegen.repository, dotenvCodegen.npm],
                        author,
                        domain,
                    }),
                    pageBreadcrumbJsonLd({ name: 'dotenv-codegen', url, langPrefix, domain }),
                ]}
            />

            {/* The window chrome is the visual title, as on /next-leak. */}
            <h1 className="visuallyHidden">{f({ id: 'dotenvCodegen.seo.title' })}</h1>
            <ToolWindow
                name="dotenv-codegen"
                messages="dotenvCodegen"
                version={latestVersion}
                install={dotenvCodegen.install}
                sections={SECTIONS}
                initialSection="run"
                panels={panels}
                status={[
                    f({ id: 'dotenvCodegen.status' }, { variables: variables.length, files: FORMATS.length }),
                    f({ id: 'dotenvCodegen.checked' }, { version: dotenvCodegen.checkedVersion, date: checkedAt }),
                ]}
            />
        </>
    );
};

export const getStaticProps = latestVersionProps('dotenv-codegen', dotenvCodegen.checkedVersion);

export default DotenvCodegen;
