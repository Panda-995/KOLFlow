import { expect, test } from '@playwright/test';
import { registerFreshAccount } from './helpers';

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`工作台动效、导航位置和统计切换 · ${reducedMotion}`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 880 });
    await page.emulateMedia({ reducedMotion });
    await registerFreshAccount(page, 'motion');
    const sheet = page.locator('.order-sheet').first();
    await expect(sheet).toHaveCSS('animation-name', reducedMotion === 'reduce' ? 'none' : 'stack');
    await page.getByRole('button', { name: '累计', exact: true }).click();
    await expect(page.getByRole('button', { name: '累计', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: '月度', exact: true }).click();
    await expect(page.getByRole('button', { name: '月度', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const nav = page.locator('aside:visible nav');
    await nav.getByRole('link', { name: '商单', exact: true }).click();
    await expect(page.getByRole('heading', { name: '商单管理' })).toBeVisible();
    const delta = () => nav.evaluate(el => {
      const link = el.querySelector<HTMLElement>('[aria-current="page"]')!;
      const background = getComputedStyle(el, '::before');
      return Math.abs(new DOMMatrixReadOnly(background.transform).m42 - link.offsetTop);
    });
    await expect.poll(delta).toBeLessThan(1);
    await page.getByTitle('折叠侧边栏').click();
    await expect.poll(delta).toBeLessThan(1);
  });
}


test('统计周期切换、趋势明细和平台联动', async ({ page }) => {
  await registerFreshAccount(page, 'reports');
  const token = await page.evaluate(() => localStorage.getItem('token'));
  const response = await page.request.post('/api/orders', {
    headers: { Authorization: 'Bearer ' + token },
    data: { title: '跨年商单', type: 'paid', status: 'in_progress', actualAmount: 100,
      acceptDate: '2026-12-31', platforms: ['抖音', '微博'] },
  });
  expect(response.ok()).toBeTruthy();
  await page.goto('/analytics?period=weekly&start=2026-12-29&end=2027-01-04');
  await expect(page.getByRole('heading', { name: '周期概览' })).toBeVisible();
  await expect(page.getByRole('button', { name: '商单数' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '查看数据表' }).click();
  await expect(page.locator('.trend-table tbody tr')).toHaveCount(7);
  await expect(page.locator('.trend-table tbody tr').nth(2).locator('td').nth(1)).toHaveText('1');
  await page.getByRole('button', { name: '查看趋势图' }).click();
  await page.getByRole('button', { name: /抖音/ }).click();
  await page.mouse.move(0, 0);
  await expect(page.locator('.platform-ring')).toContainText('抖音');
  await page.getByRole('button', { name: '退出周期筛选' }).click();
  await page.getByRole('combobox', { name: '统计月份' }).click();
  await page.getByRole('option', { name: '12月', exact: true }).click();
  await expect(page.getByRole('heading', { name: '每日趋势' })).toBeVisible();
  await page.getByRole('button', { name: '查看数据表' }).click();
  await expect(page.locator('.trend-table tbody tr')).toHaveCount(31);
});

test('快速搜索退场立即归还焦点，快速重开不保留旧查询', async ({ page }) => {
  await registerFreshAccount(page, 'dialog');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const trigger = page.getByRole('button', { name: /搜索页面和操作/ });
  await trigger.click();
  const input = page.getByRole('combobox', { name: '搜索页面和操作' });
  await input.fill('统计');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-modal-backdrop]')).toHaveCount(0);
});

test('手机通知面板支持键盘返回及减少动态效果', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await registerFreshAccount(page, 'sheet');
  const bell = page.getByRole('button', { name: /通知中心/ });
  const sheet = page.getByRole('dialog', { name: '通知中心' });
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion });
    await bell.click();
    await expect(sheet).toHaveCSS('animation-name', reducedMotion === 'reduce' ? 'none' : 'sheet-up');
    await page.keyboard.press('Escape');
    await expect(bell).toBeFocused();
    await expect(page.locator('[data-modal-backdrop]')).toHaveCount(0);
  }
});
