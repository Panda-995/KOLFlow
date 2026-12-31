import { expect, test } from '@playwright/test';
import { registerFreshAccount } from './helpers';

test('快速搜索支持快捷键、焦点恢复、无结果和键盘跳转', async ({ page }) => {
  await registerFreshAccount(page, 'jump');
  const trigger = page.getByRole('button', { name: /搜索页面和操作/ });
  await trigger.focus();
  await page.keyboard.press('Control+Alt+k');
  const box = page.getByRole('combobox', { name: '搜索页面和操作' });
  await expect(box).toBeFocused();
  await box.fill('不存在的页面');
  await box.press('Enter');
  await expect(page.getByText('没有匹配的页面或操作')).toBeVisible();
  await box.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await box.fill('商单');
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page).toHaveURL('/orders');
  await expect(page.getByRole('heading', { name: '商单管理' })).toBeVisible();
});

test('月目标取消后恢复原值，弹窗内不拦截快捷键打开其他页面', async ({ page }) => {
  await registerFreshAccount(page, 'goal');
  const open = page.getByRole('button', { name: /设置月度目标/ });
  await open.click();
  const amount = page.getByLabel('目标金额 (¥)');
  await amount.fill('1234');
  await page.getByRole('button', { name: '取消' }).click();
  await open.click();
  await expect(amount).toHaveValue('10000');
  await page.keyboard.press('Control+Alt+k');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await amount.fill('2345');
  await amount.press('Enter');
  await expect(open).toContainText('2,345');
});

test('小屏仪表盘可用键盘完成待办，重复按键只发送一次', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await registerFreshAccount(page, 'todo');
  const token = await page.evaluate(() => localStorage.getItem('token'));
  const response = await page.request.post('/api/todos', {
    headers: { Authorization: 'Bearer ' + token }, data: { content: '核对合作清单' },
  });
  expect(response.ok()).toBeTruthy();
  await page.reload();
  const task = page.getByRole('button', { name: /核对合作清单/ });
  await expect(task).toBeVisible();
  let release!: () => void;
  const untilRelease = new Promise<void>(resolve => { release = resolve; });
  let updates = 0;
  await page.route('**/api/todos/*/toggle', async route => {
    updates++;
    await untilRelease;
    await route.continue();
  });
  await task.press('Enter');
  await expect(task).toBeDisabled();
  await page.keyboard.press('Enter');
  release();
  await expect(task).toHaveCount(0);
  expect(updates).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
