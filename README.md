# KOLFlow · 自媒体商单管理

[![GitHub 最新版本](https://img.shields.io/github/v/release/Panda-995/KOLFlow?label=KOLFlow)](https://github.com/Panda-995/KOLFlow/releases/latest)
![React 19](https://img.shields.io/badge/React-19-blue.svg)
![Node.js 推荐 22.12+](https://img.shields.io/badge/Node.js-22.12%2B-green.svg)
[![AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)

KOLFlow 是给内容创作者用的自托管商单管理工具。把品牌、报价、交稿日期和发布链接记在一笔商单里，交稿前看日历，结单后查回款和置换产品。服务部署在自己的 NAS 或服务器上，电脑、手机和 Android 客户端共用同一份数据。

[Docker 部署](#deployment) · [绿联 UPK](#ugos) · [Android APK](#android-app) · [商单与回款](#features) · [数据统计](#analytics) · [API](#api-docs) · [更新日志](#changes)

![仪表盘展示本月收入、月度目标、商单完成率、收入趋势和近期待办](docs/screenshots/dashboard.png)

点「本月收入」设置月度目标，点「查看日历」安排交稿。电脑端按 `Ctrl + Alt + K`，手机端点顶部放大镜，即可搜索页面和操作，例如「新建商单」或「财务入账」。所有界面截图均使用演示数据。

## 选择安装方式

| 使用场景 | 安装入口 |
| --- | --- |
| 已有 Docker 环境 | 使用 [Compose 配置](docker-compose.yml)，支持 Linux AMD64 和 ARM64。 |
| 在绿联 NAS 上安装 | 从 [最新版 Release](https://github.com/Panda-995/KOLFlow/releases/latest) 下载与处理器架构匹配的 `.upk`，在应用中心手动安装。 |
| 用手机管理商单 | 先部署上面任一服务端，再用手机浏览器访问，或下载 [Android 客户端](https://github.com/Panda-995/KOLFlow/releases/latest) 连接服务端。 |

[官网](https://kolflow.hicp.fun/) · [图文教程](https://post.smzdm.com/p/a6zg63m0/) · [反馈问题](https://github.com/Panda-995/KOLFlow/issues)

<a id="features"></a>
<a id="tutorial"></a>

## 从接单到回款

比如，品牌付 3,000 元稿费，另送一把键盘和一只鼠标。新建商单时选「费用+产品」，填入稿费，再分两行录入产品。完成商单后，账单里可以跟进 3,000 元稿费，资产库里可以分别记录键盘和鼠标的去向。

<p align="center">
  <a href="docs/screenshots/orders.png"><img src="docs/screenshots/orders.png" alt="商单管理，可按品牌、年月和状态筛选，查看交稿日期和平台" width="49%"></a>
  <a href="docs/screenshots/calendar.png"><img src="docs/screenshots/calendar.png" alt="任务与日程，按日期查看接单、交稿和待办事项" width="49%"></a>
</p>

| 操作 | KOLFlow 如何处理 |
| --- | --- |
| 新建商单 | 自动生成待办。常接的合作可以存成模板，下次套用时会生成新的单号和接单日期。 |
| 交稿、发布 | 在「Todo」的日历或列表里查排期。回到商单记录发布链接、评论和推广费用。 |
| 完成付费或直发商单 | 创建或更新关联账单。分期收款时，可以回商单详情核对差额。 |
| 完成置换或 E 卡商单 | 在资产库中管理关联资产。每件资产最多保存 9 张图片，出售后可记录成交金额和日期。 |
| 完成费用+产品商单 | 费用生成账单，产品按件生成资产。产品估值不会直接计入实收收入。 |

**改报价去商单，记回款去账单。** 修改已完成商单的金额、品牌或商品信息，可能更新关联账单和资产。单独编辑或删除账单、资产、待办，不会改动原商单。

> **删除前先看关联记录。** 改类型、回退进度或删除商单，系统会调整相应的自动记录。删除还会影响发布链接、评论和推广记录。回退或删除时会保留手工账单、已结算账单、带图资产和已售资产。只想停止催办，可以取消商单。

<a id="analytics"></a>

## 数据统计

![数据统计页面，按年份、月份和品牌筛选，展示收入趋势、平台分布、品牌收入排行和订单状态](docs/screenshots/analytics.png)

选「全年」看月度走势，选具体月份看每天的变化。趋势图可切换「收入」「商单数」「推广费」，点趋势图右上角的表格图标可查看每个周期的具体数值。

- **收入**按账单结算日和资产出售日计算。例如 12 月接单、次年 1 月收款，收入计入 1 月。
- **商单数**按接单日期计算。上面的例子里，商单仍计入 12 月。
- **平台分布**按合作平台分别计次。同一笔商单在两个平台发布，计为 1 笔商单、2 次平台合作。
- **推广费**单独统计，优先按关联商单的接单日期归入对应周期，不从总收入中自动扣除。

<a id="deployment"></a>
<a id="getting-started"></a>

## Docker 部署

仓库的 [Compose 配置](docker-compose.yml) 使用 `ghcr.io/panda-995/kolflow:latest`，支持 AMD64 和 ARM64。也可改用 Docker Hub 的 `panda995/kolflow:latest`。需要固定版本时，将镜像标签 `latest` 替换为 `1.4.11`。使用现成镜像不需要安装 Node.js。

```bash
git clone https://github.com/Panda-995/KOLFlow.git
cd KOLFlow
```

在 `docker-compose.yml` 同级新建 `.env`。下面的值都要替换，**不要沿用默认邀请码**。可用 `openssl rand -hex 32` 生成签名密钥，另设一组独立的邀请码。

```dotenv
JWT_SECRET=替换为随机生成的长密钥
INVITE_CODE=替换为自己的注册邀请码
```

```bash
docker compose up -d
docker compose ps
docker compose logs --tail=50 kolflow
```

打开 [本机首页](http://localhost:3000)，点「注册」，填写邮箱、密码和刚设置的邀请码，阅读并勾选隐私政策。部署在 NAS 上时，用 NAS 的局域网 IP 替换 `localhost`。服务状态可以通过 [健康检查](http://localhost:3000/api/health) 确认。

- **端口被占用**：将 Compose 中的 `3000:3000` 改为 `3080:3000`，浏览器改用 3080 端口。容器内部端口保持不变。
- **数据存放**：默认命名卷 `kolflow-data` 挂载到 `/app/data`。如果改为 NAS 文件夹，先确认容器可写。不要用 `docker compose down -v` 做日常更新，它会删除命名卷。
- **外网访问**：默认允许 HTTP，`CORS_ORIGIN` 默认为 `*`。建议配置有效证书及 HTTPS 反向代理，按实际访问来源设置允许列表。只有前一跳是受控代理时才设置 `TRUST_PROXY=1`，确认 HTTPS 可用后再启用 `ENFORCE_HTTPS=true`。

### 备份和升级

在「设置 → 数据管理」导出完整 JSON，另存到部署目录之外。「设置 → 云端同步」可配置 WebDAV 和自动同步周期，自动上传需要保持应用打开。CSV 用于整理表格，不建议拿它替代完整备份。

```bash
docker compose pull
docker compose up -d
docker compose ps
```

从 v1.4.10 升级至 v1.4.11 可继续使用原数据目录和配置。从 v1.4.9 或更早版本升级时，系统会给账单和待办增加来源标记。若要回退，请使用升级前的备份。导入旧备份可能补齐缺失的自动账单、资产和待办，恢复后记得抽查几笔已完成的商单。

<a id="ugos"></a>

## 绿联 UGOS Pro

1. 打开 [GitHub Release](https://github.com/Panda-995/KOLFlow/releases/latest)，x86-64 设备下载以 `amd64_` 开头的 UPK，ARM64 设备下载以 `arm64_` 开头的 UPK。安装时无需下载商店素材 ZIP。
2. 在「应用中心」选择手动安装，按向导填写 JWT 签名密钥和注册邀请码。数据文件夹留空沿用默认目录，选择共享文件夹时先授予应用读写权限。
3. 安装后从应用中心打开 KOLFlow，默认端口为 `3441`。首次使用需注册账号。

升级时保留原签名密钥和数据目录。**更换文件夹不会自动迁移数据。** 请先备份、停用应用，再按[数据目录迁移说明](ugreen/README.md)操作。请勿让 Docker 和应用中心版同时读写同一数据库目录。

<a id="android-app"></a>

## Android 客户端

<p align="center">
  <img src="docs/screenshots/mobile-orders.png" alt="手机端商单列表与交稿日期" width="32%">
  <img src="docs/screenshots/mobile-tasks.png" alt="手机端待办列表与品牌筛选" width="32%">
  <img src="docs/screenshots/mobile-analytics.png" alt="手机端收入、商单数和推广费趋势" width="32%">
</p>

从 [GitHub Release](https://github.com/Panda-995/KOLFlow/releases/latest) 下载文件名以 `-release.apk` 结尾的安装包。登录页填写完整的服务端地址，使用服务端已有账号登录。手机上的 `localhost` 指向手机自己。

| 连接方式 | 服务端地址示例 |
| --- | --- |
| Docker 默认端口 | `http://192.168.1.10:3000` |
| 绿联 UPK 默认端口 | `http://192.168.1.10:3441` |
| 已配置有效证书和反向代理 | `https://kolflow.example.com` |

将示例 IP、端口或域名替换成实际地址。外网访问请使用 HTTPS。认证字段加密无法保护 HTTP 传输中的全部业务数据。

<details>
<summary>自行构建 APK</summary>

先在仓库根目录执行 `npm ci`，准备 Node.js 22.12+、JDK 21 和 Android SDK 36。若 Gradle 使用了旧版 Java，先检查 `JAVA_HOME`。

```bash
npm run cap:sync
cd android
sh ./gradlew assembleDebug
```

Windows PowerShell 将最后一行换成 `.\gradlew.bat assembleDebug`。产物为 `android/app/build/outputs/apk/debug/app-debug.apk`。构建时可通过 `VITE_APP_DOWNLOAD_URL` 覆盖「设置 → 关于项目」中的下载地址。

</details>

## 源码开发

建议 Node.js 22.12+、npm 9+。在仓库根目录准备好前面的 `.env`，开发时不要设置 `NODE_ENV=production`。如已启动 Docker，请先停掉同端口实例或为本地服务另设 `PORT`。

```bash
npm ci
npm run dev
```

源码开发默认使用仓库根目录的 `database.sqlite`，编译后直接启动则默认使用 `build/database.sqlite`。要让两种启动方式读取同一个数据库，请在 `.env` 中指定相同的 `DATA_DIR` 绝对路径，切换前先停止原进程。

生产构建依次执行 `npm run build` 和 `npm run build:server`，设置环境变量 `NODE_ENV=production` 后运行 `node build/server.js`。

<a id="api-docs"></a>

## API 接入

在「设置 → API 设置」生成 API Key。自动化脚本优先使用外部 API。请求头使用 `Authorization: Bearer <API_KEY>`，不要把密钥放进 URL。以下示例假定已在当前终端设置 `KOLFLOW_API_KEY`：

```bash
curl -H "Authorization: Bearer $KOLFLOW_API_KEY" http://localhost:3000/api/external/orders
```

<details>
<summary>展开内部接口、外部 API 和鉴权说明</summary>

健康检查、用户检查、获取认证公钥、注册和登录无需登录令牌。其余内部接口需要 `Authorization: Bearer <token>`。登录及注册需确认隐私政策。注册、登录、修改安全设置和注销账号使用 `encryptedAuth` 加密载荷，具体格式见[客户端实现](src/lib/authEncryption.ts)。

商单、账单、品牌、资产、待办列表默认返回全部记录。可用 `?limit=50&offset=0` 分页，单页最多 1,000 条，响应头 `X-Total-Count` 返回总数。

### Authentication | 认证

```text
GET  /api/health               # 健康检查
GET  /api/auth/check-users     # 检查是否已有用户
GET  /api/auth/encryption-key  # 获取认证公钥和一次性挑战值
POST /api/auth/register        # 注册  Body: { encryptedAuth: { keyId, encryptedKey, iv, ciphertext, ... } }
POST /api/auth/login           # 登录  Body: { encryptedAuth: { keyId, encryptedKey, iv, ciphertext, ... } }
POST /api/auth/verify           # 验证 Token
DELETE /api/settings/account   # 永久注销账号，使用加密载荷提交当前密码
```

### Dashboard | 仪表盘

```text
GET    /api/dashboard                          # 收入、完成率、近期商单和待办
GET    /api/dashboard/notification-candidates  # 通知候选项，可传 today=YYYY-MM-DD
```

### Orders | 商单

```text
GET    /api/orders              # 获取全部商单
POST   /api/orders              # 创建商单（自动创建待办）
PUT    /api/orders/:id          # 更新商单（自动同步账单/资产/待办）
DELETE /api/orders/:id          # 删除商单并清理关联记录，保留手工及已结算账单、带图及已售资产
```

### Payments | 账单

```text
GET    /api/payments            # 获取全部账单
POST   /api/payments            # 创建账单
PUT    /api/payments/:id        # 更新账单
PUT    /api/payments/:id/settle # 传 settled 布尔值指定结算状态，可传 settledDate
DELETE /api/payments/:id        # 删除账单
```

### Brands | 品牌

```text
GET    /api/brands              # 获取全部品牌
GET    /api/brands/:id          # 获取单个品牌
POST   /api/brands              # 创建品牌
PUT    /api/brands/:id          # 更新品牌（支持多联系人）
DELETE /api/brands/:id          # 删除品牌，解除商单、待办、账单、资产和模板的品牌关联
```

### Assets | 资产

```text
GET    /api/assets              # 获取全部资产
GET    /api/assets/:id          # 获取单个资产和完整图库
GET    /api/assets/:id/image    # 获取首张图片，返回 JSON
POST   /api/assets              # 新建资产
PUT    /api/assets/:id          # 更新资产（名称、价值、售卖状态、图片）
DELETE /api/assets/:id          # 删除资产（已出资产自动扣减品牌收入）
```

### Todos | 待办

```text
GET    /api/todos               # 获取全部待办
POST   /api/todos               # 创建待办
PUT    /api/todos/:id/update    # 更新待办
PUT    /api/todos/:id/toggle    # 切换完成状态
DELETE /api/todos/:id           # 删除待办
```

### Comments | 评论

```text
GET    /api/comments/:orderId   # 获取商单评论
POST   /api/comments            # 添加评论  Body: { orderId, content }
DELETE /api/comments/:id        # 删除评论
```

### Logs | 操作日志

```text
GET    /api/logs                # 获取操作日志，默认最近 100 条，支持 limit 和 offset
DELETE /api/logs                # 清空操作日志
```

### Publish Links | 发布链接

```text
GET    /api/publish-links/:orderId    # 获取商单发布链接
POST   /api/publish-links             # 添加发布链接  Body: { orderId, url, platform? }
POST   /api/publish-links/batch       # 批量添加发布链接
PUT    /api/publish-links/:id         # 更新发布链接
DELETE /api/publish-links/:id         # 删除发布链接
```

### Paid Promotions | 付费推广

```text
GET    /api/paid-promotions                    # 获取推广记录，可用 ?orderId=:orderId 筛选
POST   /api/paid-promotions                    # 添加付费推广记录  Body: { orderId, platform, amount }
DELETE /api/paid-promotions/:id                 # 删除付费推广记录
```

### Data Import/Export | 数据导入导出

```text
GET    /api/data/export          # 导出当前用户全部数据（JSON）
POST   /api/data/import/preview  # 预检完整备份数据（JSON）
POST   /api/data/import          # 导入完整备份数据（JSON）
POST   /api/data/orders          # JSON 批量导入商单，传入 { data: [...] }
POST   /api/data/orders/file     # 导入 .xlsx 或 .csv 商单文件（multipart/form-data，字段名 file）
POST   /api/data/clear           # 清空当前用户业务数据
```

完整备份的预检与导入接口支持最大 `100 MB` 的 JSON 请求体；其他 JSON API 继续保持 `10 MB` 上限。若在 KOLFlow 前部署反向代理，还需要将代理层的请求体上限配置为至少 `100 MB`。

> **恢复前先导出当前数据。** JSON 和 WebDAV 都使用整包快照。恢复时先预检，确认后整包恢复，不会合并两台设备上的改动。若 WebDAV 提示云端文件已变更，先分别保留本地和云端备份，再决定使用哪个版本。历史副本保存在 `kolflow_backups/`，最多保留 10 份。

### Settings | 设置

```text
GET    /api/settings            # 获取用户设置
PUT    /api/settings            # 更新昵称、头像、简介、商单提醒和报告偏好
PUT    /api/settings/security   # 用加密载荷修改邮箱或密码，修改时均需提供 oldPassword
POST   /api/settings/apikey     # 生成 API Key
```

### Reports | 报表

```text
GET    /api/report/:type        # 获取上一个完整周/月的统计报表（weekly/monthly，北京时间）
```

### Order Templates | 商单模板

```text
GET    /api/order-templates                    # 获取模板列表
POST   /api/order-templates                    # 创建模板
PUT    /api/order-templates/:id                # 更新模板
DELETE /api/order-templates/:id                # 删除模板
POST   /api/order-templates/:id/create-order   # 一键创建全新商单
```

### External API | 外部 API（API Key 鉴权）

所有外部 API 请求都需在请求头传入 `Authorization: Bearer <API_KEY>`。不要把 API Key 写入 URL。

```text
GET    /api/external/orders          # 获取商单列表
POST   /api/external/orders          # 创建商单
PUT    /api/external/orders/:id      # 更新商单
DELETE /api/external/orders/:id      # 删除商单
GET    /api/external/todos           # 获取待办列表
POST   /api/external/todos           # 创建待办
PUT    /api/external/todos/:id       # 更新待办
GET    /api/external/payments        # 获取账单列表
POST   /api/external/payments        # 创建账单
PUT    /api/external/payments/:id    # 更新账单
DELETE /api/external/payments/:id    # 删除账单
GET    /api/external/brands          # 获取品牌列表
POST   /api/external/brands          # 创建品牌
PUT    /api/external/brands/:id      # 更新品牌
DELETE /api/external/brands/:id      # 删除品牌
GET    /api/external/publish-links/:orderId  # 获取商单发布链接
POST   /api/external/publish-links   # 添加发布链接
DELETE /api/external/publish-links/:id       # 删除发布链接
GET    /api/external/settings        # 读取个人资料与提醒设置
GET    /api/external/logs            # 查询操作日志，可用 limit 指定条数
GET    /api/external/statistics      # 获取统计数据
GET    /api/external/export          # 导出数据（包含商单、账单、品牌、资产、推广记录等）
```

通过外部 API 创建或更新商单时，多件产品使用 `products` 数组，单件产品仍可传 `productName` 和 `productValue`。费用+产品商单使用 `type: "paid_product"`，稿费填写在 `actualAmount` 中。

</details>

<a id="tech-stack"></a>

## Tech Stack | 技术栈

| Category | 分类 | 技术 |
|----------|------|------|
| Frontend | 前端 | React 19, TypeScript, Tailwind CSS |
| Backend | 后端 | Express, better-sqlite3 |
| State | 状态 | Zustand |
| Charts | 图表 | Recharts |
| UI | 组件 | Lucide React, Motion |
| Data | 数据处理 | read-excel-file / csv-parse (商单文件导入), multer (文件上传) |
| Security | 安全 | bcrypt, JWT, helmet, express-rate-limit |
| Mobile | 移动端 | Capacitor (Android) |
| Deployment | 部署 | Docker / Docker Compose, UGOS UPK, Capacitor (Android APK) |

---
<a id="changes"></a>
## 更新日志

### 2026-12-31 · v1.4.11

- 工作台集中展示收入、目标进度和近期任务，支持用 `Ctrl + Alt + K` 搜索页面和操作，手机端导航同步调整。
- 数据统计支持按月查看每日趋势，在收入、商单和推广指标间切换，联动查看平台分布和品牌明细。修正跨年统计和平台较多时的展示问题。
- 统一搜索、筛选、分页、空状态和错误提示。弹窗打开和关闭时保留焦点衔接，并适配系统的减少动态效果设置。
- 长待办列表分批显示，日历按日期索引任务。修复同时创建多笔商单时列表排序不稳定的问题。
- Web、Docker 和 Android 为 1.4.11，Android versionCode 18，UGOS Pro 为 1.4.11.0020。[下载安装包与校验文件](https://github.com/Panda-995/KOLFlow/releases/tag/v1.4.11)

### 2026-12-13 · v1.4.10

- 修复多标签页切换账号后旧草稿可能写入新账号的问题。新建商单重试时复用同一请求标识，避免重复创建。关联列表加载失败时可单独刷新。
- 商单回退或删除时保留手工账单、已结算账单、带图资产和已售资产。商单详情可核对分期收款差额，取消商单后停止催办，重开时复用自动任务。
- 修复备份恢复时带千分位或货币符号的金额被清零、撤销结算时误填预计日期，以及删除商单后推广费仍计入统计的问题。账单和 E 卡支持两位小数，CSV 回导保留多件产品和价值。
- 新商单默认使用当天接单日期，可筛选历史未填日期的商单。手机日历轻触可查看完整日程，通知可直接定位商单和账单。改善窄屏筛选、平板金额显示、键盘导航和日志加载失败提示。
- 云端同步页统一使用「保存配置」。官网补全 Docker 部署所需的密钥和邀请码配置。
- 升级前请先导出完整 JSON 备份。首次启动时会为账单和待办增加来源标记，数据目录及备份格式保持不变。若需回退，请使用升级前的备份。
- Web、Docker 和 Android 为 1.4.10，Android versionCode 17，UGOS Pro 为 1.4.10.0019。

<details><summary>历史版本</summary>

### 2026-10-22 · v1.4.9

- 商单新增「费用+产品」合作类型，可同时填写合作费用与赠送产品；置换和费用+产品支持多件产品，完成商单后按件生成资产，费用独立生成待结算账单。
- 商单模板同步支持新类型及多件产品；已出售资产、已结算账单和已有产品图片保留，重复保存不重复生成资产。
- 资产库支持每件产品最多9张图片，可批量选择、预览和逐张删除；关于项目显示当前构建版本。
- 升级仅新增可空字段，保留旧商单、单图资产及 v2/v3/v4 备份读取。新版多产品及多图备份应在新版恢复；如需回退旧程序，请使用升级前的备份。
- Android versionCode 16，UGOS Pro 1.4.9.0018。

### 2026-10-15 · v1.4.8

- 在绿联应用更新说明、安装目录提示和上架描述中明确提醒：请勿让应用的 Docker 配置版 与绿联应用中心版同时读写同一数据库目录；同步提供英文说明。
- 用户状态和加密公钥公开接口分别限流，避免连续访问登录或注册页面时因共用额度被误判为服务端断线。
- 数据库结构、备份格式和数据目录默认行为不变。Android versionCode 15，UGOS Pro 1.4.8.0017。

### 2026-09-24 · v1.4.7

- 修复 NAS 挂载目录拒绝 `chown` 时的 `SQLITE_CANTOPEN` 重启循环。容器先检查数据、WAL/SHM 与上传目录的实际读写能力，并优先使用可写的普通用户；必要时使用容器管理员，完全不可写时明确报错。
- 绿联应用可在系统设置中授权共享文件夹；安装时仍可选数据目录，保留旧目录和数据格式。普通 Docker 镜像也使用相同权限适配。
- Android versionCode 14，UGOS Pro 1.4.7.0016。

### 2026-09-24 · v1.4.6

- 修复侧边栏切换后的页面外框闪现：加载卡片与正式内容使用独立元素，避免边框、阴影、背景串入页面动画。
- 增加桌面与移动端逐帧切换回归，保留键盘导航焦点。
- 数据库、API、备份格式不变，原有数据目录继续使用；Android versionCode 13，UGOS Pro 1.4.6.0015。

### 2026-09-23 · v1.4.5

- **交互与加载**：优化页面按需加载、列表分页、手机导航、弹窗和错误重试；完善账号切换时的状态隔离。
- **数据与备份**：修正金额及品牌关联处理，增强完整备份和 WebDAV 同步。导出格式升级为 v4，继续支持 v2/v3 导入。
- **安全与升级**：新增密码修改后的会话撤销；容器以非 root 用户运行，保留旧数据并处理历史 SQLite 文件权限。
- **版本**：Android versionCode 12，UGOS Pro 1.4.5.0014。升级前保留旧版备份；回退旧程序应使用旧版备份，不应导入新版 v4 文件。

### 2026-09-21 · v1.4.4

- **依赖安全**：更新上传、CSV/XML 解析及查询参数解析依赖，修复依赖审计发现的已知漏洞。
- **周期通知**：周报统计上一完整周（周一至周日），月报统计上一个完整月，统一按北京时间切换周期。
- **通知与统计**：修正标题、实际报告周期的已读标识和统计图标签；页面保持打开时自动检查周期变化，重新聚焦时补查。关闭应用时不会发送系统推送。
- **版本**：Web / Docker / Android `1.4.4`，Android `versionCode 11`，UGOS Pro `1.4.4.0013`。数据库结构、备份格式及应用 ID 保持不变。

### 2026-09-11 · v1.4.3

- **安装配置**：同步修正英文邀请码提示；新增中英文数据文件夹选择，可在安装时指定保存位置。
- **升级兼容**：文件夹留空沿用原来的数据目录；换目录前停用应用并复制数据，或导入完整备份。安装与迁移步骤见 [绿联应用包说明](ugreen/README.md#安装与数据文件夹)。
- **版本**：Web / Docker / Android `1.4.3`，Android `versionCode 10`，UGOS Pro `1.4.3.0012`。数据库结构、备份格式及应用 ID 保持不变。

### 2026-09-11

- **安装说明**：注册邀请码提示改为“请自定义6-64位邀请码”，后半句保持不变。
- **版本**：Web / Docker / Android `1.4.2`，Android `versionCode 9`，UGOS Pro `1.4.2.0011`。
- **兼容性**：邀请码规则、业务逻辑、数据库、备份格式、应用 ID 及数据路径保持不变。

### 2026-09-07

- **应用视觉**：更新网页、UGOS Pro 和 Android 图标及启动画面；替换 PC 和移动端详情图各三张。
- **上架资料**：按现有功能重写中英文描述，提供独立的上架素材压缩包；详情原图随镜像包含在 UPK 中。
- **升级兼容**：保持数据库结构、备份格式、应用 ID 和数据挂载路径不变；保留旧版本镜像，Android 沿用已有签名。
- **版本**：`1.4.1`，Android `versionCode 8`，UGOS Pro `1.4.1.0010`。

### 2026-08-26

- **周期数据通知修复**: 周报/月报通知会随商单、账单、资产和推广费变化刷新，展示报告起止日期、完成商单数、已结算收入、待收金额与推广费；接口失败时显示可重试提示，不再静默为空。
- **精确周期统计**: 点击周期通知会携带周/月起止日期进入统计页，所有概览、趋势、平台、状态和品牌数据按同一周期筛选。
- **商单模板**: 新增模板创建、编辑、删除和一键创建商单；重复使用模板时生成独立商单号、当天接单日期与待办，并保持品牌数据联动。
- **旧数据兼容**: 完整备份升级为 v3 并包含商单模板；仍可导入不含模板的 v1/v2 备份，缺失模板按空集合处理。
- **发布与验证**: 版本升级至 `1.4.0`，Android `versionCode` 升级为 `7`，UGOS Pro 升级为 `1.4.0.0009`；新增可复跑的 Playwright 发布测试及 Android Release 工作流。
- **依赖安全更新**: 升级 React Router、PostCSS、brace-expansion 等依赖的安全补丁，npm 官方 registry 审计结果为 `0 vulnerabilities`。

### 2026-07-26

- **完整数据导入容量修复**: 将完整备份预检与导入接口的 JSON 请求体上限定向提升至 `100 MB`，解决包含大量 Base64 资产图片的新版备份在导入时出现 `413 Request Entity Too Large` 的问题；其他 JSON API 继续保持 `10 MB` 上限，超限时返回明确的中文提示。
- **回归验证与发布更新**: 新增请求体边界回归测试，验证超过 `10 MB` 的完整备份可以进入预检、普通接口仍会拒绝同等大小的请求；Android `versionCode` 升级为 `6`，同步重建 Android APK、UGOS Pro `1.3.0.0008` 双架构 UPK，并更新 GitHub Release 全部资产。

### 2026-07-22

- **账单日期拆分**: 账单新增“预计收款日期”和“实际结算日期”；点击已结算时记录当天的本地日期，并保留原预计收款日期。
- **通知与周期报告**: 商单到期提醒开关正式生效，通知中心新增账单逾期提醒和每周/每月数据汇总，报告频率可持久化保存。
- **WebDAV 自动备份**: 自动备份调整为应用级任务，应用打开时可在任意页面按周期执行；配置、会话密码和上次同步时间均按用户隔离。
- **备份与导入增强**: 备份增加版本号和导出时间；导入前展示数据结构、记录数和冲突预检，自动重新映射与其他用户冲突的记录 ID、商单号及关联数据，导入后立即刷新前端状态。
- **API Key 多用户隔离**: 修复 API Key 重复与串号问题，历史重复 Key 会自动换新，并增加数据库唯一约束。
- **品牌重命名修复**: 品牌重命名后同步更新商单、账单、待办和素材中的关联名称，并防止同一用户创建重名品牌。
- **内外部 API 一致性**: 统一待办、账单、品牌和发布链接的内部 API 与外部 API 校验、错误码和用户数据范围，并修正外部 API 认证路由优先级。
- **本地日期修复**: 修复账单、素材出售、商单派生记录、导出文件和日期筛选中的 UTC 时区偏差。
- **账号资料一致性**: 资料邮箱与登录邮箱保持同步，普通资料页不再直接修改登录邮箱。
- **HTTP 兼容与敏感认证加密**: 推翻“禁用 HTTP”的错误实现，恢复网页端与 Android App 的 HTTP 页面、服务地址、注册、登录和全部业务功能；登录、注册、修改邮箱/密码及账号注销改用 RSA-OAEP-256 与 AES-256-GCM 混合加密，请求体不再出现邮箱、密码和邀请码明文；增加两分钟有效的一次性挑战值，密文不可重放，并从 JWT 与认证响应中移除邮箱字段。HTTPS 仍用于抵御主动中间人篡改。
- **安全与测试**: 加强金额、日期、资产状态、待办内容和 HTTP/HTTPS 发布链接校验，升级 Capacitor 及多项依赖安全补丁；新增 15 项回归测试，并通过 TypeScript 检查、前端构建和服务端构建。
- **Android 与 Release 更新**: Android `versionCode` 升级为 `5`，重新同步最新 Web 资源并构建 APK；GitHub Release 同步更新 Android APK、UGOS Pro `1.3.0.0007` 双架构 UPK、SHA-256 校验文件和发布说明。

### 2026-07-17

- **合规入口补全**: “设置－关于项目”新增隐私政策、个人信息“双清单”、投诉举报、隐私负责人邮箱和 APP 下载/更新入口；下载地址支持通过 `VITE_APP_DOWNLOAD_URL` 在构建时替换。
- **隐私政策细化**: 按业务功能逐项说明个人信息处理目的、方式、范围及必要性，补充运营者基本情况、已收集个人信息清单、第三方共享清单、用户权利和投诉举报渠道。
- **账号注销落地**: “设置－账号安全”新增密码验证与二次确认的永久注销入口，服务端事务删除账号及其全部关联业务数据。
- **HTTPS 传输加固**: Android 关闭明文网络流量并仅接受有效 HTTPS 服务地址；生产部署可通过 `ENFORCE_HTTPS=true` 拒绝 HTTP API 请求。
- **绿联双架构重建**: 重新构建并发布 `amd64`、`arm64` 镜像及多架构 `latest` 清单，并基于新镜像生成 UGOS Pro 双架构 `1.3.0.0004` 应用包。
- **Release 资产更新**: GitHub Release 更新为 `1.3.0.0004` 双架构 UPK 与当前 Android APK；绿联构建工作流新增可选 Release 发布参数，避免构建产物只保留在 Actions Artifacts。
- **分支与镜像清理**: 仓库分支收敛为仅保留 `main`；GHCR 与 Docker Hub 同时保留 `latest` 多架构清单、各版本 tag 及其 `amd64`、`arm64` 子镜像（历史版本不会被自动删除）。

### 2026-06-30

- **绿联 NAS / UGOS Pro 包更新**: 重新打包 UGOS Pro 应用安装包 `1.3.0.0003`，提供 `amd64` 与 `arm64` 两个 UPK 文件，并已同步上传到 GitHub Release。
- **绿联内打开 404 修复**: 将绿联 Docker 应用的 `open_type` 从 `inner` 调整为 `tab`，避免在绿联应用中心直接打开时走系统内置 nginx 页面导致 `404 Not Found`；安装新版后会通过应用端口打开 KOLFlow。
- **发布信息补全**: UPK 包继续保留许可协议、源码链接、隐私政策字段，图标沿用项目原始 `public/app.png`，未生成新图标；Release Notes 已补充 SHA-256 校验信息。

### 2026-06-24

- **隐私政策确认**: 登录与注册必须阅读并勾选隐私政策，前端提交和服务端认证接口均执行校验
- **登录限流调整**: 登录与注册接口由每 15 分钟 5 次调整为最多 60 次失败尝试，成功请求不计入限制
- **资产库图片优化**: 资产列表不再一次性传输全部原图，图片按可视区域加载；新上传图片会自动缩放并压缩为 WebP
- **开源协议更新**: 项目改用 GNU Affero General Public License v3.0（AGPL-3.0-only）
- **作者名称统一**: 项目作者名称统一为“熊猫不是猫QAQ”
- **Android 版本更新**: 应用版本升级至 1.3.0，并重新构建 Android APK

### 2026-06-05

- **单向数据联动规则**: 明确以商单详情为主数据，商单变更会同步关联待办、账单和资产；账单、资产、待办可独立存在，编辑或删除不会反向修改或删除商单
- **商单派生数据修复**: 已完成商单修改品牌、金额、商品名称或商品价值时，会按商单详情同步关联账单/资产；类型或状态变更会按当前商单重新整理对应下游数据
- **商单 API 兼容修复**: 内部创建/更新商单接口补齐 `status` 和 `expectedAmount` 字段传递，接口直接创建已完成商单时也会正确触发账单或资产同步
- **旧版导入兼容增强**: 旧备份缺少账单、资产或待办时，导入后会按商单自动补齐；表格/JSON 商单导入统一字段映射和数据补齐逻辑
- **安全与稳定性修复**: 修复账号安全接口未登录访问可能导致服务端崩溃的问题；账单结算不再覆盖备注字段；API Key 生成失败会正确抛出错误
- **统计口径统一**: 品牌收入排行和报告收入统一按已结算账单与已售资产计算，不再直接使用已完成商单金额作为收入
- **访问与 Docker 部署优化**: CORS 默认支持 HTTP/HTTPS 域名、局域网和 Android App 访问；Docker GitHub Actions 优先发布 GHCR，Docker Hub 改为配置 secrets 后可选同步
- **前端细节修复**: 导出文件释放 Blob URL，复制功能优先使用 Clipboard API，日历周起始日统一为周一，品牌新增失败会正确反馈
- **验证记录**: 已通过 TypeScript 检查、前端构建、服务端构建、依赖审计和临时生产实例 API 流程测试

### 2026-06-04

- **安全依赖修复**: 升级 `react-router-dom` / `react-router` 到 `7.16.0`，官方 npm registry 审计结果为 `0 vulnerabilities`
- **密码修改加固**: 服务端强制要求修改密码时提供并校验 `oldPassword`，避免绕过前端直接改密
- **旧数据导入兼容**: 导入发布链接、评论、付费推广记录时会校验并映射有效商单 ID，旧备份缺少关联商单时自动跳过无效记录，避免整次导入失败
- **外部 API 同步增强**: 外部商单接口支持 `productName` / `productValue`，完成置换/E卡商单时自动创建资产；外部导出接口新增 `assets`
- **字段清空修复**: 商单更新支持清空品牌、接单日期、提交日期、平台列表，并支持金额更新为 `0`；外部账单接口同样支持金额清零与字段清空
- **资产事务修复**: 资产新建、更新、删除与品牌收入调整改为事务处理，降低资产状态和品牌收入不一致风险
- **月报范围修复**: 月报统计范围改为本月 1 日至当天，并使用本地日期格式，避免时区导致日期偏移
- **Android 安全与构建**: Android 关闭自动备份，减少本地敏感存储被系统备份带走的风险；已执行 `npm run cap:sync` 并重新构建 Debug APK

### 2026-05-31

- **资产库手动新建**: 资产库新增“新建资产”，支持手动录入资产名称、品牌、价值和售卖状态；手动资产会自动生成资产编号并兼容旧版数据结构
- **资产品牌选择修复**: 新建资产品牌选择改为可见下拉列表，支持选择已有品牌、不关联品牌或手动输入品牌
- **通知中心增强**: 通知中心新增一键清除全部通知，并修复通知面板点击关闭逻辑导致按钮不稳定的问题
- **搜索与筛选增强**: 账单、商单、资产库统一增强搜索、品牌筛选和年月筛选；账单按创建日期筛选，商单按接单日期筛选，资产按创建日期筛选
- **筛选统计联动**: 账单金额统计和资产总价值会随当前搜索、品牌与年月筛选实时联动
- **数据导入兼容**: 导入旧版备份时兼容 `publishDate/deadline`、字符串平台、旧账单状态和资产旧字段，避免升级后筛选数据缺失
- **安全依赖修复**: 替换无修复版本的 `xlsx` 解析链路，商单文件导入改为支持 `.xlsx` / `.csv`，并修复旧资产缺少 `orderId` 时无法导入的问题
- **安全审计验证**: 使用官方 npm registry 执行 `npm audit --audit-level=moderate`，当前依赖审计结果为 `0 vulnerabilities`
- **Android App 构建**: 已重新同步 Capacitor Android 工程并构建 Debug APK，移动端包含本次资产库、筛选和通知更新
- **Android 构建升级**: Capacitor 升级到 v8，Android 构建链路升级到 Gradle 8.13 / Android Gradle Plugin 8.13，构建环境改为 JDK 21+
- **Android 构建验证**: 使用 JDK 21 + Gradle 8.13 完成 Debug APK 构建验证，生成 `android/app/build/outputs/apk/debug/app-debug.apk`
- **Docker 构建加固**: GitHub Actions Docker 发布增加 manifest/pull 校验并提升旧版 Docker/NAS 拉取兼容性，README 补充 `manifest unknown` 排查说明

### 2026-05-30

- **付费推广追踪**: 新增付费推广模块，支持记录每个商单在不同平台的付费推广费用
- **商单详情页增强**: 商单弹窗详情页新增付费推广记录面板，支持添加/删除推广记录，自动关联平台选项
- **统计分析扩展**: 仪表盘新增付费推广费用卡片，趋势图增加推广成本折线，月度统计包含推广费用维度
- **报表 API 增强**: 统计报表接口返回付费推广数据（`paidPromotionTotal`、`paidPromotions`），支持按年月/品牌筛选
- **导入导出兼容**: 数据导入导出包含付费推广记录，支持完整数据迁移
- **外部 API 更新**: 外部 API 接口同步支持付费推广数据
- **数据库扩展**: 新增 `paid_promotions` 表（id, orderId, userId, platform, amount, createdAt）

### 2026-05-21

- **年月筛选**: 商单页面新增按年/月查看功能，月份筛选依据接单日期；账单页面新增按年/月查看功能，月份筛选依据账单创建日期
- **账单统计联动**: 账单页已结算、待结算、总金额和列表会随年份/月度筛选同步变化
- **Android 构建更新**: 已重新构建 Web 资源并同步到 Android 工程，移动端包包含最新筛选功能
- **README 展示调整**: 将项目使用教程提前到顶部区域，并补充作者公众号与什么值得买主页

### 2026-05-20

- **Android App**: 新增 Capacitor Android 客户端，App 端登录支持填写服务端地址，复用 Web 端账号体系
- **局域网访问**: 服务端监听 `0.0.0.0:3000`，支持同一局域网手机浏览器和 App 访问
- **移动端网络修复**: App 内普通接口和文件导入走 Capacitor 原生 HTTP 能力，减少 WebView 网络限制导致的连接失败
- **App 图标与名称**: Android App 名称为 `KOLFlow`，图标使用 `public/app.png`
- **数据清空稳定性**: 清空数据改为事务处理，并确保 SQLite 外键约束在异常时恢复
- **生产错误响应**: 生产服务补充统一 JSON 错误处理中间件，避免 API 异常返回 HTML 错误页
- **文档更新**: 补充 Android 构建、服务端地址、局域网访问和数据导入导出接口说明

### 2026-05-15

- **资产收入统计**: 资产库已出金额全面计入收入统计，仪表盘和统计页面的总收入、月度趋势、品牌排行均包含资产已出收入
- **资产总价值优化**: 资产库总价值计算改为自留资产按原价值、已出资产按实际售出金额分别统计
- **数据联动完善**: 资产标记为"已出"后自动更新品牌总收入，确保品牌维度的收入数据完整
- **品牌页修复**: 修复品牌统计未监听资产数据变化导致收入不实时更新的问题
- **统计页修复**: 修复平均客单价计算包含资产收入导致虚高的问题，修复全年模式环比对比错误
- **资产删除修复**: 删除已出资产时自动扣减品牌收入，保持数据一致性
- **README 展示图**: 添加 GitHub 项目展示图到 README 置顶位置
- **文档完善**: 补充操作日志功能说明，API 文档从 3 类扩展到 12 类完整接口，技术栈补充 UI 组件、数据处理、移动端等模块

### 2026-05-14

- **资产库**: 新增资产库模块，管理置换合作和E卡合作获得的产品资产
- **售卖状态追踪**: 资产支持标记"自留"或"已出"，已出可填写已出金额
- **E卡合作类型**: 商单新增E卡合作类型，按面值管理，完成时自动计入资产库
- **置换产品管理**: 置换类型商单支持填写产品名称和产品价值
- **类型变更数据同步**: 商单类型变更时自动同步关联数据（账单/资产），确保数据一致性
- **E卡资产展示**: 资产库中E卡与置换产品差异化展示，E卡使用京东E卡专属图片
- **导入导出兼容**: 全面兼容老版本数据导入导出，新增字段均有默认值

### 2026-05-12

- **品牌多联系人**: 品牌管理支持添加多个联系人，每个联系人可独立设置姓名、电话和备注
- **联系人备注**: 支持为每个联系人添加备注信息（如"负责商务对接"）
- **搜索增强**: 品牌搜索支持按联系人姓名、电话、备注进行模糊搜索
- **数据兼容**: 旧版单联系人数据自动迁移为新格式，无缝升级

### 2026-05-11

- **商单-账单金额联动**: 修改商单金额时自动同步更新关联账单金额
- **账单金额编辑修复**: 修复账单手动修改金额时的校验报错问题
- **字段更新逻辑优化**: 修复 `||` 运算符导致的空值覆盖问题，改用严格的 `undefined` 判断

### 2026-04

- **使用教程**: 添加值得买平台详细使用教程链接
- **赞赏支持**: README 中添加赞赏码和小程序码
- **认证流程优化**: 优化 JWT 认证和 API Key 鉴权逻辑
- **发布链接功能**: 修复发布链接批量添加和复制功能
- **UI 组件修复**: 修复服务器启动和前端 UI 组件问题

### 2026-03

- **Docker 多架构支持**: 支持 amd64 / arm64 双架构自动构建
- **GitHub Actions CI**: 添加自动构建 Docker 镜像的工作流
- **中英双语 README**: README 全面支持中英文双语展示
- **许可证说明**: 完善项目许可证说明（当前许可证已于 2026-06-24 更新为 AGPL-3.0）

### 更早版本

- **核心功能**: 仪表盘、商单管理、待办日历、账单管理、品牌管理、资产库、数据统计
- **数据联动**: 创建商单自动生成待办、商单完成自动创建账单/资产、类型变更双向同步、删除品牌自动清理关联数据
- **API 系统**: 内部 RESTful API + 外部 API Key 鉴权体系
- **主题外观**: 支持多套主题配色（熊猫黑/深海蓝/森林绿/落日橙/薰衣紫）切换
- **剪贴板功能**: 修复复制到剪贴板兼容性问题

</details>

## License | 许可证

本项目由 **熊猫不是猫QAQ** 以 **GNU Affero General Public License v3.0**
（`AGPL-3.0-only`）开源。

您可以依照 AGPL-3.0 的条款使用、修改与再分发本项目。若您修改本项目并通过网络向用户提供服务，
必须向这些用户提供该运行版本的完整对应源代码，并保留相同许可证及版权声明。

详细许可证内容请查看 [LICENSE](LICENSE) 文件。

---

## Author | 作者

**熊猫不是猫QAQ**

- GitHub: https://github.com/Panda-995
- Email: 676096193@qq.com
- 公众号：熊猫不是猫QAQ
- 什么值得买主页：https://zhiyou.smzdm.com/member/9256201282/

---

## Support | 支持

如果这个项目对你有帮助，欢迎赞赏支持！

<table align="center">
  <tr>
    <td align="center">
      <img src="public/赞赏码.png" width="200" alt="赞赏码">
      <br>
      <sub>赞赏码</sub>
    </td>
    <td align="center">
      <img src="public/小程序.jpg" width="200" alt="小程序码">
      <br>
      <sub>小程序码</sub>
    </td>
  </tr>
</table>

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/Panda-995">熊猫不是猫QAQ</a>
</p>
