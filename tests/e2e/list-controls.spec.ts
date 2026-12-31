import { expect, test } from '@playwright/test';
import { registerFreshAccount } from './helpers';

test('窄屏下商单、资产和账单支持键盘清空与筛选复位', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await registerFreshAccount(page, 'list-controls');
  for (const path of ['/orders', '/billing', '/assets']) {
    await page.goto(path);
    const filters = page.locator('.list-controls');
    const search = filters.getByRole('textbox');
    await search.fill('查找');
    await search.press('Escape');
    await expect(search).toHaveValue('');
    await expect(search).toBeFocused();
    await filters.getByRole('combobox', { name: /月份筛选/ }).click();
    await page.getByRole('option', { name: '3月', exact: true }).click();
    await search.fill('测试品牌');
    await filters.getByRole('button', { name: '清除筛选' }).click();
    await expect(search).toHaveValue('');
    await expect(filters.getByRole('combobox', { name: /月份筛选/ })).toHaveText('全年');
    await expect(search).toBeFocused();
    expect(await filters.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
});

test('任务列表渐进显示，搜索覆盖未渲染项，图标不影响视图滑块宽度', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await registerFreshAccount(page, 'tasks-more');
  await page.route('**/api/todos', route => route.fulfill({ json: Array.from({ length: 61 }, (_, i) => ({
    id: String(i), content: '任务编号' + i, priority: 'medium', completed: false, dueDate: '2026-12-01',
  })) }));
  await page.goto('/todos?tab=list');
  const group = page.getByRole('group', { name: '任务视图' });
  await expect(group).toBeVisible();
  expect(await group.evaluate(node => Math.abs(parseFloat(getComputedStyle(node, '::before').width)
    - node.querySelector('button')!.offsetWidth))).toBeLessThan(2);
  await expect(page.getByText('已显示 40 / 61 条')).toBeVisible();
  const last = page.getByText('任务编号60', { exact: true });
  await expect(last).toHaveCount(0);
  await page.getByLabel('搜索任务').fill('编号60');
  await expect(last).toBeVisible();
  await page.getByRole('button', { name: '清空搜索' }).click();
  await expect(last).toHaveCount(0);
  await page.getByRole('button', { name: '加载更多' }).click();
  await expect(last).toBeVisible();
});
