# KOLFlow 绿联 UGOS Pro 应用包

此目录保存 KOLFlow 的绿联 UGOS Pro 打包配置，支持 `amd64` 与 `arm64`。应用包基于项目公开的多架构 Docker 镜像制作，应用 ID 保持为 `com.panda.kolflow`，当前版本为 `1.4.11`（构建号 `0020`）。

## 应用信息

- 开发者：熊猫不是猫QAQ
- 发布者：熊猫不是猫QAQ
- 官网：https://kolflow.hicp.fun/
- 源码：https://github.com/Panda-995/KOLFlow
- 帮助文档：https://post.smzdm.com/p/a6zg63m0/
- 许可协议：https://github.com/Panda-995/KOLFlow/blob/main/LICENSE
- 隐私政策：https://github.com/Panda-995/KOLFlow/blob/main/public/privacy-policy.html
- 问题反馈：https://github.com/Panda-995/KOLFlow/issues
- Android APP：https://github.com/Panda-995/KOLFlow/releases/latest

商店上架所需的中英文描述、版本说明和链接见 `STORE_LISTING.md`。

## 安装与数据文件夹

1. 从 Release 下载符合设备架构的 UPK，在 UGOS Pro 应用中心选择手动安装。
2. 在安装配置的“数据文件夹 / Data folder”中选择有读写权限的文件夹；选择共享文件夹时，先在 UGOS Pro 应用设置中授权本应用访问该目录，数据库和业务数据会保存在此处。该选项可留空；留空继续使用应用原来的 `./data` 目录，兼容没有此参数的旧版配置。
3. 自定义 JWT 签名密钥及 6–64 位注册邀请码，完成安装。英文邀请码说明为“Please define your own 6-64 character invite code. New users must provide this code when registering.”。
4. 安装后可通过 UGOS Pro 的应用配置修改数据文件夹。请勿让应用的 Docker 配置版 与绿联应用中心版同时读写同一数据库目录。

升级时若继续使用原数据，请保持文件夹选项留空；若旧版已手动映射过目录，请选择相同的实际目录。不要选择空目录后直接开始新增业务数据。

更换目录前先导出完整备份并停用应用，把原数据目录的全部内容（包括可能存在的 `database.sqlite-wal`、`database.sqlite-shm`）复制到新目录，确认应用拥有读写权限，再修改文件夹配置并启动。也可以在新目录启动后通过 KOLFlow 导入完整备份；这会创建新的账号环境，需要按应用流程注册和恢复。文件夹选择仅改变挂载位置，不会自动搬迁旧文件。JWT 签名密钥保持不变。

### Installation and data folder

Install the UPK for your NAS architecture. In the installation wizard, use **Data folder** to select a writable folder for the database and business data, then set your JWT signing secret and registration invite code. Leave the folder blank to retain the original `./data` directory, including when upgrading an older installation without this setting. If you previously customized the mount manually, select that same directory.

To change folders, export a full backup, stop the app, copy the entire existing data directory (including any SQLite WAL/SHM files) to the new folder, and update the app configuration before restarting. Alternatively, initialize the new directory and restore a full backup through KOLFlow. Choosing a folder does not move existing files. Keep the JWT secret unchanged and do not share one database directory between app instances.

The Compose source contains Go template directives in YAML comments for UGOS Pro packaging. Use the UPK for this installation flow; for plain Docker deployments, use the repository's normal Compose file and set its host-side bind path. Never let the Docker Compose deployment and the UGOS Pro App Center installation read and write the same database folder at the same time.

## v1.4.11 更新说明

工作台新增快捷搜索，数据统计支持单月每日趋势和平台联动。统一列表筛选、分页和弹窗交互，优化长待办列表与日历性能。

UGOS Pro 版本为 1.4.11.0020。升级前请导出完整 JSON 备份，升级时沿用原数据目录。

## v1.4.10 更新说明

切换账号后阻止旧标签页提交，避免重复建单。商单回退时保留手工账单和带图资产，分期收款可核对差额。修复备份金额、CSV 多产品回导、推广费统计和待办提醒，改善手机日历及平板显示。

升级前请先导出完整 JSON 备份。首次启动时会为账单和待办增加来源标记，数据目录及备份格式保持不变。若需回退，请使用升级前的备份。 Web、Docker 和 Android 为 1.4.10，Android versionCode 17，UGOS Pro 为 1.4.10.0019。

## v1.4.9 更新说明

本版新增「费用+产品」合作类型，以及商单和模板的多产品编辑；完成商单后按件生成资产，费用独立生成账单。资产库支持每件产品最多9张图片，关于项目显示版本号。升级仅新增可空字段并保留旧数据，兼容旧版单产品、单图资产及 v2/v3/v4 备份。新版多产品和多图备份需在新版恢复；回退旧程序应使用升级前备份。Android versionCode 为 16，UGOS Pro 构建号为 `0018`。请勿让应用的 Docker 配置版 与绿联应用中心版同时读写同一数据库目录。

## v1.4.7 升级说明

本版修复 NAS 数据目录无法更改属主时的数据库启动失败；同时保留上一版本的页面切换修复，不修改 v1.4.6 数据库结构和记录。容器启动会调整本应用数据库文件的属主，再以非 root 用户运行；仍需保证所选 NAS 文件夹允许应用读写。升级前请保留旧版完整备份。新版导出格式为 v4，支持导入旧 v2/v3 备份；若回退旧程序，请使用升级前备份，不要直接导入 v4 文件。

## HTTP 与敏感信息保护

KOLFlow 保留 UGOS Pro 的 HTTP 与 HTTPS 访问方式。`1.3.0.0007` 起，HTTP 下可正常注册、登录和使用全部功能；登录、注册、修改邮箱/密码及账号注销的敏感载荷使用 RSA-OAEP-256 与 AES-256-GCM 混合加密，请求体不再出现邮箱、密码或邀请码明文。HTTPS 仍是推荐方式，用于抵御 HTTP 页面被主动中间人篡改。

## 数据导入容量

`1.3.0.0008` 将完整备份预检与导入接口的 JSON 请求体上限提升至 `100 MB`，其他 JSON API 继续保持 `10 MB` 上限。若通过自建反向代理访问 KOLFlow，请同时将代理层请求体上限配置为至少 `100 MB`。

## 构建方式

在 GitHub Actions 中手动运行 `Build UGOS Pro UPK` 工作流。工作流会分别拉取 `1.4.11-amd64`、`1.4.11-arm64` 不可变镜像，使用绿联官方 `ugcli` 校验项目并生成两个 UPK 安装包，同时生成 `SHA256SUMS-UPK`。

本地生成的镜像归档和 UPK 文件属于构建产物，不提交到 Git 仓库。

## 详情素材

PC 详情图（1854×1236）和移动端详情图（1125×2436）各三张，原图位于 `public/store-listing/`，随应用镜像进入 UPK。商店提交素材另见 Release 中的 `KOLFlow-v1.4.11-ugreen-store-assets.zip`。Docker UPK 的 `rootfs_common` 仅保留规范允许的图标和 Compose 文件。
