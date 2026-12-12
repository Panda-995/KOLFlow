import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';
import type { SqliteMasterRow, TableInfoRow } from './dbRows.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dataDir = process.env.DATA_DIR || path.join(__dirname, '../../');
const dbPath = path.join(dataDir, 'database.sqlite');

if (!fs.existsSync(path.dirname(dbPath))) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
}

const db = new Database(dbPath);

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    displayName TEXT,
    avatar TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS brands (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    name TEXT NOT NULL,
    industry TEXT,
    contact TEXT,
    phone TEXT,
    contacts TEXT,
    totalOrders INTEGER DEFAULT 0,
    totalIncome REAL DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    orderNo TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    expectedAmount REAL DEFAULT 0,
    actualAmount REAL DEFAULT 0,
    brandName TEXT,
    platforms TEXT,
    publishDate TEXT,
    deadline TEXT,
    acceptDate TEXT,
    submitDate TEXT,
    productName TEXT,
    productValue REAL DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_templates (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    name TEXT NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    actualAmount REAL DEFAULT 0,
    brandName TEXT,
    platforms TEXT,
    productName TEXT,
    productValue REAL DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS publish_links (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL,
    userId TEXT NOT NULL,
    platform TEXT NOT NULL,
    url TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (orderId) REFERENCES orders(id),
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS paid_promotions (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL,
    userId TEXT NOT NULL,
    platform TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (orderId) REFERENCES orders(id),
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    orderNo TEXT,
    brand TEXT,
    amount REAL NOT NULL,
    type TEXT DEFAULT 'pending',
    date TEXT,
    dueDate TEXT,
    settledDate TEXT,
    method TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    orderId TEXT NOT NULL,
    orderNo TEXT,
    brandName TEXT,
    productName TEXT NOT NULL,
    productValue REAL DEFAULT 0,
    image TEXT,
    saleStatus TEXT DEFAULT 'keep',
    soldAmount REAL DEFAULT 0,
    soldDate TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    content TEXT NOT NULL,
    priority TEXT DEFAULT 'medium',
    category TEXT,
    completed INTEGER DEFAULT 0,
    dueDate TEXT,
    orderId TEXT,
    brandId TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE NOT NULL,
    displayName TEXT,
    email TEXT,
    bio TEXT,
    orderReminder INTEGER DEFAULT 1,
    weeklyReport INTEGER DEFAULT 0,
    avatar TEXT,
    apiKey TEXT,
    reportFrequency TEXT DEFAULT 'weekly',
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    action TEXT NOT NULL,
    entityType TEXT,
    entityId TEXT,
    details TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    orderId TEXT NOT NULL,
    content TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );
`);

// Migrations for existing tables - add userId column if not exists
// 获取第一个实际用户的 ID 作为默认值，避免多用户数据混乱
let defaultUserId = '1';
try {
  const firstUser = db.prepare('SELECT id FROM users LIMIT 1').get() as { id: string } | undefined;
  if (firstUser) {
    defaultUserId = firstUser.id;
  }
} catch (e) {
    console.warn('查询用户设置失败，使用默认值:', e instanceof Error ? e.message : e);
  }

const migrations = [
  { table: 'brands', column: 'userId', type: `TEXT NOT NULL DEFAULT "${defaultUserId}"` },
  { table: 'orders', column: 'userId', type: `TEXT NOT NULL DEFAULT "${defaultUserId}"` },
  { table: 'payments', column: 'userId', type: `TEXT NOT NULL DEFAULT "${defaultUserId}"` },
  { table: 'todos', column: 'userId', type: `TEXT NOT NULL DEFAULT "${defaultUserId}"` },
  { table: 'activity_logs', column: 'userId', type: `TEXT NOT NULL DEFAULT "${defaultUserId}"` },
  { table: 'comments', column: 'userId', type: `TEXT NOT NULL DEFAULT "${defaultUserId}"` },
];

for (const migration of migrations) {
  const columns = db.prepare(`PRAGMA table_info(${migration.table})`).all() as TableInfoRow[];
  const columnNames = columns.map(c => c.name);
  if (!columnNames.includes(migration.column)) {
    db.exec(`ALTER TABLE ${migration.table} ADD COLUMN ${migration.column} ${migration.type};`);
  }
}

// 会话撤销：修改密码时递增 tokenVersion，使旧 JWT 立即失效
const userColumns = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
const userColumnNames = userColumns.map(c => c.name);
if (!userColumnNames.includes('tokenVersion')) {
  db.exec('ALTER TABLE users ADD COLUMN tokenVersion INTEGER NOT NULL DEFAULT 0;');
}

// Ensure settings has userId column
const settingsColumns = db.prepare("PRAGMA table_info(settings)").all() as TableInfoRow[];
const settingsColumnNames = settingsColumns.map(c => c.name);
if (!settingsColumnNames.includes('userId')) {
  db.exec(`ALTER TABLE settings ADD COLUMN userId TEXT;`);
  // Create unique index for userId
  try {
    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_settings_userId ON settings(userId);`);
  } catch (e) {
    console.warn('创建索引时出现警告（可能已存在）:', e instanceof Error ? e.message : e);
  }
}

