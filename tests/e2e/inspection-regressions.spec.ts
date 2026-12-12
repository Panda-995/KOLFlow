import { expect, test, type Page } from '@playwright/test';
import { registerFreshAccount } from './helpers';

async function api(page: Page, path: string, data?: object) {
  const token = await page.evaluate(() => localStorage.getItem('token'));
  const response = await page.request.fetch('/api/' + path, {
    headers: { Authorization: 'Bearer ' + token }, method: data ? 'POST' : 'GET', data,
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

test('另一个标签页退出并注册后，旧草稿不能提交', async ({ page, context }) => {
  await registerFreshAccount(page, 'draft');
  await page.goto('/orders?new=1');
  await page.getByLabel('商单标题').fill('禁止跨账号写入');
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: '退出登录' }).click();
  await expect(page.getByText('登录账号已变更')).toBeVisible();
  await registerFreshAccount(other, 'replacement');
  await expect(page.getByLabel('商单标题')).toHaveCount(0);
  expect(await api(other, 'orders')).toHaveLength(0);
  await page.getByRole('button', { name: '重新进入' }).click();
  await expect(page.getByRole('heading', { name: '仪表盘' })).toBeVisible();
});

test('关联刷新失败时只创建一单，E 卡和平台按表单原值写入', async ({ page }) => {
  await registerFreshAccount(page, 'write-once');
  await page.goto('/orders?new=1');
  await page.getByLabel('商单标题').fill('分币面值');
  await page.getByLabel('合作品牌').fill('小数品牌');
  await expect(page.locator('#order-acceptDate')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  await page.locator('#order-type').click();
  await page.getByRole('option', { name: 'E卡' }).click();
  await page.locator('#order-productValue2').fill('49.99');
  await page.locator('#order-platforms').fill('微博，抖音');
  await page.route('**/api/assets', route => route.fulfill({ status: 503, json: { error: '断网' } }));
  await page.getByRole('button', { name: '创建', exact: true }).click();
  await expect(page.getByLabel('商单标题')).toHaveCount(0);
  await expect(page.getByText(/无需重复提交/)).toBeVisible();
  const orders = await api(page, 'orders');
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({ productValue: 49.99, platforms: ['微博', '抖音'] });
  expect(await api(page, 'todos')).toHaveLength(1);
  await page.goto('/billing?new=1');
  await page.locator('#payment-brand').fill('小数品牌');
  await page.locator('#payment-amount').fill('0.001');
  await page.locator('form button[type=submit]').click();
  expect(await page.locator('#payment-amount').evaluate((el: HTMLInputElement) => el.validationMessage)).toContain('两位小数');
  await page.locator('#payment-amount').fill('1888.88');
  await page.locator('form button[type=submit]').click();
  await expect(page.locator('#payment-brand')).toHaveCount(0);
  expect((await api(page, 'payments'))[0].amount).toBe(1888.88);
});

test('资产慢请求无法重复提交或清空下一份草稿', async ({ page }) => {
  await registerFreshAccount(page, 'asset-race');
  await page.goto('/assets');
  const create = page.getByRole('button', { name: '新建资产' });
  await create.click();
  await page.getByLabel('资产名称').fill('第一件');
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let posts = 0;
  await page.route('**/api/assets', async route => {
    if (route.request().method() === 'POST') { posts++; await gate; }
    await route.continue();
  });
  const submit = page.locator('form button[type=submit]');
  await submit.click();
  await expect(submit).toBeDisabled();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await create.click();
  await page.getByLabel('资产名称').fill('第二件');
  release();
  await expect(page.getByText('资产创建成功')).toHaveCount(1);
  await expect(page.getByLabel('资产名称')).toHaveValue('第二件');
  expect(posts).toBe(1);
  expect(await api(page, 'assets')).toHaveLength(1);
});

test('移动端抽屉焦点、日历只读查看、切换失败和日志重试', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await registerFreshAccount(page, 'drawer');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const today = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'));
  await api(page, 'todos', { content: '当日完整的任务说明', dueDate: today });
  await page.goto('/todos');
  const menu = page.getByRole('button', { name: '打开导航菜单' });
  await menu.click();
  await expect(page.getByRole('button', { name: '关闭侧边栏' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await page.locator('aside :focus').count()).toBe(1);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await page.getByRole('button', { name: '日历' }).click();
  await page.getByRole('button', { name: '查看 ' + today + ' 日程' }).click();
  await expect(page.getByRole('dialog').getByText('当日完整的任务说明', { exact: true })).toBeVisible();
  expect((await api(page, 'todos'))[0].completed).toBe(false);
  await page.route('**/api/todos/*/toggle', route => route.fulfill({ status: 503, json: { error: '断网' } }));
  await page.getByRole('button', { name: /标记完成 当日/ }).click();
  await expect(page.getByText(/切换待办状态失败/)).toBeVisible();
  await expect(page.getByRole('button', { name: /标记完成 当日/ })).toBeVisible();
  expect(errors).toEqual([]);
  await page.route('**/api/logs?*', route => route.fulfill({ status: 503, json: { error: '断网' } }));
  await page.goto('/logs');
  await expect(page.getByText(/操作日志加载失败/)).toBeVisible();
  await page.unroute('**/api/logs?*');
  await page.getByRole('button', { name: '重试' }).click();
  await expect(page.getByText(/操作日志加载失败/)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '操作日志' })).toBeVisible();
});

test('通知正文可按 Enter 精确定位逾期账单和商单', async ({ page }) => {
  await registerFreshAccount(page, 'notification');
  const payment = await api(page, 'payments', { brand: '逾期品牌', amount: 49.99, dueDate: '2001-01-01' });
  await api(page, 'payments', { brand: '无关品牌', amount: 1 });
  await api(page, 'orders', { title: '逾期商单', submitDate: '2001-01-01' });
  await page.goto('/');
  const bell = page.getByRole('button', { name: /通知中心/ });
  await bell.click();
  await page.getByRole('button', { name: /账单逾期未收/ }).press('Enter');
  await expect(page).toHaveURL('/billing?id=' + payment.id);
  await expect(page.getByText('已定位通知账单')).toBeVisible();
  await expect(page.getByText('无关品牌')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await bell.click();
  await page.getByRole('button', { name: /商单已逾期/ }).click();
  await expect(page.getByRole('dialog', { name: '商单详情' })).toBeVisible();
});

test('编辑回退取消不丢数据，删除商单后重新进入统计清除推广费', async ({ page }) => {
  await registerFreshAccount(page, 'rollback');
  const order = await api(page, 'orders', {
    title: '推广测试', brandName: '样例', actualAmount: 800, status: 'completed',
    acceptDate: await page.evaluate(() => new Date().toLocaleDateString('sv-SE')),
  });
  await api(page, 'paid-promotions', { orderId: order.id, platform: '微博', amount: 88 });
  await page.goto('/analytics');
  const cost = page.getByText('推广费用总计').locator('..');
  await expect(cost).toContainText('¥88');
  await page.locator('aside:visible a[href="/orders"]').click();
  await page.getByRole('button', { name: '编辑商单 推广测试' }).click();
  await page.locator('#order-status').click();
  await page.getByRole('option', { name: '进行中' }).click();
  const prompt = page.waitForEvent('dialog');
  const saving = page.getByRole('button', { name: '保存', exact: true }).click();
  const confirm = await prompt;
  const message = confirm.message();
  await confirm.dismiss();
  await saving;
  expect(message).toContain('带图资产');
  expect((await api(page, 'orders'))[0].status).toBe('completed');
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '删除商单 推广测试' }).click();
  await page.getByRole('button', { name: '确认删除' }).click();
  await expect(page.getByRole('button', { name: '查看商单 推广测试' })).toHaveCount(0);
  await page.locator('aside:visible a[href="/analytics"]').click();
  await expect(cost).toContainText('¥0');
});

test('云端同步页只有保存配置生效，刷新后保留地址和用户名', async ({ page }) => {
  await registerFreshAccount(page, 'sync');
  await page.goto('/settings');
  const sync = page.getByRole('button', { name: '云端同步' });
  await sync.click();
  await expect(page.getByRole('button', { name: '保存更改' })).toHaveCount(0);
  await page.locator('#webdav-url').fill('https://dav.example.invalid/test/');
  await page.locator('#webdav-username').fill('tester');
  await page.locator('#webdav-password').fill('test-only');
  await page.locator('#webdav-interval').click();
  await page.getByRole('option', { name: '手动同步' }).click();
  await page.getByRole('button', { name: '保存配置' }).click();
  await expect(page.getByText('WebDAV 配置已保存')).toBeVisible();
  await page.reload();
  await sync.click();
  await expect(page.locator('#webdav-url')).toHaveValue('https://dav.example.invalid/test/');
  await expect(page.locator('#webdav-username')).toHaveValue('tester');
  await expect(page.locator('#webdav-interval')).toHaveText('手动同步');
});
