import type { Meta, StoryObj } from '@storybook/react';
import fixture from '../../../e2e/visual/fixtures/bitcoin.json';
import { bitcoinSnapshotSchema } from '../../types/bitcoin';
import Bitcoin from '.';

/** The figures are invented. */
const snapshot = bitcoinSnapshotSchema.parse(fixture);

export default { title: 'Windows / Bitcoin', component: Bitcoin } as Meta<typeof Bitcoin>;

export const Primary: StoryObj<typeof Bitcoin> = { args: { snapshot, late: false } };
export const Late: StoryObj<typeof Bitcoin> = { args: { snapshot, late: true } };
export const WithoutReadings: StoryObj<typeof Bitcoin> = { args: { snapshot: null, late: false } };