// Ensure all columns exist in settings (for migrations)
const columns = db.prepare("PRAGMA table_info(settings)").all() as TableInfoRow[];
const columnNames = columns.map(c => c.name);

const requiredColumns = [
  { name: 'displayName', type: 'TEXT' },
  { name: 'email', type: 'TEXT' },
  { name: 'bio', type: 'TEXT' },
  { name: 'orderReminder', type: 'INTEGER DEFAULT 1' },
  { name: 'weeklyReport', type: 'INTEGER DEFAULT 0' },
  { name: 'avatar', type: 'TEXT' },
  { name: 'apiKey', type: 'TEXT' },
  { name: 'reportFrequency', type: "TEXT DEFAULT 'weekly'" }
];

for (const col of requiredColumns) {
  if (!columnNames.includes(col.name)) {
    db.exec(`ALTER TABLE settings ADD COLUMN ${col.name} ${col.type};`);
  }
}

// API Key 必须唯一。升级旧数据库时保留第一条，其他重复记录生成新 Key。
export const generateUniqueApiKey = (): string => {
  let apiKey: string;
  do {
    apiKey = crypto.randomBytes(12).toString('hex');
  } while (db.prepare('SELECT 1 FROM settings WHERE apiKey = ?').get(apiKey));
  return apiKey;
};

const ensureUniqueApiKeys = db.transaction(() => {
  const duplicateKeys = db.prepare(`
    SELECT apiKey
    FROM settings
    WHERE apiKey IS NOT NULL AND apiKey <> ''
    GROUP BY apiKey
    HAVING COUNT(*) > 1
  `).all() as Array<{ apiKey: string }>;

  const duplicateRows = db.prepare('SELECT rowid FROM settings WHERE apiKey = ? ORDER BY rowid ASC');
  const replaceApiKey = db.prepare('UPDATE settings SET apiKey = ? WHERE rowid = ?');
  for (const { apiKey } of duplicateKeys) {
    const rows = duplicateRows.all(apiKey) as Array<{ rowid: number }>;
    for (const row of rows.slice(1)) {
      replaceApiKey.run(generateUniqueApiKey(), row.rowid);
    }
  }
});

ensureUniqueApiKeys();
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_settings_apiKey
  ON settings(apiKey)
  WHERE apiKey IS NOT NULL AND apiKey <> ''
`);

// 账单日期拆分：旧版 date 在待结算时表示截止日期，已结算时表示结算日期。
const paymentColumns = db.prepare("PRAGMA table_info(payments)").all() as Array<{ name: string }>;
const paymentColumnNames = new Set(paymentColumns.map(column => column.name));
if (!paymentColumnNames.has('dueDate')) {
  db.exec('ALTER TABLE payments ADD COLUMN dueDate TEXT;');
}
if (!paymentColumnNames.has('settledDate')) {
  db.exec('ALTER TABLE payments ADD COLUMN settledDate TEXT;');
}
db.exec(`
  UPDATE payments
  SET dueDate = CASE WHEN type = 'pending' THEN date ELSE dueDate END
  WHERE dueDate IS NULL;

  UPDATE payments
  SET settledDate = CASE WHEN type = 'settled' THEN date ELSE settledDate END
  WHERE settledDate IS NULL;
