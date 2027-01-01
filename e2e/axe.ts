import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

// The tags that map to the bar SDD-L05/L06 set, rather than axe's defaults (which include
// best-practice rules this site deliberately does not follow, like the macOS-metaphor list markup).
const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export const blockingViolations = async (page: Page, axe = new AxeBuilder({ page })) => {
    // A window or a sheet that is still fading in has less contrast than the one the visitor reads.
    await page.evaluate(() =>
        Promise.allSettled(
            document
                .getAnimations()
                .filter((animation) => animation instanceof CSSTransition)
                .map((transition) => transition.finished),
        ).then(() => undefined),
    );
    const { violations } = await axe.withTags(WCAG_21_AA).analyze();

    const blocking = violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''));

    // The failure message has to name the rule and the node, or a red build tells you nothing.
    return blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(' ')),
    }));
};
