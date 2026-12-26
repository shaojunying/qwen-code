/**
 * @license
 * Copyright 2026 Qwen Team
 * SPDX-License-Identifier: Apache-2.0
 */
import { expect, test } from './utils/test';
import { openTrajectory, resizePanel } from './utils/trajectoryFixture';
import type { DaemonEvent } from '@qwen-code/sdk/daemon';
import fixtures from './workflow-origin-evidence.json' with { type: 'json' };

for (const kind of [
  'collision',
  'distinct',
  'literal',
  'result-first',
  'result-first-closed',
  'duplicate',
  'normal',
  'lifecycle',
  'other-id',
  'unrelated-tail',
] as const) {
  test(kind, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.name));
    await page.setViewportSize({ width: 1440, height: 900 });
    const events = fixtures[kind] as DaemonEvent[];
    const grid = await openTrajectory(page, String(info.project.use.baseURL), {
      transcriptPage: { events },
    });
    const panel = page.getByTestId('trajectory-panel');
    await resizePanel(page, 540);
    await page.evaluate(() => document.fonts.ready);
    const snapshot: unknown[] = [];
    const check = async (key: string, goal: string) => {
      const row = grid.locator('[data-row-key="' + key + '"]');
      await expect(row).toBeVisible({ timeout: 6000 });
      if (goal === 'local') {
        await expect(row).toHaveAttribute('data-grouped', 'true');
        await expect(row).not.toContainText('Parent call not located');
      } else {
        await expect(row).toContainText(goal);
      }
      const badge = row.locator('[role=note]');
      if (goal.startsWith('Workflow')) await expect(badge).toBeVisible();
      else await expect(badge).toHaveCount(0);
      snapshot.push({
        key,
        goal,
        grouped: await row.getAttribute('data-grouped'),
        badge: (await badge.count()) ? await badge.getAttribute('title') : null,
      });
    };
    const unresolved = 'Parent call not located';
    if (['collision', 'distinct', 'literal'].includes(kind)) {
      await check('req:worker', kind === 'collision' ? unresolved : 'local');
      await check(
        'req:earlier',
        kind === 'collision' ? unresolved : 'Workflow · Turn 1',
      );
      await check(
        'req:later',
        kind === 'collision' ? unresolved : 'Workflow · Turn 2',
      );
    } else {
      const goal =
        kind === 'normal'
          ? 'Workflow · Turn 1'
          : ['lifecycle', 'unrelated-tail'].includes(kind)
            ? 'Workflow · Turn 2'
            : unresolved;
      await check('req:child', goal);
      await check('tool:read', goal);
    }
    console.log('CASE', JSON.stringify({ kind, snapshot, errors }));
    expect(errors).toEqual([]);
    await panel.screenshot({
      path: info.outputPath(kind + '.png'),
      animations: 'disabled',
    });
  });
}
