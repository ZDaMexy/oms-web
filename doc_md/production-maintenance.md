# OMS 原版 osu-web 试运行维护

当前状态为**已部署待真人验收**。运行和回退以[当前来源](#当前来源与运行位置)为准。产品功能沿用 2026-11-04 [玩家服务发布](oms-player-services-20261104.md#生产发布)，准确身份见下表。

2026-11-12 共享主机整机迁移至 `47.95.29.3`（旧 `39.105.55.78` 已停止），运行身份、备份与回退边界不变；当前主机 / SSH 别名 / 数据安全取[共享迁移镜像](../../homepage-website/doc_md/other/shared-server-migration-20261112.md)。下表路由配置文件名（如 `39.105.55.78.conf`）随镜像沿用，不代表当前公网 IP。客户端原生页面与固定 OMSIR 的来源继续取 [Client Bridge](../../../oms-server/oms_client_bridge_md/doc_md/mainline/dev-progress.md)，网站发布不生成 Windows 发行包。

现行 HTTP 包、直接回退和固定维护包见下表。共享主机的最新安全配置与核验取 [11 月 19 日双站镜像](../../homepage-website/doc_md/other/shared-server-security-20261119.md)，Python 和 PHP 的运行时来源分别取 [11 月 1 日维护](server-agent-security-20261101.md#当前运行时与应用来源)和 [10 月 22 日安全修复](architecture-security-review-20261022.md#全量修复实施)。[11 月 2 日冷归档](storage-offload-20261102.md)记录当时的迁出清单。备份、盘账和各类恢复取[日备份与外取](#日备份与-f-盘外取)，旧发布、失败和当次验证按[日期化记录](README.md#日期化实施与发布证据)读取。

## 当前来源与运行位置

下表以当前激活的 HTTP 包为准。Python 和 PHP 运行时沿用 11 月 1 日和 10 月 22 日的维护版本。产物、备份与同库核验见表内切换记录。操作前复核实际 `current`、unit 与 manifest。

| 对象 | 最近发布记录的实际身份 |
| --- | --- |
| HTTP / 网页运行包 | `/opt/oms-ir/current` → `/opt/oms-ir/releases/1012fd3e12f8-946d6edce522`，[2026-12-15 16:00:42 CST 切换](#2026-12-15-谱包内搜索与连续查谱) |
| 服务源码 | Backend `1012fd3e12f81942ba39c765a28c80d0e4b81541`，账号、成绩、社区由 FastAPI / SQLite 管理，独立目录进程读取公开谱面资料 |
| 原版页面源码 | Web `946d6edce5226d511a508952d0b61c850949fc6a`，Laravel `13.46.0` 与 Symfony HttpFoundation `8.1.14` |
| 上一应用回退 | `/opt/oms-ir/releases/c4c752eaf1fe-946d6edce522`，[12 月 15 日 15:43:10 版](#12-月-15-日三次应用切换) |
| 固定维护代码 | `/opt/oms-ir/releases/d1f052b93a81-22b4ee54f237`；日备份 unit 直接指向此包，不能随 HTTP 回退覆盖或当闲置目录清理 |
| OMS / helper Python 与 BT | 2026-11-01 已切至 Python 3.12.16 / 3.13.18；公共 base、独立 venv、BT 模板指纹及新 full plan roots 只取 [运行时权威记录](server-agent-security-20261101.md#当前运行时与应用来源) |
| 源码 / 旧设计回退来源 | `d1f052b93a81-e6fdf914cb04` 已迁入[冷归档](storage-offload-20261102.md)，服务器没有展开目录；原 F 盘保全职责保持。回退先取回并核验，再用已修复运行时重新准备 |
| 实际业务库 | `/var/lib/oms-ir/ir.db` / schema3 / 22表；该次发布保留同一 dev / inode，无生产 raw 恢复或样本数据迁入 |
| 全量公开历史 | `/opt/oms-ir/archives/lr2ir-v3-public-1-e8f5702701bb5382b93ec572815e07306b9017b124fee505152e47723ac0acdd.db`；只读25,562,325存储摘要 / 334,117谱面，其中25,560,957合格摘要，隔离行不参与榜 |
| PHP 环境 | `/opt/oms-web/runtime/php85-0069de279481`；独立 oms-web 用户，只读 `/app`，库版本与实际进程校验取[10 月 22 日安全收据](architecture-security-review-20261022.md#全量修复实施)；BT旧PHP8.2仍masked |
| 当前可写缓存 / 日志 | `/var/cache/oms-web/1012fd3e12f8-946d6edce522/production-r1`，bootstrap 和 storage 私有，PHP 日志沿原位置 |
| 实际 OMS 路由 | 宝塔 `39.105.55.78.conf` 与 `extension/39.105.55.78/oms-ir.conf` 配对；共享 Nginx、个人站、证书、ACME规则保留 |

上述 Web / Backend 是运行提交，文档 HEAD、历史取证和外置检查工具各自记录。客户端当前模式、谱面来源与排行范围取[原生服务合同](../../../oms-server/dev_bridge_md/doc_md/mainline/client-native-services.md)，10 月 11 日服务配套取[当时发布](client-native-services-20261011.md)。直接登录与待交沿各自来源。旧 ppy API 为空且总开关为 false，开发客户端从 F 工作区用 VS Code 非调试验收。Windows 发行按下载页的公开版本读取。

线上插件为 beatoraja 0.8.8／0.8.9、LR2oraja build11611350155、ED v0.4.0、OpenLR2 v260915 x86／x64。0.8.9 使用独立固定适配器，已核真实宿主子进程和隔离合成成绩。真实游玩、原生界面和玩法矩阵按[验收说明](../../../oms-server/oms-backend/adapters/ACCEPTANCE.md)登记。

## 2026-12-15 谱包内搜索与连续查谱

- 点开[《FREEDOM DiVE》](https://oms.zdamexy.work/beatmaps?ruleset=bms&md5=c7162d0b3db809c2e562a67ecc321a1a&sha256=ec159b1c25c9d6cb4d421134cf3d3dfa71058d52875e1184edb8e9ea54919c82)的 196 个难度，搜 `Grand Finale` 留 1 张，搜 `morio` 留 7 张。也可按文件名找。7K 列表同包有 132 张。公网还从 [32 张谱的 mania 包](https://oms.zdamexy.work/beatmaps?ruleset=mania&sid=2609797&bid=5843630)搜 `Night of Nights`，选中 BID 5843600。输入只筛本包，点选才换谱。
- 浏览器后退时复用同一标签页刚离开的列表，恢复展开项、包内关键词和位置。主动提交、换条件或刷新会重查。公网连续打开两张详情并返回，同一页只查一次。另核对 PMS 与 mania 第二页（`cursor=55`）。
- 复用列表后，连续退出两张未读完的详情，紧接着搜另一首仍会遇到 429。[目录服务](../../../oms-server/oms-backend/doc_md/mainline/changelog.md#2026-12-15-退出详情后释放目录查询)已修复。Edge、Firefox、WebKit 在本机复核。16:00 切换后，公网 Edge 390 像素宽按原次序退出 BID 5526025、5603946，立即搜 `2570112`，7K、10K 均首次返回 200。见 `public-slots-check.log`。

### 12 月 15 日三次应用切换

按北京时间从 `c4c752eaf1fe-1c7061dd09d3` 顺次切换。故障时先按[同库回退](#当前应用维护与回退)还原上一行应用及配套配置。每次的短名对应本机 `artifacts/maintenance-20261215/<短名>-final-package/` 和服务器 `/var/backups/oms-maintenance/oms-web-<短名>-20261215/receipt.json`。各包的运行文件、公开源码条目和 SHA-256 均按本次构建核对。

| 切换时间和短名 | 激活版本 | 安装包字节和 SHA-256 | F 盘核验的前后备份 |
| --- | --- | --- | --- |
| 15:29:03 [picker](https://github.com/ZDaMexy/oms-web/actions/runs/49487074247) | `c4c752eaf1fe-7ba4b1693cec` | 75,046,538 · `328211d5868bdd40c93ec7bee19f6d7b238bdcebc7e3030a7761278b32adac1e` | 15:28:37、15:29:19 |
| 15:43:10 [revisit](https://github.com/ZDaMexy/oms-web/actions/runs/49489494680) | `c4c752eaf1fe-946d6edce522` | 75,058,660 · `e2974e983123c44d59b0b1aea7ab7a50fb0f7a07b7d63583b9c08a5c91d388ec` | 15:42:47、15:43:25 |
| 16:00:42 [slots](https://github.com/ZDaMexy/oms-backend/commit/1012fd3e12f81942ba39c765a28c80d0e4b81541) | `1012fd3e12f8-946d6edce522` | 75,059,023 · `1bc6bc2ed71663d0760e3ee26ef0747e596d097c0b109cab9ecc096ad22781cc` | 16:00:20、16:00:58 |

三次均保留同一业务库、schema 3 和 22 表。首次运行文件 9,807 个，后两次 9,809 个。最后一次只变更两个目录模块和对应源码包。三版各有 4,019 个公开源码条目，公网源码包依次为 26,992,254、26,992,342、26,992,624 B。核对资源、字体、六个插件、游客查询、定时器、两站证书和跳转、个人主页及 Shiro 进程。三次各移除 24 个已核对的临时传输文件。

## 2026-12-15 按键型打开谱面并返回原位置

北京时间 14:16:35 从 `c4c752eaf1fe-e8f6ba7f2ae9` 切至 `c4c752eaf1fe-1c7061dd09d3`。[源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49477218606)。本机 `artifacts/maintenance-20261215/keymode-final-package/` 运行包 74,951,501 B，SHA-256 `915323e9993846e9a615d8b657e02c8928b954f10ccc70f122bb6dfb0c866a23`。服务器 `/var/backups/oms-maintenance/oms-web-keymode-20261215/` 保留四个服务定义、Nginx include 和同库回退收据。

- [筛选 7K](https://oms.zdamexy.work/beatmapsets?ruleset=mania&source=sayobot&q=2570112&keys=mania_7k)后，封面、歌名、艺术家和详情按钮打开卡片首个匹配难度。此前《My Feelings》和《tout est bien》会分别打开包内第一张 10K、4K。公网确认对应 7K 为 BID 5719425 和 5882372。键数筛选期间输入谱包编号按筛选列出难度，未选键数仍可直接进包。
- 浏览器后退会回到原来那首歌，并保留展开的难度。此前 390 像素窗口的列表从 2,557 像素跳回顶部。本机 Edge、Firefox、WebKit 和公网 Edge 核过歌名与展开项。公网首次回展开项等待超时，未取得原因。复查记录见 `public-return-recheck-rows.json`，还核对了第二页、原游标和 PMS。隔离站访问 Ginger 曾失败，PMS 在本机回放公开响应后另验公网。
- 9,803 个运行文件中，变化限于谱面列表脚本、资源清单和对应源码包。核过 4,018 个源码条目、现用 8 个资源和旧列表脚本、字体、26,989,046 B 对应源码及 6 个插件。14:16:11、14:16:49 固定维护备份在 F 盘核过，原业务库仍为 schema 3、22 表。游客、定时器、双站证书与跳转、个人主页正文、Nginx 和 Shiro 进程复查通过。14:19:12 清除已比对的 24 个传输文件。

## 2026-12-15 难度表翻页、搜索与复制链接

北京时间 12:32:05 从 `35a201a0ff8e-9d1d53cd1f4d` 切至 `c4c752eaf1fe-e8f6ba7f2ae9`。[官网源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49462899904)。本机 `artifacts/maintenance-20261215/link-final-package/` 的发布包 74,948,437 B，SHA-256 `3b03208c1d8b08e7bf77f7844d009f635c8853ab956ae707d74018ba6459c1c3`。切换与回退配置见主机 `/var/backups/oms-maintenance/oms-web-link-20261215/`。

- 原先直接进入难度表显示 20 首，下一页从第 51 首开始。现在直接打开、翻页和刷新默认每页 50 首，指定页长也一致。表内关键词匹配曲名与作者，MD5 用至少前 8 位。4,776 首的 normal2 表搜「3」，结果由 4,173 首变为 190 首。前 8 位和完整散列仍命中同一首。逐表核对 56 张表的前两页，网页和接口都与原表一致。
- 本机 Edge、Firefox、WebKit 和公网 Edge 实测跳页、刷新、查榜后返回及越界链接。表内筛选与页码保留，单曲成绩另起第 1 页。公网还核过《Crisp Day》的 PMS 难度、自动与 Ginger 来源，以及 32 张 mania 谱中的 BID 5843600。浏览器隔离测试截取「复制难度链接」交给剪贴板的内容，未写系统剪贴板。拒绝写入时可手动复制。复查取本机 `table-search-tables.json`、`online-table-paging.json` 与 `live-links-copied.json`。
- 4,018 个源码条目和 9,802 个运行文件通过核验。Backend 比上一应用只多两处文档改动。公网核过本版 8 个资源、前版 5 个不同的文件、字体、26,987,054 B 源码包、6 个插件和游客访问。12:31:41 和 12:32:19 的固定备份均在 F 盘通过来源、摘要、解压、完整性、外键和结构核对。业务库设备号与 inode 未变，仍为 schema 3、22 表。两个域名、主站正文和证书检查通过。三个应用服务运行，三个备份定时器等待。12:34:29 已清理 24 个传输文件。

## 2026-12-15 谱包标识与难度显示

北京时间 09:03:41 从 `b0ff45af60b7-62d0b4d2daa1` 切至 `35a201a0ff8e-9d1d53cd1f4d`。[对应 Web 源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49427620462)。本机 `artifacts/maintenance-20261215/clean-final-package/` 的运行包 74,849,915 B，SHA-256 `72d8d3622ba352d8f8b8a52092d9e824eab2f22823755580c679b26234541f94`。配对配置及切换收据在 `/var/backups/oms-maintenance/oms-web-clean-20261215/`。本次未执行回退。

- [目录进程](../../../oms-server/oms-backend/doc_md/mainline/changelog.md#2026-12-15-谱包标识与难度显示)修正两处来源信息。616 与请求的 SHA-256 冲突时，谱包标识不再含下载地址。Ginger 缺少副标题时只显示谱面文件名，保留作者填写的斜线。616 仍不可用，冲突用受控响应验证。
- 公网 Edge 在 375 和 1360 像素下打开《BOUNCE THE TECH》，核过 21 个同包链接，点选第三张 `_sp_iriss_btt_03_sph.bme`。选择后对应新 MD5 与 SHA-256，保留 `download_source=ginger`，无横向溢出、写请求、下载或页面错误。游客进入、重新聚焦和刷新各查一次身份，均返回 401 与 `no_session`，没有续期。取同批 `clean-picker.json`、`clean-switched-*.png` 和 `clean-read-*.log`。
- 核过 291 个编译输入、529 个资源、75 个锁定的 PHP 生产依赖。9,797 个运行文件只换了目录解析和 26,984,694 B 的公开源码包。4,019 份随包源码中 4 份变化。公网核对 8 个现用资源、字体、源码包与 6 个插件。
- 09:03:04 和 09:04:13 的固定维护备份均在 F 盘核过来源、摘要、解压、完整性、外键与结构。同一业务库仍为 schema 3、22 表。三个应用服务正常，其他服务进程未变。09:07:49 清完 24 个传输文件，根盘可用 29,202,923,520 B。06:08 完成的[定时全备](#2026-12-15-自动备份复核)早于这次切换。

## 2026-12-15 全站导航与脚本体积

北京时间 01:58:57 从 `e6c2a59e2657-258701b8effa` 切至 `b0ff45af60b7-62d0b4d2daa1`。[官网检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49352636125)。本机 `artifacts/maintenance-20261215/navigation-final-package/` 的运行包为 74,845,250 B，SHA-256 `08518dcd20105dacff4007ec937c1ab4a9ba2d9b3103d0ac02f644dcdb09f004`。配对配置取 `/var/backups/oms-maintenance/oms-web-navigation-20261215/`。本次没有演练回退。

- 移除未使用的全局依赖和页脚监听。导航与滚动定位沿用样式表中的导航高度。隔离站用 Edge、Firefox、WebKit 比较，16 个谱包在 4 种宽度和 4 个滚动位置的新旧列表一致。另核过连续跳转、加载提示取消与后退恢复。
- 公网 Edge 首次打开首页，5 个脚本和样式文件的响应正文合计从 269,133 B 降至 227,824 B，减少 15.35%。解码后从 1,005,772 B 降至 875,608 B。375、899、900、1360 像素下实测菜单开合、导航高度和内容宽度。桌面初次截图顶部单通道相差至多 1 级，重测与旧版逐像素一致。手机截图一致。
- 公网核过游客身份、社区列表与未登录发帖入口，未发送写请求。沿用[来源切换用例](#2026-12-15-谱面来源故障与身份核对)，两种屏宽均保留第 3 页、成绩来源和原谱散列，仍能从失效的 616 换至 Ginger Rush。
- 核过 291 个前端输入、529 个资源、9,797 个运行文件和 4,019 个随包源码条目。保留上版全部散列资源。公网逐项比对 8 个现用资源、7 个旧脚本、字体、26,981,861 B 对应源码包及 6 个插件。Backend 生产依赖导出与业务代码未变。75 个 PHP 生产依赖符合锁文件，Composer 安装记录仅项目自身引用变化。
- 01:58:26 和 01:59:12 的固定维护备份已在 F 盘核过来源、摘要、解压、完整性、外键及表结构。同一业务库仍为 schema 3、22 表。双站证书与跳转、续期入口、个人主页正文、Nginx 和 Shiro 进程均未变。应用正常，三个定时器等待运行。02:00:50 移除核过摘要的 24 个传输文件，根盘可用 29,503,303,680 B。

## 2026-12-15 谱面来源故障与身份核对

北京时间 00:47:37 从 `0faaf5126a9c-6b5611031ac4` 切至 `e6c2a59e2657-258701b8effa`。[官网源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49338168793)。本机 `artifacts/maintenance-20261215/source-recovery-final-package/` 中运行包 74,687,036 B，SHA-256 `e4347b0e9b682af15ff8ebeffaac9449e9406a94268c669284388be34d38eaa3`。同库回退配置保存在 `/var/backups/oms-maintenance/oms-web-source-recovery-20261215/`。本次没有演练回退。

- 公网 Edge 375 和 1360 像素下，打开指定 616、OMS 成绩来源和第 3 页的《Crisp Day》详情。切换前手选 Ginger Rush 会回第 1 页并重查榜单。切换后说明 616 暂不可用，保留重试。手选 Ginger Rush 后显示同包 11 个难度，MD5、SHA-256、来源范围和第 3 页均保留。各宽度只读取一次榜单和一次谱包详情，没有下载、写入或页面错误。
- 616 首页、表目录、搜索和按 MD5 取谱均返回 502。单个来源失败时仍可能收到 200，网页逐源展示状态。隔离站另在 320、375 和 1360 像素核过重试、未知来源和只有散列冲突的响应。候选选择和无效筛选的返回值见[谱面 API](../../../oms-server/dev_bridge_md/doc_md/subline/oms-player-site/catalog-api.md#bms-详情与自动下载)。
- 核对 9,789 个运行文件，保留上一版脚本。公网核过 8 个现用资源、2 个旧脚本、字体、26,983,684 B 的对应源码包及 6 个插件。双站证书与跳转、续期入口、个人主页正文、Nginx 和 Shiro 进程均未变。00:49:18 移除核过摘要的 24 个传输文件，根盘可用 29,552,832,512 B。
- 00:47:06、00:47:55 两次固定维护备份均在 F 盘核过来源、摘要、解压、SQLite 完整性、外键与结构。业务库设备号和 inode 未变，schema 3、22 表。服务与三个定时器恢复运行。

## 2026-12-14 社区回复楼层

北京时间 22:17:47，从 `d59f2a5fb4a2-96a057419dec` 切至 `0faaf5126a9c-6b5611031ac4`。[官网源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49305422596)。本机 `artifacts/development-20261214/thread-position-final-package/` 内包为 74,661,412 B，SHA-256 `4bc455e94bbb6f7895124d270f62d0bd417e6711f2c951e774b3bc5bcf27060b`。同库回退用 `/var/backups/oms-maintenance/oms-web-thread-position-20261214/` 的四个服务定义、Nginx include 和收据，保留当前安全设置。上一版缺楼层字段，回退后跨页回复需手动翻页查找。

- 隔离站 Edge 375 像素下发表第 21 条回复和随后编辑都留在第 2 页。每页 3 条时第 22 条打开第 8 页。1360 像素下每页 2 条，写入第 23 条后截断响应，追加两条再以原文重试仍回到第 12 页。无效楼层保留草稿。收据、删除占位和兼容性见[社区合同](../../../oms-server/dev_bridge_md/doc_md/subline/oms-community/constraints.md#回复)。
- 公网只读核对社区列表、新帖页面和游客入口，两种宽度均加载 `app.489ac3c2.js`，未登录不能发布。查玩家、排行及谱面成绩返回 200。真实账号发帖、编辑和跨端查看仍待验收。
- 编译有三条资源体积提示。核过 9,787 个运行文件和 4,021 个源码条目。公网回读 8 个现用资源、上版主脚本、字体、26,981,180 B 源码包及 6 个插件，摘要一致。两处健康检查通过。个人主页正文、双站证书、跳转和续期路径检查结果未变。
- 22:17:22 与 22:18:04 固定备份在 F 盘通过来源、gzip、摘要、SQLite 完整性、外键与结构核对。业务库仍为原设备和 inode，schema 3，22 表。四服务自动重启数均为 0，三个备份定时器已恢复等待。22:19 清掉核过摘要的 24 个传输文件，根盘可用 29,602,222,080 B。新包的定时云端备份尚未到触发时间。

## 2026-12-14 谱面来源与社区草稿

北京时间 21:18:07，从 `685516ce0605-811e867d8044` 切至 `d59f2a5fb4a2-96a057419dec`。[官网源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49294245195)。F 盘 `artifacts/development-20261214/catalog-community-package/` 包 74,656,173 B，SHA-256 `80528cdaa5aa61b7f05af93283ed7bb903dd68ded087b7afdd8365f6e9c831c4`。服务端与上一版运行内容相同。直接回退配对使用 `/var/backups/oms-maintenance/oms-web-catalog-community-20261214/` 的四个服务定义、Nginx include 和收据，保留业务库和现行安全配置。回退后重试发帖前先核对是否已发布。

- 公网 Edge 在 375 和 1360 像素下从 Ginger Rush 的 PMS 搜索切到 616。关键词保留，键型已清除。616 当时返回 502，手动重试仍用原来源，返回可恢复 PMS。旧链接同时指定 616 与键型时，点「清除键型筛选」才发查询。切换同包难度保留手选下载源、目标 MD5 和 SHA-256，改回自动后解除选源。另按[原生服务合同](../../../oms-server/dev_bridge_md/doc_md/mainline/client-native-services.md#页面与导航)复核开发版七条网页链接。游客有无主题偏好均正常，未发送续期或社区写请求。
- 本机隔离账号发帖、回复，服务已写入后截断浏览器所见响应。改字再撤销并重试，修复前两次均为 201，修复后为 201 和 200，后者返回原 ID 与重复标志。另验输入后换号、主动改归属、本人编辑删除、他人权限与删除占位。草稿范围见[社区合同](../../../oms-server/dev_bridge_md/doc_md/subline/oms-community/constraints.md)。公网只核游客提交禁用，真人写入待验。
- 编译有三条资源体积提示。核对 9,786 个运行文件、4,021 个源码条目，公网核 8 个现用资源、上一版改名的 4 个脚本、字体、26,978,285 B 源码包、6 个插件和两处健康地址。两站 HTTPS、证书指纹、HTTP 跳转和不存在的续期路径返回一致，个人主页正文未变。
- 21:17:31 与 21:20:01 的固定备份在 F 盘核过来源、gzip、摘要、SQLite 完整性、外键和结构。schema 3、22 表，业务库设备号与 inode 未变。四服务重启计数为 0，三个备份定时器恢复等待。21:21 清掉 24 个传输文件后根盘可用 29,650,972,672 B。本次未验证新包的定时云端回读。

## 2026-12-14 游客身份与续期

北京时间 19:08:33，从 `8db37aff126f-f3451de30f1a` 切至 `685516ce0605-811e867d8044`。[官网源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49271135084)。F 盘 `artifacts/development-20261214/session-package/` 包为 74,629,408 B，SHA-256 `b2be8f1cf2ca6c1ad5223fe01924ec83e13fd36564ce90a3a3faae46bae778d1`。同库回退用 `/var/backups/oms-maintenance/oms-web-session-20261214/` 的四个服务定义、Nginx include 和收据配对恢复，保留业务库与受修复运行时。

- [账号合同](../../../oms-server/dev_bridge_md/doc_md/subline/oms-ir/constraints.md#http-与账号)区分无会话和失效凭据。Edge 公网两轮分别用 1360 像素无 cookie 和 375 像素带主题偏好的独立游客。每轮打开首页、触发一次窗口焦点、普通刷新。每个窗口保留三次身份查询，续期请求从三次减到零。带主题偏好时，查人及读排名范围从 401 恢复到 200，单谱榜仍为 200。见 `guest-public-before.json`、`guest-public-after.json`。无真实账号写入。
- 后端本机 524 项通过。隔离站两个标签页核过注册、移除访问凭据后续期、换号和退出。模拟浏览器另验迟到的 401、服务错误重试与原作者限制。前端类型检查通过，编译有三条资源体积提示。
- 核对 9,782 个运行文件、4,021 个源码条目及 20 个锁定依赖。公网核 8 个现用资源、上一版共享脚本、字体、26,976,660 B 源码包、6 个插件、PMS 搜索与两处健康地址。Nginx 检查后重载。双站 HTTPS、证书指纹、HTTP 跳转与不存在的续期路径返回值前后一致，个人主页正文未变。
- 19:07:53 和 19:08:47 的固定备份在 F 盘核过来源、gzip、摘要、SQLite 完整性、外键和结构。schema 3、22 表，业务库设备号与 inode 未变。四服务状态正常，重启计数均为 0。三个定时器恢复等待。清掉 24 个传输文件后，19:10 根盘可用 28,716,040,192 B。当天清晨云任务已成功退出，早于本次切换，不证明新版本已完成云端回读。

## 2026-12-13 BMS 物量与 BPM

北京时间 04:50:46，从 `8db37aff126f-029be857b409` 切至 `8db37aff126f-f3451de30f1a`。[源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49023731598)。发布包 74,617,943 B，SHA-256 `03e72e9df2a2917dd37c744744794d4328a5eabbbc8f73d14e1bb2240ac8b111`，本机存于 `artifacts/maintenance-20261212/stats-package/`。直接回退时配对使用 `/var/backups/oms-maintenance/oms-web-chart-stats-20261213/` 的四个服务定义、Nginx include 与收据，保留现行业务库。

- Ginger Rush 的 #675 与 #902 共 25 份原谱均匹配目录的 MD5、SHA-256 和文件头 BPM。每份都含非零演奏轨事件，来源却把物量填为 0。官网对 BMS / PMS 逐项省略零值，保留键型和有效 BPM，不用事件数推算物量。mania 的零值保留。见[目录约定](../../../oms-server/dev_bridge_md/doc_md/subline/oms-player-site/catalog-api.md#bms-详情与自动下载)。
- Edge 本机用上述公开元数据回放 25 张谱面，在 320、390 和 1280 像素宽度核过 75 个状态。公网切换前后分别查看 [浄華 Hyper](https://oms.zdamexy.work/beatmaps?ruleset=bms&md5=d39f471de21225b8d045efa432173240) 和 [#902 的一张 7K HYPER](https://oms.zdamexy.work/beatmaps?ruleset=bms&md5=b5bbe448764fbed23137643ea2c46602)，三种宽度下原先的「物量 0」均已消失，BPM 182 和 196 保留。记录见 `stats-before.json`、`stats-local.json`、`stats-after.json`。
- 已核 4,021 个源码条目、9,781 个运行文件和 20 个离线依赖。新增 1 个详情脚本，另改清单和对应源码包。公网核过 8 个现用资源、前版脚本、字体、26,975,172 B 源码包、6 个插件、双站及两个健康地址。业务库设备号、inode 和结构不变。04:50:20 和 04:51:04 的备份均在 F 盘通过清单、gzip、摘要、SQLite 完整性和外键检查，schema 3、22 表。四服务运行中，自动重启 0 次。三个定时器均已恢复。移除 24 个暂存文件后，04:52 主机根盘可用 28,639,457,280 B。

## 2026-12-13 首屏字体请求

北京时间 04:22:55，从 `8db37aff126f-1913a458e3c9` 切至 `8db37aff126f-029be857b409`。[源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49021030669)。发布包 74,606,250 B，SHA-256 `79a77328df519c263e199c40b36b25fbfb216977894aff7021cd92e35f0e0e5e`，本机存于 `artifacts/maintenance-20261212/font-package/`。本次切换前的配置存于 `/var/backups/oms-maintenance/oms-web-inter-20261213/`。

- 支持可变字体时用已随包提供的 Inter var，原有字重和中文字体顺序不变。公网 Edge 以 390 像素宽分别冷开首页，Inter 从 4 次共 416,920 B 降到 1 次 227,180 B。两次网络条件不同，不能用这两个页面的计时推算平时提速。
- 本机固定 100 ms 延迟、512 KiB/s 下行，交替比较 4 轮手机首页，加载完成中位数从 2,110 ms 降到 1,716 ms，首次内容绘制中位数为 968 与 946 ms。另试过延后执行脚本，Turbo 首次初始化随之推迟，保留原加载顺序。记录在 `firstpaint-*.json`。
- 正式样式在本机核对 8 页、4 种宽度，共 1,475 处可见文字。首页和新闻页的同一标题各宽度下约窄 1 像素，行数和位置未变。模拟不支持可变字体时全部沿用原尺寸。公网 32 次访问均载入可变字体，未见横向溢出和脚本错误。见 `font-layout/`，真人验收仍待完成。
- 4,021 个源码条目和 9,780 个运行文件已核。新增 1 份 CSS，另改资源清单与对应源码包。公网验过 8 个现用资源、旧样式、字体、26,974,322 B 源码包、6 个插件、双站及两路健康地址。数据库设备号、inode 和结构未变。04:22:29 与 04:23:13 的固定备份在 F 盘通过清单、gzip、摘要、SQLite 完整性与外键检查，schema 3、22 表。移除本次 24 个暂存文件后，04:24 复核根盘可用 28,691,562,496 B，四服务均在运行、自动重启 0 次，三个定时器均在等待。

## 2026-12-13 缺少难度名的谱面选择

北京时间 03:45:45，从 `8db37aff126f-8a886796b511` 切至 `8db37aff126f-1913a458e3c9`。[源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49017116284)。发布包 74,537,112 B，SHA-256 `bcc3af500290dcdf9075a91928eefa50cf580a9bf46b4c4bbabd7a11af6209b7`，本机保存在 `artifacts/maintenance-20261212/names-package/`。回退到上版时配对使用 `/var/backups/oms-maintenance/oms-web-catalog-names-20261213/` 中的四个服务定义、Nginx include 和收据。

- 从 [Ginger Rush 的 BMS 7K 搜索](https://oms.zdamexy.work/beatmapsets?ruleset=bms&source=ginger&q=BMS&keys=bms_7k)打开《浄華》，此前 6 项都只显示键数。缺少难度名时改用谱面原题，仍有同名项时才加 MD5 前缀或 mania 难度编号。链接保留完整标识。
- 公网 Edge 在 320、390、1280 像素各核对 19 个谱包和 99 个链接，22 个原来缺名称的链接可以区分。实点《浄華》的 Hyper 及第 902 包的同名 HYPER，详情分别有 6 和 19 个可区分选项，选择与地址一致，无横向溢出。另走通 PMS 9K 和 mania 的搜索、详情与榜单。留有 `names-675-live.log`、`names-902-live.log` 与 `chart-path-names-live.json`。
- 用 WSL 编译、Windows 导出。本机核过 4,021 个源码条目，主机离线安装 20 个锁定依赖、核过 9,779 个运行文件。新增 3 个脚本，保留前版资源。公网核对 8 个现用和 3 个前版资源、26,972,548 B 对应源码包、6 个插件、两个域名及两路健康地址。桌面与手机宽度共 14 次页面检查未见横向溢出或脚本异常。
- 数据库设备号、inode 与结构未变。固定备份生成于 03:45:15 和 03:46:06。F 盘受限副本通过清单、gzip、摘要、SQLite 完整性和外键校验，schema 3、22 表。03:49 复核四个服务均在运行、自动重启 0 次，三个备份定时器均在等待。移除 24 个已核验的暂存文件后，根盘可用 28,740,567,040 B。

## 2026-12-13 谱面榜与窄屏详情

北京时间 02:37:41，从 `8db37aff126f-e21c1124513f` 切至 `8db37aff126f-8a886796b511`。[源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49009992625)。发布包 74,509,961 B，SHA-256 `bb7b05d6baf3eda86136b920ad3e9a8cb05e5958bb6434a05e4b95ee1e030fe8`，本机保存在 `artifacts/maintenance-20261212/scores-package/`。切换前的四个服务定义、Nginx include 和收据在 `/var/backups/oms-maintenance/oms-web-scoreboard-20261213/`，回退时配对使用。

- 以前将 BMS 测试谱的链接标为 mania，榜单会显示「总分排名」。现在错标链接不显示成绩，失效的计分组和比较条件可重新选择。直接打开 mania 的 MD5 能看到谱面标题。`/ir` 已带谱面资料时，浏览器只再请求一次成绩。公网 Edge 在 320 与 1280 像素各核对 12 种状态。
- 在[历史谱面榜](https://oms.zdamexy.work/ir?md5=0000c7e949345056897b4396deb85c8f)核对 43 人三页，保留并列名次，后退、清空及全选均正常。展开按钮固定在表格右侧，详情保持在可视区。历史、BMS 和 mania 榜在 320 至 1280 像素七种宽度、三个横向滚动位置共 63 组都通过键盘展开与收起检查。另从搜谱页选第二个难度，Ginger Rush 的 PMS 显示 3 人，Sayobot 的 mania 原谱提示尚无历史目录或成绩。分别留有 `board-*-live.json` 和 `chart-path-scores.json`。
- 离线安装 20 个锁定依赖。主机核过 9,776 个运行文件，本机核过 4,019 个源码条目。新增 3 个资源，保留上版资源。公网核对 8 个现用和 3 个前版资源、26,968,991 B 对应源码包、6 个插件、两个域名及两路健康地址。桌面与手机宽度共 14 次页面检查未见横向溢出或脚本异常。
- 数据库设备号、inode 与结构未变。固定备份生成于 02:37:14 和 02:37:59。F 盘受限副本通过清单、gzip、摘要、SQLite 完整性和外键校验，schema 3、22 表。恢复三个定时器，核验后移除本次 24 个暂存文件，根盘可用 28,789,366,784 B。

## 2026-12-13 原站下载

北京时间 01:52:14，从 `8db37aff126f-ff6f2aa5e56a` 切至 `8db37aff126f-e21c1124513f`。[源码检查通过](https://github.com/ZDaMexy/oms-web/actions/runs/49005095985)。正式包 74,412,414 B，SHA-256 `216ba13b969273abd32ccdeedf0b91b5d46dee5a2da0f90dec3eb15cd44dae6c`。本机包在 `artifacts/maintenance-20261212/viewer-package/`，同级 `viewer-*` 和 `dl-result-live.json` 留核验结果。四个 unit、Nginx include 原件和切换记录在 `/var/backups/oms-maintenance/oms-web-viewer-20261213/`。

- 在官网打开 [Crisp Day 的 Hyper 9K](https://oms.zdamexy.work/beatmaps?ruleset=bms&md5=bf1c987a7d0f511d5d5ad8deea7844a1&sha256=32e6cbb679d6b6c7ea3db05186a38f3579f5a315117b533a4cb62a7528ead7b3)，原先解析成功后浏览器会收到 Pixeldrain 的 [403 embed_not_allowed](https://pixeldrain.com/api)。现在点击「下载谱包」到原站文件页，再点「Download」。公网 Edge 390 像素自动选源只解析一次，实际取得 `[sumomo]ankake_remix.7z`，12,186,824 B，SHA-256 `8d3d6d732ec5a5cf5833d5ec6b7c19e714c3ee294998a666742e369eb08d0024`。1280 像素手选 Ginger Rush 直接到同一页。两次后退均保留难度和 SHA-256。原站策略和其他文件的可用性仍以当次为准。
- 同一份 PMS 的原文件写有 BPM 141 和音符，来源却同时报 BPM 0、物量 0。网页在 BMS 两项都为零时省略这两项，保留键型。公网复核了 PMS 和 mania 的第二个难度、单谱榜与下载目标。本机 WSL 访问原站超时，320 / 390 / 1280 像素用公开目录响应回放，另测了连接失败、域名不符和手动换源。公网检查使用真实响应。
- 主机核过 9,773 个运行文件及离线安装的 20 个依赖。本机核过 4,019 个源码条目。上一版资源均保留，新增两个脚本，另改清单和源码归档。公网八项当前资源、两个旧脚本、26,966,467 B 对应源码归档与正式包一致。双站 HTTPS、两个回环健康地址、六个插件及公开页面正常。主库设备号、inode、表结构不变。固定备份于 01:51:44 和 01:52:38 完成，F 盘受限副本通过清单、gzip、摘要、SQLite 完整性及外键检查，schema3、22 表。三个定时器已恢复等待。核验并移除 24 个暂存文件后根盘可用 28,838,686,720 B。

## 2026-12-12 搜谱与选难度

北京时间 23:48:15，`8db37aff126f-faa6c667cdb4` 切到 `8db37aff126f-ff6f2aa5e56a`。该包 74,391,617 B，SHA-256 `d1c1bf1de29eeffc2e764171ba6e62686290b9bfff6fd05da29a3ac073fb8966`。本机 `artifacts/maintenance-20261212/panel-package/` 保留正式包，上一包在相邻的 `production-package/`。切换前的四个服务定义和 Nginx include 在主机 `/var/backups/oms-maintenance/oms-web-catalog-20261212/`。

- 公网 Edge 搜 Crisp Day，616 仍返回 HTTP 502。修复前按回车再点搜索，请求总数保持 1，历史多两条。修复后请求数依次为 1、2、3，历史不变。切到 Ginger Rush 有两个谱包，后退只请求一次。来源总数和本页匹配分开显示，BMS 9K 匹配 0，PMS 9K 匹配 1。无下一页和有后续游标的空页分别提示。
- PMS 9K 的三个难度原先被移动端展开按钮遮住。mania 谱包 2609797 的 32 个难度原来共用同一地址。公网实际点击两包的第二个难度，PMS 从列表、详情到下载链接都保留 MD5 `bf1c987a7d0f511d5d5ad8deea7844a1` 和来源 SHA-256，mania 选中 BID `5843600`，原谱内容的 MD5 为 `469a38c33b2521b8eb86c502613e08ca`。榜单均请求对应 MD5。此处核到链接和查询，原包交给正常 Windows 窗口仍待[真人验收](#真人验收)。
- 本地用同一批公开结果回放 342 个 mania 难度与 3 个 PMS 难度，320、390、768、1440 像素下逐条核对目标和可见范围。模拟来源中断、迟到的响应、表内与个人公开成绩重搜以及谱包或难度错配。错配时不查榜。两次源码检查见[手动重试](https://github.com/ZDaMexy/oms-web/actions/runs/48990977558)和[难度链接](https://github.com/ZDaMexy/oms-web/actions/runs/48992642251)。本地和公网的七个公开页面均通过桌面与窄屏检查。
- 比上一包多 5 个网页资源，仅另改资源清单和对应源码归档。已核 9,771 个运行文件、4,019 个源码条目，旧资源保留。主机首次用 `--wheelhouse` 离线准备并复核 20 包。固定备份在 23:47:47、23:48:33 完成，F 盘受限副本均核过清单、gzip、压缩前后摘要、SQLite 完整性和外键。业务库设备号、inode 和表结构一致，schema3、22 表。核过前后两版的五组网页资源、六个插件、双站和两处健康检查。三项备份定时器恢复等待。核验并移除 24 个临时传输文件后根盘可用 28,885,913,600 B。

## 2026-12-12 官网依赖维护

北京时间 23:07:25 切换至 `8db37aff126f-faa6c667cdb4`，上一包是下方原生完整榜版本。正式包 74,295,444 B，SHA-256 `95d729415eed88bddbca3db85c22c5bbbc5106675f0693cc75de09f4b9311918`。本机收据在 `artifacts/maintenance-20261212/`，服务器切换记录和四个 unit、Nginx include 原件在 `/var/backups/oms-maintenance/oms-web-maintenance-20261212/`。

- [此前的依赖审计](https://github.com/ZDaMexy/oms-web/actions/runs/48981433804)命中 8 个 PHP 包及 9 项 npm 风险。本次更新 [Laravel](https://github.com/laravel/framework/security/advisories/GHSA-4829-mfp9-g3rr)、[Guzzle](https://github.com/guzzle/guzzle/security/advisories/GHSA-q8xj-qg45-4pvq) 和相关依赖，前端更新两条 cross-spawn、terser，限 SVGO 子树使用 [css-what 8.1.0](https://github.com/advisories/GHSA-4x64-245j-54h4)。本地两份锁审计无命中，[远端完整检查](https://github.com/ZDaMexy/oms-web/actions/runs/48987748214)通过。补丁范围按依赖判定，未据此认定现网曾受攻击。
- WSL 干净构建生成 161 个文件，逐件匹配原摘要。保留旧页面仍可能请求的 337 个历史文件。两版运行包的 498 个资源、六个插件、许可与下载清单、后端程序和锁文件一致。核对新包 9,766 个运行文件、4,019 个对应源码条目。隔离 HTTP 56 项、原生服务 32 项、后端 513 项通过。前后两次 Edge 自动检查分别在隔离站和公网以 1440 / 390 像素打开七个页面，核对九个下载文件与八个当前资源。公网 PMS 9k 可从 Crisp Day 进入指定难度。未操作真实玩家账号。
- 首次准备候选环境时，主机缓存缺 `pydantic`。F 盘 20 个生产 wheel 与锁文件逐件比对，按冻结导出的散列离线装入候选环境后重跑冻结同步，版本与原服务一致。安装和回退继续使用已核验的公共 Python 和 PHP。后续准备路径见[离线安装](#离线安装生产依赖)。
- 23:06:38 和 23:07:44 固定备份单元成功，F 盘受限副本核过清单、完整 gzip、压缩前后摘要、SQLite 完整性与外键，均为 schema3、22 表。切换保留同一设备号、inode 和表结构。双站 HTTPS、回环健康、三项服务和 Web cache 正常，三个备份定时器恢复 waiting。核验并移除本次 26 个临时传输文件后，根盘可用 28,935,176,192 B。

## 2026-12-10 原生完整榜发布

北京时间 21:44:40，从下方 PMS 目录包切换至 `0f28b6843fb2-b088396812a2`。生产包 74,241,812 B，SHA-256 `0b806a71b598da380d9ce8f8d7e0937bf4ae90a0b0f4d14fae7c1f351a78c447`。相对前一包，运行清单只变更 `backend/oms_ir/external.py` 和对应公开源码归档。发布切换验证了运行模块摘要，匿名访问原生榜按原约定得到 401，Edge 从官网 PMS 筛选进入同一谱面的精确详情。三项服务、Web cache、双站 HTTPS、六个既有适配器及三个备份 timer 均已核验。完整榜旧新内容一致性、热门及普通样本的实际 SDK 回调和测量条件取[后端对照](../../../oms-server/oms-backend/doc_md/mainline/changelog.md#2026-12-10-原生完整榜读取)。

固定备份单元于 21:44:19、21:44:54 返回成功。主机及 F 盘受限副本均核对清单、压缩体和解压后 SHA-256、SQLite 完整性与外键，schema3、22 表。业务库设备号、inode 及表结构相同。四个 unit、Nginx include 的原件和切换收据在 `/var/backups/oms-maintenance/oms-native-rank-20261210/`。本机包、分段计时、浏览器及备份校验证据在 `artifacts/pms-rank-20261210/`。设备、玩家网络和账号现场验收仍由各自入口登记。

## 2026-12-10 PMS 目录发布

北京时间 21:22:54 切换 `717be961dde9-7b67b8e7ce7c → 5f6f732c55e0-b088396812a2`。包 SHA-256 `295772d8f9c2b27de15917a2fdc424afa38fe187c756aac824db40178119f4b5`。包内仅目录实现及对应公开源码归档的字节变化。生产切换前，Ginger 的 `ankake_remix_EX9.pms` 无键数声明，官网不筛键数可见、点 PMS 9k 无结果。切换后用 Edge 搜索 `Crisp Day` 并点 PMS 9k，选中该难度进入原谱 MD5 `b3ee279b46dda702b2063e90998559f1` 的详情。开发客户端当日源码的真实 Ginger 请求也将同一文件显示为九键。该客户端证据来自 C# 搜索入口，窗口与整曲归客户端验收。

前后均以固定维护单元备份，并在主机和 F 盘新受限目录核对完整压缩包、清单、schema3 的 22 张表、完整性与外键。业务库设备号和 inode 保持一致，双站 HTTPS、三项业务服务、静态资源和六个插件核对通过。切换配置收据在 `/var/backups/oms-maintenance/oms-pms-catalog-20261210/`，本机发布及浏览器证据在 `artifacts/pms-rank-20261210/`。

12 月 10 日 GitHub Release API 的 `delta` 资产及客户端独立下载共同确认：公开 `oms_20260626.zip` 的 SHA-256 为 `dc451de304df6e288e03a35673d06b25b65c00554c903d3db950e5236e9e928c`。下方 11 月 26 日的摘要保留原收据，当前核包取此次公开附件。

## 2026-11-26 Windows 公开下载修复

19:49:08 CST 切换至 `717be961dde9-7b67b8e7ce7c`。下载页和 6 月 26 日的共享新闻都指向 GitHub `delta`，实际公开附件仍是 `oms_20260626.zip`。包的 SHA-256 为 `6779837d642bb2500f39343b9f057c7288f432505357a3c8c65695b7e2fde5fc`，沿用实际 PHP、Python 运行时及已发布插件。当前公开版本标识维持 20260626。

固定维护 helper 在切换前后生成两份快照。gzip、SHA-256、SQLite 完整性与外键在主机内验证，均为 schema3、22 表。生产库保持相同设备号、inode 与 schema，未回灌任何数据。公网核对两站 HTTPS、下载页、共享新闻、IR 只读入口、CSS 与六个适配器摘要。四个单元与 Nginx include 的切换前原件和收据在 `/var/backups/oms-maintenance/oms-desktop-download-link-20261126/`，本地验证记录在 `artifacts/desktop-release-link-20261126/`。

## 2026-11-19 依赖安全维护

Laravel `13.35.0 → 13.41.0`，覆盖临时签名 URL 与进程并发修复。Symfony HttpFoundation、HttpKernel 和 Routing 升至 `8.1.11`，Mime 升至 `8.1.10`。应用源码中未查到上述 Laravel 公告对应的调用，现行包仍应用安全更新。参见 [Laravel 签名 URL 公告](https://github.com/laravel/framework/security/advisories/GHSA-v5ch-g375-82r6)、[Laravel 进程并发公告](https://github.com/laravel/framework/security/advisories/GHSA-63hm-g96r-2m2q)、[Symfony 公告](https://github.com/symfony/symfony/security/advisories/GHSA-3h27-hjv7-fqjx)。

- 本机 Composer 审计无公告命中，56 项 HTTP 检查通过。完整包 `oms-native-909f8ff7d4de-c26b894f9f53.tar.gz`，74,052,885 B，SHA-256 `0b43ef88a8db94ebcdf87255a1e36b885a4d8ffccb69c8fe0a2be8a00dd94486`。生产安装复核 9,734 项运行文件。编译网页资源 491 项和应用适配代码与上一包字节一致。生产 Python 依赖由原锁定 wheel 离线安装，实际环境的 20 个 PyPI 包版本在 [OSV](https://osv.dev/) 无公告命中。PHP 使用既有 `8.5.12` 运行时。
- 固定备份 helper 分别在 00:54:54 与 00:59:07 CST 生成部署前后快照，外取至 F 盘受限位置后核验 SHA-256、gzip、SQLite `integrity_check` 和外键，均为 schema3 / 22 表。主库始终是 `/var/lib/oms-ir/ir.db` 同一 dev / inode。切换收据及四个单元、Nginx include 原件位于 `/var/backups/oms-maintenance/oms-web-security-20261119/`。本机证据位于 `artifacts/server-security-20261119/`。
- 生产切换和主机重启后，OMS 两个回环健康地址及 HTTPS 首页、新闻和 IR 均 200。谱面表与玩家搜索的公开只读接口返回预期结构。公网 `/assets/css/app.47ec0cf3.css` 与正式包 SHA-256 一致，`a971f7f2826b7f7125e3e86797a0c46d65d6e13dedcfce34a5ef3b6d7d479ba6`。确认运行配置、隔离定义和原数据路径。共享主机版本、其它站点及系统检查见 [11 月 19 日双站镜像](../../homepage-website/doc_md/other/shared-server-security-20261119.md)。
- 01:19:32 CST，加密全备成功，目录含 47 个数据对象，新增对象密文共 293,802,288 B。新 OMS / Shiro 包、Nginx 二进制、数据库快照、维护材料与总目录的完整密文回读已核。恢复主机元数据指向两个现行发布包，三个 timer 均 waiting。收据为本机 `artifacts/server-security-20261119/cloud-backup-verified.json`。完成后根盘可用 30,064,615,424 B。本轮移除 27 个 OMS 上传与准备临时文件，逻辑大小共 102,148,972 B。

<a id="当前原生服务维护与回退2026-10-11"></a>

## 当前应用维护与回退

操作前核实际 current、unit、manifest、运行时和同一业务库，再取得新鲜固定 helper 一致备份并完成 F 盘核验；暂停 timer 前保存其状态，等待在途备份结束。停止 Web / cache、主 IR / catalog 后，基于当前安全配置成对调整应用 / 缓存路径，核配置再切换，随后重启相关服务、清旧 OPcache、核双 health、页面资源和双站。保留当前数据，不回灌发布前 raw；失败如实保留停点。

同库回退选[上表的上一应用](#当前来源与运行位置)，从当前运行包的切换收据取回配对配置。保留已修复的 Python / PHP、缓存启动依赖、Nginx 限制及 schema 3。固定维护包只运行维护任务。历史收据中的回退目标仅适用于当时的版本。

从 [`slots` 回到 `revisit`](#12-月-15-日三次应用切换)时，两版网页都是 `946d6edce522`。按键型点歌名、包内查找和后退恢复都应保留。12 月 15 日逐项核过本机两包的 9,809 个运行文件，仅 `catalog.py`、`catalog_worker.py` 和公开源码包不同。回退后连续退出两张未读完的详情再立即搜另一首，可能再次收到 429。按[连续查谱样本](#2026-12-15-谱包内搜索与连续查谱)单独核对新查询。更换回退版本后，先对照两个包的 `runtime-files.json` 再决定重测哪些操作。

旧 OMS 缺 11 月 4 日新增的玩家 / 详情接口。联合回退必须先核[当前 Shiro 来源、v3 数据与恢复边界](../../../Shiro-Agent/doc_md/mainline/production.md#遗忘恢复与后续发布)，按实际兼容性安排消费者；11 月 4 日清晨的 `5a3b109` 只是当次配套目标，已冷迁出，不能直接作为以后新版 Shiro 的常规回退。无法证明当前数据和遗忘语义兼容时前向修复，不回灌旧认知。

10 月 11 日 `824/494 → cc37/f9a5 → 824/494` 的实际同库往返、当次内容端点缺失和配置底稿取[原生服务记录](client-native-services-20261011.md#生产发布与闭环)。更早目标已冷迁出，先按[冷归档](storage-offload-20261102.md)取回并核指纹，以受修复运行时重新准备、验证；旧成功不代签新版本回退。旧设计 D1/e6 沿下方[设计回退](#保留当前库的设计与源码回退)保留原兼容范围。

### 本机编译与导出

先在 Web 仓的 PowerShell 执行 `. .\UseDevelopmentStorage.ps1`。核对 Web、Backend 和客户端提交，确认锁定的生产依赖、公开下载包与校验文件齐全。编译时独占 `public/assets/` 和 `artifacts/production/`，将上次的 `compiled-build.log`、`compiled-inputs.json` 成对保存在原批次。用 F 盘的 `oms-web-dev` WSL 在同一工作树运行 `python3 -B scripts/compile-production.py`，完成后在 Windows 导出到本次专用的新目录，例如 `python -B -X utf8 scripts/build-production.py --output artifacts/production/candidate-01`。核对输出收据、文件摘要和源码清单后，按本节流程判断能否切换。编译失败、输入或产物不符都要重新核实，不能改收据放行。

编译会保留旧文件名供尚未刷新的页面使用。对照上一版发布收据和本次构建日志，核对新增散列文件的来源。12 月 14 日两轮本机试编译各留下一个未发布的脚本。确认它们不在上一版、也未被本次页面引用后，移入本机试验目录，成对保存编译收据，再重新编译导出。不能仅按现行资源清单清空旧文件。

12 月 13 日在 `d72006849f12` 实测。对同一批 293 个前端输入，批量读取 Git 对象后，两处输入核对合计由 91～121 秒降至约 4.8 秒，摘要逐项一致。该数字仅计输入核对。WSL 完整编译 80.4 秒。用同一份编译收据、依赖和提交各导出一次，WSL 用 179.2 秒，Windows Python 3.12 用 15.5 秒。两包 9,776 个文件的清单和源码压缩包逐字节相同，发布清单仅生成时间不同。与[当时线上版本](#2026-12-13-谱面榜与窄屏详情)相比，仅随包源码变化，当时线上继续运行 `8db37aff126f-8a886796b511`。

12 月 13 日 [`a641bfa41492` 的检查](https://github.com/ZDaMexy/oms-web/actions/runs/49019580499)通过。移除只供早期换行转换使用的 `--record-existing`，编译命令只接受本次实际构建。安装的 30 条校验在 Python 优化模式下照常执行，包摘要、清单计数、具体文件内容出错均应在写入前失败。新导出回执的 `runtime_file_count` 直接取 `release.json` 的 `files_manifest.count`，旧回执多计了清单自身，核对旧包以正式清单为准。

本机用 `-OO` 重新编译与导出，293 个输入与 511 个资源的记录逐字节一致。与[谱面名称发布](#2026-12-13-缺少难度名的谱面选择)相比，9,779 个运行文件中仅对应源码压缩包变化，两包均核对了 4,021 个源码条目。使用实际 PHP 包和本机 1,600,610,304 B 公开投影，回放到安装脚本写盘前。在内存里改动 `web/public/index.php` 的一个字节时，脚本指出该文件摘要不符。改用原始字节后通过。此项未执行主机 Python 探测、安装或切换。

### 离线安装生产依赖

使用[安装脚本](../scripts/install-production.py)时，缓存完整的主机沿用冻结同步。12 月 12 日在空缓存复现了即使指定 `--find-links`，冻结同步仍查找原 registry 缓存的情况。准备新版本时可传 `--wheelhouse` 指向随包暂存的生产 wheel 目录。本机 Backend 的 `.dev-cache/oms-player-prod-wheels/` 只绑定当时的 Linux x86_64 / CPython 3.12 和 `uv.lock`，传前核对当前锁定版本、平台、大小和散列。两份锁不一致时按新锁准备，不能复制运行中的虚拟环境代替校验。

此选项从候选包的锁文件导出生产依赖，只准离线安装匹配散列的二进制包，再做原有冻结同步和解释器、证书检查。缺包或摘要不符时停止准备，保留当前版本。12 月 12 日第一轮切换手动离线安装，随后用空缓存验证脚本接受正确包、拒绝缺包和摘要不符的包。[第二轮切换](#2026-12-12-搜谱与选难度)在主机实际走通这一选项。按同一对正式包回放文件写入步骤，复用 8,643 个硬链接的路径和全部文件摘要一致。一次读取变更文件后，压缩流读取量从 5,075,872,612 B 降到 74,295,444 B，WSL Python 3.14 的该步骤从 21.84 秒降到 2.06、2.18 秒。此测量不含传输、环境安装或服务切换。

## 客户端与网站接线（2026-10-10）

2026-10-10采用`client-omsir-direct-login`，直接登录来源见[账号快照](../../../oms-server/oms_client_bridge_md/doc_md/other/oms-ir-account-login-snapshot-20261010.md)，当时只更新客户端、删除旧地址 / 开关 / 保存与通用奖杯 / 目录搜索。现行独立原生页 / 统一谱面列表接续见顶部来源，固定OMSIR、匿名公开榜与原origin凭据 / 待交隔离仍适用；浏览器与桌面分别登录，真实窗口 / 账号 / 下载仍待。

采用`client-web-wiring`的[客户端提交快照](../../../oms-server/oms_client_bridge_md/doc_md/other/oms-client-web-wiring-snapshot-20261010.md)，实际路径 / 参数只取[共同接线合同](../../../oms-server/dev_bridge_md/doc_md/subline/oms-player-site/constraints.md#客户端与网页入口)。客户端恢复选歌 / 结算谱面、规范个人页和玩家排行；原谱MD5 / OMS ID、当前玩法 / 键型、来源含空 / 条件 / mania组和页码保留；可切换地址仅为该旧提交的交互，现行origin取上方新来源。浏览器分别登录，不传桌面token。

2026-10-11已发布共享news / help JSON，网页与原生客户端同源，固定OMSIR直接登录说明同步；此前启用 / 填地址 / 保存缺口关闭。[本轮配套](client-native-services-20261011.md)签源码 / 生产读取，仍不代签真实账号或公开20260626发行。

2026-10-10较早接线只更新客户端及文档，当时a85 / b173生产来源不变；65例 / 双配置和匿名页面仅证明该提交软件。当前新增原生页面与配套发布不由旧65代签，来源沿顶部。原账号 / 待交、两端同范围、实际原包下载及P/C按[真人验收](#真人验收)，无Windows发行物。

## 新闻与内容维护

内容维护每次改共享JSON后检查原生v1 / 256KiB预算、实际kernel、网页摘要 / 完整正文 / 帮助锚点、ETag / gzip / HEAD / 304及普通刷新；随准确不可变包发布，不直接改运行目录。账号 / 用户内容继续由唯一Backend管理。

新闻只维护[news.json](../resources/oms/news.json)，帮助只维护[help.json](../resources/oms/help.json)。HomeController同一读源提供首页 / 新闻 / 完整正文、/help和匿名结构化/client-content；实际稳定slug / help ID沿共享JSON，旧静态src/oms/news.ts只属旧设计来源。

保持实际 JSON 结构：文章包含 `slug`、`published_at`、`title`、`image`、`excerpt` 和 `body`；正文段落使用 `text`，可选 `heading` 与 `links`，链接使用 `label` / `href`。公开固定地址由 `slug` 决定，现有地址和真实发布日期保留。发布或试运行范围写在真实标题、摘要和正文中，不增加假新闻、玩家活动或已完成的真人验收；公开 20260626 与开发版 IR 的边界继续保留。

新闻随源码提交和不可变发布包上线，网页没有新闻编辑入口。更新后检查首页摘要、新闻列表、固定文章的日期 / 正文 / 链接以及普通刷新；维护者不能直接修改已发布只读包，也不能把只改本地文件记成已上线。对应运行来源、源码下载和实际发布结果仍按本文件及[生产记录](production-deployment-20261007.md)分别登记。

## 运行与资源核对

最近应用切换与直接回退取[当前运行表](#当前来源与运行位置)，自动备份取[备份核对](#2026-12-13-自动备份复核)。10 月 11 日安装、三次切换和 90 秒共载取[原生服务记录](client-native-services-20261011.md#资源与安全清理)。网页身份复用、一次下载解析、同键合并与图片 gzip 取[网络轮](network-service-review-20261011.md)的原日期证据。客户端内容按页请求、取消迟到结果，以 300 秒有界缓存支持阅读。谱包沿批准原站下载。全站 CPU、长期流量和数据增长仍按对应预算复核。

| 单元 | 固定预算和行为 |
| --- | --- |
| oms-ir.service | 500 MiB / CPU150% / swap0；loopback8081，按需 API |
| oms-ir-catalog.service | 96 MiB / CPU25% / swap0；loopback8082、批准源元数据；与IR / PHP每次同库切换同步重启，具体PID沿本轮收据 |
| oms-web.service | 200 MiB / CPU50% / swap0，high160 MiB；loopback FPM9070，两子进程按需启动，enabled / running |
| oms-web-cache.service | 128 MiB / CPU50% / swap0；正式 `/app` 与 URL 下生成配置 / 视图，完成后 exited，当前版本发布时重启 FPM清旧 OPcache |
| oms-ir-backup.service | 固定维护包，128 MiB / CPU50% / swap0；oneshot，不与另一备份 / 恢复并行 |
| oms-netdisk-backup.service | 独立数据库云备份，128 MiB / CPU50% / swap0；每日04:45 CST起加至多5分钟随机延迟 |
| oms-full-backup.service | 独立完整恢复材料备份，192 MiB / CPU50% / swap0；每日05:30 CST起加至多5分钟随机延迟，新对象上传 / 下载各限1 MiB/s |
| oms-cold-archive.service | 退役材料按声明批次加密迁出，192 MiB / CPU50% / swap0、1 MiB/s；无定时器，批次完成后移走源计划，空闲时无常驻 worker |

读取实际状态时先保存时间和 current，再检查原单元；不把一次空闲读数当作完整资源门：

```bash
readlink -f /opt/oms-ir/current
systemctl show oms-ir.service oms-ir-catalog.service oms-web.service -p Id -p LoadState -p MainPID -p MemoryCurrent -p MemoryPeak -p NRestarts -p Result
systemctl show oms-ir-backup.timer oms-netdisk-backup.timer oms-full-backup.timer -p Id -p UnitFileState -p ActiveState -p SubState -p NextElapseUSecRealtime
systemctl show oms-ir-backup.service -p ExecMainPID -p MainPID -p ControlPID -p InvocationID -p ExecMainCode -p ExecMainStatus -p Result
df -B1 /
free -b
journalctl --namespace=oms-ir -u oms-ir.service -u oms-ir-catalog.service -u oms-ir-backup.service --no-pager -n 80
journalctl -u oms-web.service --no-pager -n 40
```

HTTP / PHP通过真实请求触发；不新增后台扫描、聊天、presence、多人或持续连接。HTML要求重新验证缓存，带散列资源一年 immutable；原插件 no-store。页面更新需检查普通浏览器刷新，不能只让玩家用 Ctrl+F5。

2026-10-08完整运行 / 两空恢复门与原空间底线保持[原日期生产证据](production-deployment-20261007.md)。2026-10-11安装 / 有限读取 / 收尾盘账取[原生服务配套](client-native-services-20261011.md#资源与安全清理)，清理后的最近盘账取下节；历史运行包F保全沿各发布来源，不以90秒刷新旧1,800秒，也不把十万合成数据当千万级历史证明。数据增长 / 新版本 / 实际故障触发重新预算，不自行购买或扩盘。

### 2026-12-15 自动备份复核

本次时间取 systemd 实际触发和退出记录，均为北京时间。

- 04:18:44 至 04:18:57，固定维护包 `d1f052b93a81-22b4ee54f237` 为 `b0ff45af60b7-62d0b4d2daa1` 生成 `daily-20261214T201844Z`。峰值 97,337,344 B。按这次调用的完成行外取快照与收据到 F 盘受限目录。两份文件的长度和 SHA-256 与主机相同。解压后只读核对原始摘要、完整性、外键、schema 3 及 22 张表（含自增序列）。结构摘要覆盖 18 个显式索引和 8 个触发器。
- 04:47:05 至 04:47:09，网盘任务上传并校验同一份日备份。源文件名、摘要和对应发布均与上一步一致。成功记录与本次服务日志中的 `uploaded-and-verified` 对应，无待传或失败标记。
- 05:30:31 至 06:08:20，加密全备目录、完成回执与日志一致。共 63 个对象，复用 51 个。新增 12 个共 558,252,657 B，均有密文上传、回读与校验记录。OMS 运行包 `b0ff45af60b7-62d0b4d2daa1` 与直接回退 `e6c2a59e2657-258701b8effa` 分别于 05:48:13、05:58:41 校验。Shiro `3b7566a` 于 06:08:15 校验，当时尚未切换到 `bfdae7d`。无待传或失败标记。
- 07:56 复核三个定时器均已安排次日执行。本机脱敏收据见 `artifacts/maintenance-20261215/` 中的 `auto-daily.json`、`auto-daily-verify.log`、`auto-netdisk.json` 和 `auto-full.json`。本次未解密全备或启动异机恢复。

### 2026-12-13 自动备份复核

三个任务均由既有定时器触发并成功退出。以下均为北京时间。选恢复点时，区分数据库快照的生成时刻和全备目录的完成时刻。

- 04:19:29 至 04:19:43，固定维护包 `d1f052b93a81-22b4ee54f237` 生成日备份 `daily-20261212T201929Z`。当时运行的是 `8db37aff126f-1913a458e3c9`。核对了发布清单摘要、gzip 与解压后快照各自的长度和 SHA-256。
- 04:49:48 至 04:49:53，数据库云备份采用 04:22:59 的 `20261212T202259Z` 快照，回执与本机源清单相符。这份快照对应 `8db37aff126f-029be857b409`。要查 04:50:46 切换后的数据库，取[04:51:04 的固定备份](#2026-12-13-bms-物量与-bpm)。
- 05:32:08 至 06:12:46，加密全备目录、完成回执和日志核对一致。62 个对象中复用 49 个，新增 13 个的密文共 612,045,036 B，均经任务上传、回读核验。直接回退包 `8db37aff126f-029be857b409` 于 05:38:09 核验，现行包 `8db37aff126f-f3451de30f1a` 于 05:58:40 核验。Shiro 运行包 `0d7d8dd` 沿用 11 月 21 日的校验，范围见[恢复约定](../../../Shiro-Agent/doc_md/mainline/production.md#遗忘恢复与后续发布)。
- 06:15，四个 OMS 服务均在运行，自动重启计数为 0。三个定时器均已启用并等待下次执行，共享根盘可用 28,638,928,896 B。全备无待完成或失败标记。云备份的脱敏回执见本机 `artifacts/maintenance-20261212/auto-netdisk.json` 和 `auto-full.json`。本轮未重新下载复用对象或执行解密恢复。

### 2026-11-22 只读运行复核

18:47 CST，`/opt/oms-ir/current` 仍解析为 `909f8ff7d4de-c26b894f9f53`。IR、目录和 Web 三个单元均 `active/running`，自动重启计数为 0。两个回环 `/health`、OMS HTTPS 首页、新闻及 `/ir`、Homepage HTTPS 首页均返回 200。共享根盘该时点可用 29,320,118,272 B，既定恢复预留为 4.10 GiB。

数据库日备份、数据库云备份与全备 timer 均 `enabled/active/waiting`，各自当天最近的 oneshot 分别于 04:20:20、04:46:39、05:38:41 CST 退出，主进程状态码均为 0。现行全备目录与最近一次完成收据均记录 50 个对象，含现行 OMS 和 Shiro 代码以及 Shiro 启动配置；其中现行 OMS 对象沿 11 月 19 日既有校验，Shiro `0d7d8dd` 对象的既有密文核验时间为 11 月 21 日 05:43 CST。Shiro 认知及工作区沿[既定排除范围](../../../Shiro-Agent/doc_md/mainline/production.md#遗忘恢复与后续发布)。本次只读复核取 systemd、现行路径、盘量、有限 HTTP 和主机全备收据；新云回读、外取、解密恢复、真人与性能证据仍沿各自已记录日期。

## 日备份与 F 盘外取

最近一对发布备份、切换后盘量和本机现行包见[当前运行包的切换收据](#当前来源与运行位置)。此前盘账沿 [11 月 22 日复核](#2026-11-22-只读运行复核)、[11 月 19 日安全维护](#2026-11-19-依赖安全维护)、[11 月 4 日发布清理](oms-player-services-20261104.md#云备份与发布清理)与[10 月 17 日分层归档](../../../oms-server/oms-backend/doc_md/other/netdisk-layout-20261017.md#清理收尾)分别读取。

固定本地 timer 每日 04:15 CST 开始随机延迟至多 300 秒，`Persistent=true`。实际触发时间取 systemd 当时状态。

取用本机回退包时，按[上一应用](#当前来源与运行位置)对应的发布收据核对。历史的 [11 月 26 日接入包](beatoraja-089-20261126.md#生产发布)和 [11 月 24 日网页包](site-design-20261124.md#生产发布)保留各自的 F 盘收据。

云端全备目录与新增对象的密文回读取[12 月 15 日复核](#2026-12-15-自动备份复核)，此前记录见[11 月 19 日收据](#2026-11-19-依赖安全维护)。两个云 timer 的首次启用及旧平铺总目录位置见[分层归档](../../../oms-server/oms-backend/doc_md/other/netdisk-layout-20261017.md#路径与恢复引用)，解密与异机重建见[全备说明](../../../oms-server/oms-backend/doc_md/other/full-backup-20261017.md#操作与恢复顺序)。本地每日快照保留七天，云端历史按全备收据留存。

每日快照先写入 `/var/backups/oms-ir/daily-<UTC时间>.db.gz`，最后发布同名 `.json` 收据。固定维护程序只解析一次 `current`，把当时运行包的清单和维护来源写进收据。旧收据保留原来源。`--keep-days 7` 只淘汰过期且验证完整的日备份对，按八对预留空间。孤立件、失败件、手工恢复材料和发布前快照分别处理。

1. 每次发布前后、每周外取及故障排查时，从本次成功的 `InvocationID` 完成行确定文件名。确认主进程和控制进程都已退出，核对退出状态、固定维护程序和运行包。内存峰值若为 `[not set]`，记为 `null`。
2. 把压缩包和收据直接传到 F 盘受保护的新目录，只允许当前用户、SYSTEM 和 Administrators 访问。核对两份文件的大小和摘要，完整解压以校验 gzip 末尾和 CRC，再比对原始库的大小、摘要与发布来源。只读验证完整性、外键、[22 张表的名称](../scripts/verify-production.py)（含 `sqlite_sequence`）以及覆盖索引和触发器的结构摘要。个人记录和凭据不得输出或入库。
3. 实际恢复时在空目录独立还原冻结的应用、依赖和新缓存，只读引用公开投影。验证正常读写、撤销与隐藏、全量榜、非空原生数据、分页和实际资源。F 盘完整交接后只清理本次恢复材料。2026-10-08 已演练两轮，条件未变时复用当次证据。
4. SQLite 快照只含业务库。全量公开投影、源码与依赖、现行配置各自保留完整的 F 盘来源。历史业务库大小为 241,664 B，历史投影约为 1.6 GB，恢复时分别核对。只读投影无法恢复账号或会话。

2026-10-08 首次发布前后备份、失败的 observer 与旧恢复材料见[原日期生产记录](production-deployment-20261007.md)。10 月 11 日两次备份的来源、调用和外取见[原生服务配套](client-native-services-20261011.md#新鲜固定helper备份与收尾)。现行应用按本页维护步骤同库回退。后端[部署说明](../../../oms-server/oms-backend/deploy/README.md)的旧静态命令和 b520 仅供回查，旧设计仍按下节 10 月 8 日的兼容范围处理。

## 保留当前库的设计与源码回退

2026-10-08新→旧D1/e6→新已实际通过。恢复旧设计时保留同一业务库、当前UUID / 账号 / 会话 / 密钥 / 隐藏 / 社区及真实限流变化，不回灌旧raw。以下属于该次schema3兼容范围，后续变更先核当前实际状态和新兼容证据。

1. 完整保全当前实际配置、manifest、unit / timer状态和故障证据至F。暂停timer前记录其活动 / 启用状态，等待原worker关闭，以固定helper取得新一致备份并完整F核验。恢复串行，不能复用2026-10-08冻结绑定去执行未来发布。
2. 停当前主IR和新PHP后再核同一DB身份 / schema。旧全部定义保留；本次仅允许已采用的 `scores_directory` 与 `score_groups_public_directory` 两条普通目录索引，不因它们拒绝已证明兼容的旧源码，也不为过门删除索引或任何数据。出现其他结构差异时保全实际停点并向前修复。
3. F `production-before-switch-r4/08-39.105.55.78.conf` 与 `09-oms-ir.conf` 是当次旧设计路由底稿。未来执行时将旧设计必要路由合入操作前当前安全配置，保留状态页访问限制、当前BT Nginx绑定及受修复运行时；不能整份恢复这两份旧文件。候选配置检查后按正确mode原子替换，再切 current至D1/e6、启动旧主IR并核schema3健康。10月8日当次catalog源码未变且未停止；未来须按实际应用依赖同步处置，固定备份unit / helper保持。个人站、TLS / ACME不替换，合并后的新回退另行验证。
4. 用真实宝塔 `/www/server/nginx/sbin/nginx -t -c /www/server/nginx/conf/nginx.conf` 检查，再用 `/etc/init.d/nginx reload`。reload返回0不代表新规则已接收请求；有界检查实际HTTPS、旧主页完整manifest字节、IR / 社区 / 八插件和个人站，保留每次真实尝试。
5. 旧设计稳定后新PHP保持停止 / disabled；仅恢复事先保存的timer活动状态，核当前真实下一次触发时间。任一步失败保留实际服务 / 路由停点，不能宣称自动回退成功或用旧数据库消掉新记录。

本次第一forward曾在reload之后立即读到旧worker而误判，继而因未允许已批准两索引使自动恢复停在服务关闭；已独立恢复并修订，完整失败原件保留。正式R4同库往返及后续最终发布证明本节具体范围，不表示任意旧源码均兼容。

旧设计完整Git / 工作区差异 / 原发布 / 字体与两恢复只在 F:\zdamexy-workspace\oms\artifacts\oms-web-migration-20261007\legacy-r3；原D1/e6运行包在 F:\zdamexy-workspace\oms\artifacts\oms-deai-20261007。新包、两实际恢复、正式对、原旧配置和最终新配置均在 F:\zdamexy-workspace\oms\artifacts\oms-web-production-20261007；服务器只保留所需不可变运行 / 维护 / 回退目录，不另增旧设计备份。

## 真人验收

用户已暂缓 OMSIR 原账号现场验收。下方涉及原账号、密钥、成绩归属和旧待交的步骤供恢复该项验收后执行；公开页面、匿名读取和网页选谱交给桌面可独立核对。客户端验收状态见 [P1-F](../../../oms/doc_md/subline/P1-F/DEVELOPMENT_STATUS.md#当前阶段)。

1. 普通浏览器打开首页并正常刷新，核新闻、菜单、桌面 / 窄屏，再到 `/download` 与 `/help` 按步骤进入游戏。公开发行仍为页面明确标注的20260626，开发工作区IR不冒充已发行能力。
2. 按下列步骤验收查谱和首次游玩。
   - [按 7K 查谱包编号](#2026-12-15-按键型打开谱面并返回原位置)，比对歌名入口和具体难度。翻到第二页再返回。另用长谱包[在包内搜索](#2026-12-15-谱包内搜索与连续查谱)并点开一张。后退核对筛选、展开项和位置。连续退出两个尚未读完的详情后，立即搜索另一首。
   - 在 `/beatmapsets?ruleset=bms` 核对 Ginger Rush 与 616 的可用性和推荐。按[选源记录](#2026-12-14-谱面来源与社区草稿)核对键型、手动选源与同包换难度后的 MD5。按[来源失败后的恢复](#2026-12-15-谱面来源故障与身份核对)从第 3 页切换下载来源，核对榜单页、成绩来源与 SHA-256。
   - 进入 [Pixeldrain 文件页](#2026-12-13-原站下载)后点「Download」。将原包交给正常 OMS 窗口，记录默认难度。mania 以网页所选的 Sayobot sid / bid 对照桌面原谱。复用[第二个难度的样本](#2026-12-12-搜谱与选难度)。
   - 按[开发版接线](../../../oms-server/dev_bridge_md/doc_md/subline/oms-player-site/constraints.md#客户端与网页入口)验收 `client-local-chart-link`。在对应模式先粘贴冲突链接，等待中和零结果时按确认都应留在选歌。点清空，从官网「复制难度链接」取 PMS 和 mania 的网址。在 BMS 7K 粘贴后，等「这张谱已入库」出现，点切换模式。核对网址保留、目标选中，另按确认后检查实际加载的原文件散列。
   - 12 月 10 日已验端内两张 Ginger 原谱与首跑所选 Sayobot 原生 mania 的首次下载、精确打开和整曲 Autoplay 结算，也验证了 Ginger 55 MB 原包和 Sayobot 混合包入库。当日 616 网关返回 502，开发版找谱页面提供手动换源。样本和验证方式取[原生合同](../../../oms-server/dev_bridge_md/doc_md/mainline/client-native-services.md#验证与未签收范围)。Windows 候选与公开下载分别查[客户端 P1-F](../../../oms/doc_md/subline/P1-F/DEVELOPMENT_STATUS.md)。
3. `/account` 使用原OMS账号，检查我的记录、真实公开个人页、密钥一次展示 / 归属 / 撤销。不要提交密码或token作反馈；旧LR2IR同名账号不认领为OMS。
4. `/ir` 先选难度表和表内难度，按字母 / 表内搜索找到曲目，再进入该单曲MD5榜；段位组合或缺失MD5只跳原表。按谱面选一个 / 多个 / 全部 / 空来源，比较分数、独立灯、人数、全局名次及跨页；参考混榜后主动收窄到真实存在的同条件。OMS原账号入口、个人页及选歌 / 本人记录中的实际谱面入口与网页同谱同范围对照。
5. 用户在VS Code非调试启动F:\zdamexy-workspace\oms，按上方固定 OMSIR 来源在原窗口直接注册 / 登录，手动完整保存新局；匿名可主动查具体谱面公开榜，退出停止新局归属捕捉。断网、重启、原账号重登及旧官方origin待交补交核UUID不重造、归属不变，其他origin凭据 / 待交不转移。旧osu! API地址空 / 在线false保持。先导P先验OMS＋全量公开历史＋ED7K，再继续指定beatoraja / LR2oraja / ED / OpenLR2版本与完整玩法 / 架构矩阵，实际交分和宿主原生读榜逐格留证。
6. 按 `client-native-service-pages` 的[当前原生合同](../../../oms-server/dev_bridge_md/doc_md/mainline/client-native-services.md#页面与导航)在同一开发工作区检查新闻、帮助、玩家排行、个人页和谱面列表。走一遍排行→个人→原 MD5 谱面→榜或下载→返回，核对网页分享的实际谱面与键型。未选表和等级时，用[同一 MD5](../../../oms-server/oms_client_bridge_md/doc_md/other/oms-exact-chart-source-20261215.md)分别从两个来源打开详情，核对下载源与成绩来源各自保留。依次切换 osu!mania、BMS (5K)、BMS (7K)、BMS (14K) 和 PMS (9K)，检查 Ginger Rush / 616 与 Sayobot 的所属模式，以及可确认的 `.pms` 和待确认键数。加载多页后切走再回来，核实际重读的页数、阅读位置及主动滚动后接续的页。首轮加载中关闭再重开，核对页面与最终选择一致。在正常 OMS 窗口检查普通 / 大卡、固定字号与长名可读性。排行入口核对空谱的模式默认、PMS 与历史 BMS 9K 的实际榜，以及 mania 仅原生、仅转谱时的默认范围。网页与桌面分别登录。
7. 使用自己的真实社区内容，分别核网页与端内发帖 / 回复、本人编辑 / 删除及他人权限。多页帖子按[楼层定位](#2026-12-14-社区回复楼层)核对保存和编辑后所在页、分享链接以及返回阅读位置。网页在提交前换号，再核对丢响应后改字并撤销，按[网页草稿合同](../../../oms-server/dev_bridge_md/doc_md/subline/oms-community/constraints.md)区分原提交与新内容。端内检查长正文、换行、IME / 剪贴板 / 焦点与 DPI；失败或丢响应后重试原正文 / UUID，切账号或关闭页面仍保留原作者草稿。只有明确建立新提交才换正文或归属，核同一帖 / 回复没有重复创建；具体合同取[社区草稿](../../../oms-server/dev_bridge_md/doc_md/mainline/client-native-services.md#社区桌面认证与草稿)。
8. 对照网页新闻摘要 / 完整正文与端内文章、帮助段落 / 站内锚点，检查实际同源链接进入原生页，外部链接由主动操作打开。内容变更后的普通刷新与缓存读取沿[新闻维护](#新闻与内容维护)，软件 ETag / 304 结果不代签真实点击、阅读或输入体验。反馈注明所用开发源码或公开发行及操作时间；本节验收不生成 Windows 发行包。

生产普通浏览器与真人验收仍未签收；本地桌面 / 手机、刷新证据和用户此前的本地视觉认可保留原范围。2026-10-08～09 的公开 HTTP 数量、线上浏览器超时及无效视口尝试分别取 [首次发布](production-deployment-20261007.md#正式发布与收尾)、[文案审改](deai-review-20261009.md)、[难度表](bms-difficulty-tables-20261009.md)、[等级筛选](bms-level-filter-20261009.md)与[排行榜记录](rankings-layout-review-20261009.md)，本页不累计旧轮次结果。

遇到问题记录入口、操作、发生时间及页面提示，按反馈修复后只重验受影响范围。PP / 地力、聊天、presence、多人与官网谱包托管不在本次交付。
