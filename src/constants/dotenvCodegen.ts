/**
 * Data behind /dotenv-codegen. Same contract as `nextLeak.ts` and `nextCoverage.ts`: everything here is
 * copied from a run of the published CLI on `checkedAt`, so this file, its date and its version move
 * together.
 *
 * The generated code, the annotations and the messages of the CLI are data, not copy: they stay in
 * English in every locale and never enter the message catalogues.
 */

export const FORMATS = [
    { id: 'typescript', label: 'TypeScript' },
    { id: 'zod', label: 'Zod' },
    { id: 't3', label: 't3-env' },
    { id: 'declaration', label: 'd.ts' },
] as const;

export type Format = (typeof FORMATS)[number]['id'];

export type EnvVariable = {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'enum';
    required: boolean;
    /** Which side of the app may read it: `NEXT_PUBLIC_` variables reach the browser. */
    where: 'server' | 'browser';
    limits?: string;
    secret?: true;
    /** Its lines in `.env.example`, comments included. */
    source: string;
    /** The lines each generated file has for it. */
    output: Record<Format, string>;
};

export type Issue = {
    severity: 'error' | 'warning';
    variable: string;
    /** The line of the `.env` that caused it. Absent when the variable is missing. */
    line?: string;
    message: string;
};

/** Written by `npx dotenv-codegen -f ts -f zod -f t3 -f declaration`. */
export const variables: EnvVariable[] = [
    {
        name: 'DATABASE_URL',
        type: 'string',
        required: true,
        where: 'server',
        limits: 'URL',
        secret: true,
        source: '# @description Connection string of the main database\n# @required\n# @secret\nDATABASE_URL=postgres://localhost:5432/shop',
        output: {
            typescript: 'DATABASE_URL: string;',
            zod: 'DATABASE_URL: z.preprocess(emptyAsUndefined, urlText),',
            t3: 'DATABASE_URL: urlText.describe("Connection string of the main database"),',
            declaration: '/** Connection string of the main database */\nreadonly DATABASE_URL: string;',
        },
    },
    {
        name: 'STRIPE_SECRET_KEY',
        type: 'string',
        required: true,
        where: 'server',
        secret: true,
        source: '# @required\n# @secret\nSTRIPE_SECRET_KEY=',
        output: {
            typescript: 'STRIPE_SECRET_KEY: string;',
            zod: 'STRIPE_SECRET_KEY: z.preprocess(emptyAsUndefined, z.string()),',
            t3: 'STRIPE_SECRET_KEY: z.string(),',
            declaration: 'readonly STRIPE_SECRET_KEY: string;',
        },
    },
    {
        name: 'APP_ENV',
        type: 'enum',
        required: true,
        where: 'server',
        limits: 'development, staging, production',
        source: '# @enum development,staging,production\n# @required\nAPP_ENV=development',
        output: {
            typescript: 'APP_ENV: "development" | "staging" | "production";',
            zod: 'APP_ENV: z.preprocess(emptyAsUndefined, z.enum(["development", "staging", "production"])),',
            t3: 'APP_ENV: z.enum(["development", "staging", "production"]),',
            declaration: 'readonly APP_ENV: "development" | "staging" | "production";',
        },
    },
    {
        name: 'PORT',
        type: 'number',
        required: true,
        where: 'server',
        limits: '1024 – 65535',
        source: '# @type number\n# @min 1024\n# @max 65535\nPORT=3000',
        output: {
            typescript: 'PORT: number;',
            zod: 'PORT: z.preprocess(emptyAsUndefined, numberText.pipe(z.number().min(1024).max(65535))),',
            t3: 'PORT: numberText.pipe(z.number().min(1024).max(65535)),',
            declaration: 'readonly PORT: string; // coerce to number: Number(process.env.PORT)',
        },
    },
    {
        name: 'ENABLE_CHECKOUT',
        type: 'boolean',
        required: false,
        where: 'server',
        source: '# @optional\nENABLE_CHECKOUT=true',
        output: {
            typescript: 'ENABLE_CHECKOUT?: boolean | undefined;',
            zod: 'ENABLE_CHECKOUT: z.preprocess(emptyAsUndefined, z.stringbool().optional()),',
            t3: 'ENABLE_CHECKOUT: z.stringbool().optional(),',
            declaration:
                "readonly ENABLE_CHECKOUT?: string; // coerce to boolean: process.env.ENABLE_CHECKOUT === 'true'",
        },
    },
    {
        name: 'NEXT_PUBLIC_APP_URL',
        type: 'string',
        required: true,
        where: 'browser',
        limits: 'URL',
        source: '# @description Public URL of the shop\n# @required\nNEXT_PUBLIC_APP_URL=https://shop.example.com',
        output: {
            typescript: 'NEXT_PUBLIC_APP_URL: string;',
            zod: 'NEXT_PUBLIC_APP_URL: z.preprocess(emptyAsUndefined, urlText),',
            t3: 'NEXT_PUBLIC_APP_URL: urlText.describe("Public URL of the shop"),',
            declaration: '/** Public URL of the shop */\nreadonly NEXT_PUBLIC_APP_URL: string;',
        },
    },
];

/** What `check` answers for a `.env` with four problems. */
export const issues: Issue[] = [
    { severity: 'error', variable: 'STRIPE_SECRET_KEY', message: 'Required variable STRIPE_SECRET_KEY is missing.' },
    { severity: 'error', variable: 'APP_ENV', line: 'APP_ENV=prod', message: 'Variable APP_ENV has an invalid value.' },
    { severity: 'error', variable: 'PORT', line: 'PORT=80', message: 'Variable PORT has an invalid value.' },
    {
        severity: 'warning',
        variable: 'OLD_FLAG',
        line: 'OLD_FLAG=1',
        message: 'Variable OLD_FLAG is not defined in the contract.',
    },
];

export const ANNOTATIONS = [
    { id: 'required', syntax: '@required, @optional' },
    { id: 'type', syntax: '@type number' },
    { id: 'enum', syntax: '@enum a,b,c' },
    { id: 'range', syntax: '@min 1, @max 10' },
    { id: 'secret', syntax: '@secret' },
    { id: 'description', syntax: '@description text' },
] as const;

export const dotenvCodegen = {
    /** The release the output below comes from. The page heading shows the latest one, read from npm. */
    checkedVersion: '0.4.0',
    checkedAt: '2026-12-22',
    install: 'npx dotenv-codegen',
    check: 'npx dotenv-codegen check --env .env',
    requirements: 'Node.js 22.18+, 24+',
    repository: 'https://github.com/xabierlameiro/dotenv-codegen',
    npm: 'https://www.npmjs.com/package/dotenv-codegen',
    npmx: 'https://npmx.dev/package/dotenv-codegen',
    newIssue: 'https://github.com/xabierlameiro/dotenv-codegen/issues',
} as const;