`);

// Ensure publish_links table exists
const publishLinksExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='publish_links'").get() as SqliteMasterRow | undefined;
if (!publishLinksExists) {
  db.exec(`
    CREATE TABLE publish_links (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      userId TEXT NOT NULL,
      platform TEXT NOT NULL,
      url TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (userId) REFERENCES users(id)
    )
  `);
}

// Ensure publish_links has userId column
const publishLinksColumns = db.prepare("PRAGMA table_info(publish_links)").all() as TableInfoRow[];
const publishLinksColumnNames = publishLinksColumns.map(c => c.name);
if (publishLinksColumnNames.length > 0 && !publishLinksColumnNames.includes('userId')) {
  db.exec(`ALTER TABLE publish_links ADD COLUMN userId TEXT NOT NULL DEFAULT "${defaultUserId}";`);
}

// Ensure paid_promotions table exists for older versions
const paidPromotionsExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='paid_promotions'").get() as SqliteMasterRow | undefined;
if (!paidPromotionsExists) {
  db.exec(`
    CREATE TABLE paid_promotions (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      userId TEXT NOT NULL,
      platform TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (userId) REFERENCES users(id)
    )
  `);
}

// Only claim legacy payments whose activity history proves their origin.
if (!paymentColumnNames.has('generated')) {
  db.transaction(() => {
    db.exec(`ALTER TABLE payments ADD COLUMN generated INTEGER NOT NULL DEFAULT 0;
      UPDATE payments SET generated = 1
      WHERE (userId, id) IN (SELECT userId, entityId FROM activity_logs WHERE entityType = 'payment' AND action = 'auto_create');`);
  })();
}

// Ensure todos has orderId and brandId
const todoColumns = db.prepare("PRAGMA table_info(todos)").all() as TableInfoRow[];
const todoColumnNames = todoColumns.map(c => c.name);
if (!todoColumnNames.includes('orderId')) {
  db.exec('ALTER TABLE todos ADD COLUMN orderId TEXT;');
}
if (!todoColumnNames.includes('brandId')) {
  db.exec('ALTER TABLE todos ADD COLUMN brandId TEXT;');
}
if (!todoColumnNames.includes('generated')) {
  db.transaction(() => {
    db.exec(`ALTER TABLE todos ADD COLUMN generated INTEGER NOT NULL DEFAULT 0;
      UPDATE todos SET generated = 1 WHERE orderId IS NOT NULL AND content LIKE '商单任务:%';`);
  })();
}
if (!todoColumnNames.includes('category')) {
  db.exec('ALTER TABLE todos ADD COLUMN category TEXT;');
}

// Ensure orders has acceptDate and submitDate (迁移旧字段)
const orderColumns = db.prepare("PRAGMA table_info(orders)").all() as TableInfoRow[];
const orderColumnNames = orderColumns.map(c => c.name);
if (!orderColumnNames.includes('acceptDate')) {
  db.exec('ALTER TABLE orders ADD COLUMN acceptDate TEXT;');
  db.exec("UPDATE orders SET acceptDate = publishDate WHERE acceptDate IS NULL AND publishDate IS NOT NULL;");
}
if (!orderColumnNames.includes('submitDate')) {
  db.exec('ALTER TABLE orders ADD COLUMN submitDate TEXT;');
  db.exec("UPDATE orders SET submitDate = deadline WHERE submitDate IS NULL AND deadline IS NOT NULL;");
}

// Ensure brands has contacts column and migrate existing data
const brandColumns = db.prepare("PRAGMA table_info(brands)").all() as TableInfoRow[];
const brandColumnNames = brandColumns.map(c => c.name);
if (!brandColumnNames.includes('contacts')) {
  db.exec('ALTER TABLE brands ADD COLUMN contacts TEXT;');
  const brandsWithContact = db.prepare('SELECT id, contact, phone FROM brands WHERE contact IS NOT NULL OR phone IS NOT NULL').all() as Array<{ id: string; contact: string | null; phone: string | null }>;
  const updateStmt = db.prepare('UPDATE brands SET contacts = ? WHERE id = ?');
  for (const brand of brandsWithContact) {
    const contactEntry = {
      id: crypto.randomUUID(),
      name: brand.contact || '',
      phone: brand.phone || '',
      note: ''
    };
    updateStmt.run(JSON.stringify([contactEntry]), brand.id);
  }
}

// Ensure orders has productName and productValue columns
if (!orderColumnNames.includes('productName')) {
  db.exec('ALTER TABLE orders ADD COLUMN productName TEXT;');
}
if (!orderColumnNames.includes('productValue')) {
  db.exec('ALTER TABLE orders ADD COLUMN productValue REAL DEFAULT 0;');
}

// Additive, idempotent migration: legacy fields remain readable by older clients.
for (const [table, column] of [['orders', 'products'], ['order_templates', 'products'], ['assets', 'images'], ['assets', 'orderProductId']]) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as TableInfoRow[];
  if (!columns.some(item => item.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} TEXT`);
}

