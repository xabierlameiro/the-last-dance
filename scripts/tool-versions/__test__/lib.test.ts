import { isBehind, planIssues } from '../lib';

describe('isBehind', () => {
    it.each([
        ['0.1.0', '0.4.0', true],
        ['0.38.2', '1.0.0', true],
        ['0.38.2', '0.38.4', false],
        ['0.4.0', '0.4.0', false],
        ['1.0.0', '0.9.0', false],
        ['0.9.0', '0.10.0', true],
    ])('page %s, npm %s: %s', (checked, latest, expected) => {
        expect(isBehind(checked, latest)).toBe(expected);
    });

    it('rejects what is not a version', () => {
        expect(() => isBehind('0.4.0', '')).toThrow('Not a version');
    });
});

describe('planIssues', () => {
    const behind = { tool: 'next-coverage', checked: '0.1.0', latest: '0.4.0' };

    it('opens one issue with both versions, only for the page that is behind', () => {
        const actions = planIssues([behind, { tool: 'next-leak', checked: '0.38.2', latest: '0.38.4' }], []);

        expect(actions).toHaveLength(1);
        expect(actions[0]?.title).toBe('Update /next-coverage: figures from 0.1.0, npm has 0.4.0');
        expect(actions[0]?.number).toBeUndefined();
    });

    it('does nothing on a second run', () => {
        const [first] = planIssues([behind], []);
        expect(planIssues([behind], [{ number: 7, title: first?.title ?? '' }])).toEqual([]);
    });

    it('retitles the open issue when npm moves again', () => {
        const open = [{ number: 7, title: 'Update /next-coverage: figures from 0.1.0, npm has 0.4.0' }];
        const actions = planIssues([{ ...behind, latest: '0.5.0' }], open);

        expect(actions).toHaveLength(1);
        expect(actions[0]).toMatchObject({
            number: 7,
            title: 'Update /next-coverage: figures from 0.1.0, npm has 0.5.0',
        });
    });
});