// Ensure assets has saleStatus and soldAmount columns
const assetColumns = db.prepare("PRAGMA table_info(assets)").all() as TableInfoRow[];
const assetColumnNames = assetColumns.map(c => c.name);
if (!assetColumnNames.includes('saleStatus')) {
  db.exec("ALTER TABLE assets ADD COLUMN saleStatus TEXT DEFAULT 'keep';");
}
if (!assetColumnNames.includes('soldAmount')) {
  db.exec('ALTER TABLE assets ADD COLUMN soldAmount REAL DEFAULT 0;');
}
if (!assetColumnNames.includes('soldDate')) {
  db.exec('ALTER TABLE assets ADD COLUMN soldDate TEXT;');
}

// ========== 性能优化：创建索引 ==========
const createIndexes = () => {
  const indexes = [
    // 用户相关索引
    'CREATE INDEX IF NOT EXISTS idx_orders_userId ON orders(userId)',
    'CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)',
    'CREATE INDEX IF NOT EXISTS idx_orders_createdAt ON orders(createdAt)',
    'CREATE INDEX IF NOT EXISTS idx_order_templates_userId ON order_templates(userId)',
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_order_templates_user_name ON order_templates(userId, name COLLATE NOCASE)',
    'CREATE INDEX IF NOT EXISTS idx_brands_userId ON brands(userId)',
    'CREATE INDEX IF NOT EXISTS idx_payments_userId ON payments(userId)',
    'CREATE INDEX IF NOT EXISTS idx_payments_type ON payments(type)',
    'CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(date)',
    'CREATE INDEX IF NOT EXISTS idx_payments_dueDate ON payments(dueDate)',
    'CREATE INDEX IF NOT EXISTS idx_payments_settledDate ON payments(settledDate)',
    'CREATE INDEX IF NOT EXISTS idx_todos_userId ON todos(userId)',
    'CREATE INDEX IF NOT EXISTS idx_todos_dueDate ON todos(dueDate)',
    'CREATE INDEX IF NOT EXISTS idx_todos_completed ON todos(completed)',
    'CREATE INDEX IF NOT EXISTS idx_todos_upcoming ON todos(userId, completed, dueDate)',
    'CREATE INDEX IF NOT EXISTS idx_activity_logs_userId ON activity_logs(userId)',
    'CREATE INDEX IF NOT EXISTS idx_activity_logs_createdAt ON activity_logs(createdAt)',
    'CREATE INDEX IF NOT EXISTS idx_comments_orderId ON comments(orderId)',
    'CREATE INDEX IF NOT EXISTS idx_paid_promotions_userId ON paid_promotions(userId)',
    'CREATE INDEX IF NOT EXISTS idx_paid_promotions_orderId ON paid_promotions(orderId)',
    // 复合索引
    'CREATE INDEX IF NOT EXISTS idx_orders_userId_status ON orders(userId, status)',
    'CREATE INDEX IF NOT EXISTS idx_payments_userId_type ON payments(userId, type)',
  ];

  let failCount = 0;

  indexes.forEach(indexSql => {
    try {
      db.exec(indexSql);
    } catch (e) {
      failCount++;
      console.error('索引创建失败:', indexSql, e);
    }
  });

  if (failCount > 0) {
    console.error(`警告: ${failCount} 个索引创建失败，可能影响查询性能`);
  }
};

createIndexes();

export default db;
