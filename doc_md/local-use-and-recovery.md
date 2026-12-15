# OMS Web 本地使用与恢复

本文用于[隔离本地站](http://127.0.0.1:8090/)，线上账号和成绩未迁入。线上操作、回退与尚未签收的体验见[生产维护](production-maintenance.md)。

## 按改动选择检查

只改协作说明或历史证据时，从修改的入口核对实际目标。工作区内的文档改动合并运行一次[工作区检查](../../../oms-server/dev_bridge_md/doc_md/mainline/verification.md#文档与事实登记)，无需启动 WSL。

本机开发在网站仓根加载存储设置。下表中的 PHP、Node 与构建命令均在专用 WSL 的本仓目录执行，已有安装与锁文件一致时直接复用。检查新闻和帮助可直接运行

```powershell
. .\UseDevelopmentStorage.ps1
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- php85 scripts/verify-client-content.php
```

| 改动 | 需要证明的行为 |
| --- | --- |
| [新闻与帮助](production-maintenance.md#新闻与内容维护) | 上方命令通过真实 PHP 路由比对共享 JSON、正文、帮助锚点、体积、ETag、HEAD 和 304。随内容再核首页摘要、列表、文章与普通刷新，gzip 在实际 HTTP 层核对。只改 JSON 无需重建前端。 |
| PHP、Blade 或配置 | 用 `php85 -l` 检查变动的 PHP 文件。模板和配置按[启动步骤](#启动停止与维护)重新编译，重启后从对应 URL 核实际结果。改账号、权限或写入时用隔离账号核成功、拒绝和换号后状态。 |
| 前端资源 | TypeScript 改动运行 `npm run typecheck`。改账号身份时加 `node scripts/verify-browser-api.cjs`，在隔离浏览器核对[游客与续期](../../../oms-server/dev_bridge_md/doc_md/subline/oms-ir/constraints.md#http-与账号)。无凭据或只带偏好 cookie 的游客切回窗口只查询身份。仅访问凭据过期时应续期，并在两标签确认换号及退出。成绩选项映射另有 `node scripts/check-score-options.cjs`。用 `npm run production` 生成资源后重启，按[受影响页面](#真人验收路径)核桌面和窄屏。 |
| 依赖或运行环境 | 依赖缺失、锁定版本或工具链改变时按下文重建。`bash build.sh` 已含安装、类型检查和生产资源编译，同一输入不重复执行。涉及恢复能力时按下文开新批次，保留旧结果。 |

[源码 CI](../.github/workflows/checks.yml) 保留 Composer 与 npm 两份锁文件审计。普通分支推送仅改根目录 `AGENTS.md`、`README.md`、`OMS.md` 或 `doc_md/` 内 Markdown 时，省去依赖安装和构建。其他推送、拉取请求、手动触发或无法确定推送范围时仍走完整检查，含[编译输入与安装脚本](production-maintenance.md#本机编译与导出)、成绩选项、模拟浏览器会话和 PHP 内容路由。审计失败会阻止后续安装，未执行的检查不计通过。

## 本地运行范围

| 项目 | 当前位置或范围 |
| --- | --- |
| 网站源码 | `F:/zdamexy-workspace/websites/oms-web`，`main`，保留完整上游历史 |
| 运行环境 | 专用 WSL `oms-web-dev`，Alpine 3.24.3；VHD 位于 `F:/zdamexy-workspace/websites/oms-web/.dev-cache/wsl` |
| 工具版本 | PHP 8.5.12、官方 Node 24.22.1、Python 3.14.8 / OpenSSL 3.5.9、Nginx 1.30.6、SQLite 3.53.4；实际版本不代签完整启动 / 恢复 |
| 玩家网页 | Nginx `127.0.0.1:8090`；PHP-FPM 只监听 `127.0.0.1:9070` |
| 本地 API / 目录 worker | `127.0.0.1:8081` / `127.0.0.1:8082`，只使用本任务测试库 |
| 活跃测试数据 | 网站 `.dev-cache/local-runtime/live.db`；账号、OMS UUID 记录、外部最佳状态与社区写入都在此库 |
| 公开历史 | 固定只读引用 `F:/zdamexy-workspace/oms/artifacts/oms-ir-multisource-20261004/archive/lr2ir-public-v1.db` |
| 日志 / 检查证据 | 网站 `artifacts/`，包括[本地恢复快照](#本地快照与两次空目录恢复)。`.dev-cache/` 也有运行数据和独立检查记录 |

清理空间时按用途逐项核对。[本地启动](../scripts/local-runtime.sh)需要 `.dev-cache/wsl`、`.dev-cache/backend-venv`、`.dev-cache/local-runtime`、`vendor/`、`public/assets/` 和上表的只读投影。保留这些目录、恢复材料和检查记录。清理编译缓存可单独查看 `.dev-cache/temp/node-compile-cache`，其上级目录还保存验收脚本。`.dev-cache/npm-security-20261101` 保留依赖变更和构建证据。

本地环境不访问 LR2IR 母库或其他私有数据库；只挂载已授权的完整公开投影。恢复包不复制该投影，恢复时仍需要原固定文件。读取范围和投影完整性由实际检查报告证明，不能用样例成绩或旧十万条合成容量结果代替。

游戏仍默认离线，只有玩家主动使用 IR 或浏览下载时按需请求。本地新站没有聊天、presence、多人、谱包/回放托管、PP 或地力功能。当前本地 Node 使用 24；不能据此声称上游 Node 22 或生产主机已经通过。

环境版本来自 [10 月 22 日依赖维护](architecture-security-review-20261022.md#全量修复实施)。本地视觉已获认可，完整持续运行和两次空目录恢复沿 [10 月 7 日迁移记录](oms-web-migration-20261007.md)，11 月 4 日构建、本地 HTTP 与限定浏览器核对见[玩家服务证据](oms-player-services-20261104.md#生产发布)。10 月 9 日迁移旧路径与脚本语法检查见[客户端日志](../../../oms/doc_md/mainline/CHANGELOG.md#2026-10-09)。

## 2026-11-06 本地虚拟磁盘回收

从干净 `0c261889` 核查现存 `oms-web-dev`，保留内部所有文件与恢复测试目录。确认分发空闲后 sync / trim、单独停止，待磁盘句柄释放后以 Windows 原生 CompactVirtualDisk 回收空闲块；VHD 从 10.233 GiB 缩至约 6.383 GiB。没有全局 shutdown、分发重装、工具升级或生产操作。

重开后 /opt、/home 的 9,229 个文件 / 链接路径、大小、修改时间、权限和所有者指纹一致，PHP 8.5.12 与 Node 24.22.1 可读取；Windows 的 artifacts 与 local-runtime 也与清理前元数据指纹一致。最后恢复分发停止状态，没有启动网站服务、执行恢复或重签历史验收。准确回执与盘账取[本轮清理汇总](../../../oms/doc_md/mainline/CHANGELOG.md#2026-11-06工作区与关联开发目录清理)所列本机证据目录。

## 2026-11-24 本地虚拟磁盘复核

只对 `oms-web-dev` 执行空块回收。单独停止后首次仍有占用句柄，后来取得独占访问才进行离线压实，VHD 从 6,856,638,464 B 变为 6,855,589,888 B。重开后 `/opt`、`/home` 共 12,241 个条目的路径与元数据摘要一致，PHP 8.5.12、Node 24.22.1 可用，共享新闻和帮助的 194 项 PHP 检查通过。再次停止后 VHD 恢复到 6,856,638,464 B，宿主盘净回收 0 B。对照收据见 [本机清理](../../../oms/doc_md/mainline/CHANGELOG.md#2026-11-24-本机清理与文档记忆同步)。

## 2026-12-15 隔离开发盘清理

从 `oms-web-dev` 回收九组合成测试的临时文件，以及 `failed-native-r1` 和 `stopped-staging-3ae-r3` 中由完整归档保留的五份重复文件。重跑这两次旧验证前，先核对 `oms/artifacts/oms-web-production-20261007/<批次>/<批次>-complete.tar.gz` 和同目录校验收据，按原相对路径在隔离目录重新展开。本次保留的两个全量种子环境、日常运行库和恢复快照各按原用途取用。

离线压缩前后 28 项工具与保留文件的摘要一致。重新运行 196 项内容核对、15 项成绩筛选检查及浏览器回归，均通过。退出后宿主盘占用从 7,094,665,216 B 降至 4,738,514,944 B。文件清理已计入两次测量的差额。记录见 `artifacts/maintenance-20261215/web-wsl-*` 和 `web-vhd-*`。未改生产或重签历史恢复结果。

## 启动、停止与维护

每个新 PowerShell 的开发命令先执行绝对路径存储入口。以下命令在 Windows PowerShell 中运行：

```powershell
. F:/zdamexy-workspace/websites/oms-web/UseDevelopmentStorage.ps1
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- bash scripts/local-runtime.sh start
```

启动入口是 [local-runtime.sh](../scripts/local-runtime.sh)。它使用本地测试库和既有公开投影，生成本工作区的 Nginx / PHP-FPM 配置，启动自身的四个服务。已有活跃进程时会拒绝重复启动；缺少真实资源 manifest、Python 环境或公开投影时也会失败。启动错误会尝试停止本次自己的进程，不能把部分启动当作网站可用。

每次启动先清除并重新编译当前目录的 Blade 与配置缓存，随后进行一次实际本地页面和适配器检查，全部通过才显示 ready。报告位于 `artifacts/startup-warm-*.json`，不轮询、不请求第三方。运行时关闭 PHP / Blade 的逐请求文件时间检查；修改 PHP、模板或配置后须停止并重新启动。修改前端后先重新构建再重启，普通浏览器刷新不能替代这些步骤。HTML 始终要求重新验证，带内容 hash 的资源可以长期缓存。

```powershell
. F:/zdamexy-workspace/websites/oms-web/UseDevelopmentStorage.ps1
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- bash scripts/local-runtime.sh stop
```

停止入口按工作区 PID 文件及进程命令行核对归属，发送 SIGTERM 并等待自己的进程退出。它不删除测试库或缓存，也不停止其他 WSL 分发或服务。停止失败先保留日志与数据诊断，不用全局 `killall` 或 `wsl --shutdown` 代替本任务的停止。

Nginx / PHP-FPM 正常退出会自行移除 PID 文件，不能把停止后的缺失文件判成服务故障。收尾需核对运行实例的实际归属和已停止目录没有残留进程，不凭 PID 文件单独推定存活。

主要日志为 `artifacts/nginx-error.log`、`php-fpm.log`、`php-errors.log`、`local-backend.log`、`local-catalog.log` 及 `storage/logs/laravel.log`。记录失败的页面、操作、发生时间和日志位置；不要把密码、cookie 或一次显示的接入秘密放入公开反馈。

构建、类型检查、安装和格式化由主执行者串行安排，检查期间冻结对应源码。恢复包包含当次 `vendor`、实际 `public/assets`、后端 venv 与适配器资源，恢复本身不重新安装依赖、不生成假 manifest。若必须重建，按 `composer.lock` / `package-lock.json` 与后端锁定依赖重建并重新检查；不能使用旧资源证明新源码，也不以 `--ignore-platform-reqs`、`--force`、忽略类型错误或临时换版本绕过失败。

现存 WSL 中的网页依赖重建入口是 `bash build.sh`，串行执行 Composer 无 dev 安装、npm ci、类型检查、生产资源与 Blade 编译；随后重新启动运行入口。需要 PHP 8.5 及其 intl、mbstring、curl、dom、fileinfo、iconv、openssl、pdo、phar、session、tokenizer、xml、xmlwriter、zip 扩展，Composer 2、Node 24 / npm、Nginx、Bash 与 Git。当前已有 Alpine 官方包提供这些工具，不需要上游 MySQL、Redis、ES 或 Docker。

后端不安装为另一份产品，运行入口通过相邻目录的 PYTHONPATH 使用源码。其依赖从相邻后端 `uv.lock` 导出带 hash 的 requirements，再在 F-backed Alpine 的本工作区 venv 中安装。下面是环境缺失时的重建方法，不是已执行的新系统恢复证明；需先保全运行数据、停止本地服务并安排串行检查：

```powershell
. F:/zdamexy-workspace/websites/oms-web/UseDevelopmentStorage.ps1
$env:UV_CACHE_DIR = 'F:/zdamexy-workspace/websites/oms-web/.dev-cache/uv'
uv export --project F:/zdamexy-workspace/oms-server/oms-backend --frozen --no-dev --extra test --no-emit-project --output-file F:/zdamexy-workspace/websites/oms-web/.dev-cache/temp/backend-requirements.txt
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web --exec env TMPDIR=/mnt/f/zdamexy-workspace/websites/oms-web/.dev-cache/temp PYTHONDONTWRITEBYTECODE=1 python3 -m venv .dev-cache/backend-venv
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web --exec env TMPDIR=/mnt/f/zdamexy-workspace/websites/oms-web/.dev-cache/temp PYTHONDONTWRITEBYTECODE=1 .dev-cache/backend-venv/bin/python -m pip install --require-hashes --cache-dir .dev-cache/pip -r .dev-cache/temp/backend-requirements.txt
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- bash build.sh
```

新检出的源码缺少运行库、公开投影和适配器二进制。按 F 盘对应批次的快照清单恢复文件与许可，再用 [verify-restored.py](../scripts/verify-restored.py) 核对 `versions.json` 列出的每个插件、下载响应和 SHA-256。

现有恢复脚本依赖原 WSL 环境，不安装 Alpine、PHP、Node、Python、Nginx 或系统库。更换系统环境、更新依赖或工具版本、变更公开投影路径时，须按新环境另建批次验证恢复。

### 隔离站与线上插件版本

2026-12-12 隔离站原有 5 个插件，与[帮助页](../resources/oms/help.json)相差 [beatoraja 0.8.9](beatoraja-089-20261126.md#生产发布)。在 `.dev-cache/local-runtime/legacy-ir/adapters/` 补入已核验的[12 月 10 日正式包](production-maintenance.md#2026-12-10-原生完整榜发布)中的该 JAR 和 `versions.json`。其余 5 个插件和 2 份许可逐字节一致。历史恢复快照保留原版本。

[启动检查](../scripts/warm-local.py)现按帮助链接读取清单、许可和每个插件，核对插件集合及 SHA-256。原目录实测能指出缺少 0.8.9 并退出，补齐后 18 个本地请求通过。后续出现差异时先核发布来源和帮助页的对应版本，不能只看文件数。[生产验收](../scripts/verify-production.py)也按候选包自带的帮助链接核对实际文件和下载摘要。

## 真人验收路径

使用本地注册的账号与本地接入密钥。测试账号、上传和帖子不会同步到生产，公开 LR2IR 历史只读。局部回归选受影响的行，整站验收覆盖全表。桌面和窄屏分别核对，记录失败步骤与反馈。

| 入口 | 玩家实际检查 |
| --- | --- |
| `/`、`/news`、新闻固定地址 | 首页有真实新闻与实际入口；文章、返回首页、导航和窄屏菜单正常；普通刷新能取得新页面 |
| `/download`、`/help` | 公开发行、启动/添加谱库步骤与开发状态准确；旧 `/#download` 能到独立下载页 |
| [长谱包与后退](production-maintenance.md#2026-12-15-谱包内搜索与连续查谱) | 筛选 7K 后展开《FREEDOM DiVE》，搜难度、作者或文件名。核对输入不发请求，点开一张后返回，关键词、原页和位置恢复。另从 mania 第二页连续进出两张详情，确认列表只查一次。再立即搜另一首，核对无需重试。主动提交相同条件应重新读取 |
| `/beatmapsets?ruleset=bms` | 从 Ginger Rush 带 PMS 筛选切到 616，关键词保留且不发键型，返回恢复 PMS。旧链接同时指定 616 与键型时需主动清除。手选下载来源再换同包难度，核对新散列、保留的来源和自动选源。点「复制难度链接」，核对 MD5、可用的 SHA-256 和手选来源。浏览器禁用剪贴板时核对手动复制。下载原包并添加到 OMS 后确认实际谱面 |
| `/beatmapsets?ruleset=mania` | 使用 Sayobot 查询真实 mania 集合、详情和实际下载。切换难度后复制链接，核对 sid 和新 bid。混合包只导入原生 mania，缺失原 `.osu` MD5 时不伪关联榜单 |
| `/ir?table=normal2`、单曲谱面榜 | 直达和刷新每页默认 50 首，翻页接第 51 首。再带 `limit=7&initial=S&q=a&page=2`，进单曲榜后 `table_page=2`，成绩从首页开始。返回保留筛选、页长和页码。试跳页、越界返回末页与零结果。搜「3」只匹配标题或作者，MD5 可用前 8 位或完整值 |
| `/ir?md5=实际MD5` | 从表内等级选一首查榜，段位组合或缺失 MD5 只跳原表。单曲榜不因 Ginger / 616 失败而丢失，人数和总量来自完整公开范围 |
| 谱面内参考混榜与同条件 | 一个、多个、全部、空来源选择分别影响最佳分、独立灯、人数、排名和分页；切到服务已证明的条件后仍按全范围排名，未知来源/条件/原灯与 LR2IR 旧身份如实展示 |
| `/users/实际OMS账号ID` | 登录自己的新账号、查看他人公开页；BMS/mania、来源、条件、公开最佳和近期最佳更新语义准确；不按同名合并历史身份，不显示虚构 PP、等级或逐局历史 |
| 本人个人页 `?section=history` | “我的完整记录”只向本人开放，逐局显示 OMS BMS / mania 的真实 UUID、游玩/接收时间与完整原条件；包括非公开记录，不受公开来源/键型/条件筛选影响，不混入外部状态和历史摘要 |
| `/account` | 原登录弹窗、注册、退出、换账号及跨标签切换；创建来源密钥仅显示一次秘密，原账号归属保留，撤销后真实交分被拒绝；迟到回应不泄露旧私有记录/秘密 |
| `/community`、新帖与实际帖子地址 | 发表、回复、编辑和删除自己的纯文本内容，核对链接、换行与作者权限。在隔离站令首次发帖或回复写入后丢失响应，改字再撤销，重试应返回同一 UUID 对应的原记录。回复跨页时让他人追加至下一页，重试仍须看到自己的原楼层，编辑后也要留在该页。输入后换号，未明确改归属时禁用发布 |
| `/rankings`、`/credits` | 玩家榜仅提供现有真实来源/范围及指标，条件选择、分页、本人的位置准确；许可和修改源码入口可达 |

旧 `/ir/#history` 进入本人完整记录；未登录先到 `/account?section=history`，登录后使用“我的完整记录”链接。旧 `/ir/#keys` 进入账号页。当前没有成绩删除接口，网站不提供虚构的删除记录操作。

当前客户端操作采用[固定 OMSIR 来源](../../../oms-server/oms_client_bridge_md/doc_md/other/oms-ir-account-login-snapshot-20261010.md)与[共同接线合同](../../../oms-server/dev_bridge_md/doc_md/subline/oms-player-site/constraints.md#客户端与网页入口)：原账号窗口直接注册 / 登录，选歌或本人记录按实际谱面主动查榜，无地址、启用开关或保存连接；旧 osu! API endpoint 空 / 在线开关 false。固定官方 OMSIR 不连接本文的隔离本地 API，本地账号与密钥不能用于该客户端的生产对照。

公开读榜可先在两端选取同一 MD5、来源、条件和页码，对照参考混榜和同条件榜。OMSIR 原账号现场验收按用户决定暂缓。恢复后，由用户通过 VS Code 非调试启动 `F:/zdamexy-workspace/oms`，按[线上真人路径](production-maintenance.md#真人验收)用原账号核对新局上传、切换账号和重新登录后的旧待交归属，以及保存后的 UUID。外部宿主真实交分、原生读榜与 P/C 各自留证。

## 本地快照与两次空目录恢复

恢复脚本仅处理本任务的测试数据。源码、运行依赖、测试库一致快照和测试登录状态有不同用途：

- Git 保存可公开的修改源码与许可；不保存运行数据库、恢复 tar、个人行或秘密。
- [snapshot-local.py](../scripts/snapshot-local.py) 只从明确源码清单和运行目录取文件，使用 SQLite 一致备份 API 生成独立 `live.db`，保全已提交到 WAL 的状态，不直接复制运行中主库冒充备份。要求 SQLite 至少 3.51.3、当前 schema 3、至少两个实际本地测试账号与齐全运行目录。
- 输出固定在网站 `artifacts/local-recovery/`，每轮保留 `r1` / `r2` 的 `local-runtime.tar`、`source-manifest.json` 和数据库快照。manifest 记录实际工作区字节、文件 SHA、工具版本和捕获方法；其 Git HEAD 只是来源信息，不表示未提交字节已提交。
- 本地验收状态含测试密码和撤销密钥的秘密，单独保留在 F 盘受保护文件；不进入 tar、Git 或公开报告。每轮状态须对应当次快照，不能用另一轮状态补签。
- 快照不含 Git 元数据、`.env` 凭据、`node_modules`、日志/PID/生成服务配置、其他数据库、投影字节或母库。Git 全历史另由当前仓库及 Git 归档保全。

在 Windows 创建状态或归档前，实际 NTFS 权限必须只允许当前所有者和 SYSTEM，不能用 WSL 的 chmod 代替。当前 `.dev-cache/local-runtime`、`artifacts/local-recovery` 以及两恢复目标的专用父目录均已设置此边界，子文件继承，实际证据为 `artifacts/recovery-acl*.json`。新批次先在明确的 F 盘位置创建专用空父目录并限制权限，再把不存在的恢复目标放在其内；不复用混有其他数据的父目录或扩宽权限。

以下是主执行者在尚未存在 `r1` 的新恢复批次使用的流程。若已有结果，先读取并沿用实际证据；脚本拒绝覆盖已存在的轮次或目标，包括失败的半成品。示例中的新目标父目录须已存在、直接位于 F、无符号链接，目标自身须不存在。

先完成实际 `verify-local.py` 检查，得到隔离账号对应的 `acceptance-state.json`。停止其他测试写入、冻结源码，再使用 [prepare-recovery.py](../scripts/prepare-recovery.py)：它以实际浏览器 API 创建并撤销新的 ED 接入密钥，通过现有维护 CLI 隐藏独立测试帖子，保全一次秘密及每轮状态，然后调用 SQLite 快照入口。没有预备账号或已有相同轮次时会失败，不自动清空。

```powershell
. F:/zdamexy-workspace/websites/oms-web/UseDevelopmentStorage.ps1
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- .dev-cache/backend-venv/bin/python scripts/prepare-recovery.py --round r1 --with-reply
```

r1 捕获已提交的策略；r2 先核实实际 checkpoint 为 `(0,0,0)`，固定撤销前 / 隐藏前的读事务，并保持到快照子进程结束。随后要求快照入口实际证明主文件仍为旧状态、WAL 为新状态，备份中包含新撤销 / 隐藏。不能只添加 `--require-wal-policy-delta` 参数来代替这些证据。每轮状态是 `.dev-cache/local-runtime/recovery-state-r1.json` 或 `recovery-state-r2.json`，与原验收状态分别保存。

每次 snapshot 会把最新一轮的 manifest / tar 以同盘硬链接发布到固定 `artifacts/local-recovery/` 基目录，保留 `r1` / `r2` 原件。`restore-local.mjs` 只接受此基目录，不能传 `.../r1` 或 `.../r2`；因此先完成 r1 的恢复与验证，再捕获 r2。不要把当前指向 r2 的输入标记为 r1。

```powershell
. F:/zdamexy-workspace/websites/oms-web/UseDevelopmentStorage.ps1
$OmsRecoveryBackup = '/mnt/f/zdamexy-workspace/websites/oms-web/artifacts/local-recovery'
$OmsFreshRecovery = '/mnt/f/zdamexy-workspace/oms/artifacts/oms-web-migration-20261007/local-native-restores/local-restore-r1-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- node scripts/restore-local.mjs $OmsRecoveryBackup $OmsFreshRecovery
```

[restore-local.mjs](../scripts/restore-local.mjs) 检查完整归档 SHA、路径与文件集合，保留并核对允许的符号链接，逐文件核 SHA，检查资源 manifest 和 SQLite 完整性。Alpine / PHP / Python / Node / Nginx 版本须匹配快照；后续 HTTP 门还核 SQLite 精确版本。恢复输出保持 `websites/oms-web` 与 `oms-server/oms-backend` 的相邻目录关系，并生成 `restoration-report.json`。

恢复脚本不会启动 HTTP。文件/SQLite 报告成功后，先停止原工作区的本地运行，再启动新目标；这些实例共用 loopback 端口，不能同时运行：

```powershell
. F:/zdamexy-workspace/websites/oms-web/UseDevelopmentStorage.ps1
# 同一 shell 沿用上面已确定的新目标；新 shell 须填入该实际绝对路径。
wsl -d oms-web-dev --cd /mnt/f/zdamexy-workspace/websites/oms-web -- bash scripts/local-runtime.sh stop
wsl -d oms-web-dev --cd ($OmsFreshRecovery + '/websites/oms-web') -- bash scripts/local-runtime.sh start
wsl -d oms-web-dev --cd ($OmsFreshRecovery + '/websites/oms-web') -- .dev-cache/backend-venv/bin/python scripts/verify-restored.py --restore-root $OmsFreshRecovery --acceptance-state /mnt/f/zdamexy-workspace/websites/oms-web/.dev-cache/local-runtime/recovery-state-r1.json --round r1
```

[verify-restored.py](../scripts/verify-restored.py) 对实际恢复实例核验进程归属、账号权限、完整私人 UUID 记录、公开投影与全范围混榜、独立灯/条件、密钥撤销和帖子隐藏，以及页面/资源/适配器的实际 HTTP 字节。它使用本地测试账号登录、重交已有 UUID 并退出，会改变测试会话，不能指向生产。默认报告为新目标的 `artifacts/recovery-http-r1.json`，已存在的报告不会覆盖；进入验证后的失败也保存报告。入口预检查失败可能尚未生成报告，保留错误输出并诊断，不能据缺少报告推定成功。

随后用新目标自己的 `local-runtime.sh stop` 停止该实例。若继续 r2，恢复原任务实例，运行 `prepare-recovery.py --round r2 --with-reply`，选择另一个新空目标，再按同样顺序启动并用 `--round r2` 与 `recovery-state-r2.json` 验证。每轮均须有文件/SQLite 与实际 HTTP 证据；成功标志、时间、SHA 和未完成项由主执行者填入迁移记录。两个目标都在同一个已安装 Alpine WSL 中，不能描述为两次 OS 重装或断网重装成功。

任何失败均保留原快照、受保护状态、恢复目标与报告；不清空后重试、不重新标记旧失败为成功。需要下一批验证时由主执行者明确建立新批次范围并调整入口，避免覆盖固定 r1/r2 证据。

## 旧设计保全与后续回退

旧设计存档位于 `F:/zdamexy-workspace/oms/artifacts/oms-web-migration-20261007/legacy-r3`，没有在资源受限的服务器上另建备份。组成包括 `legacy.bundle` 全历史、当前工作区实际字节与差异/状态、原介绍页/已发布源码/捕获 HEAD 的独立归档、原发布运行包，以及相应 SHA 和恢复报告。原介绍页的历史取证提交不代表当前源码或生产版本。

原 Google Fonts 是外部资源，另存 `offline-fonts/` 的公开字体、许可、CSS 和取得时间；离线旧介绍页在 `restore-original-offline/`。这是当次重新取得的公开字体，不证明历史上线时字节完全相同。原存档不改写，字体及离线版的证据见各自报告；文件核对不代签实际视觉效果。

用户确认本地效果后授权替换生产，2026-10-08 原版站已上线。上述旧设计存档及当次恢复证据保留 F 盘；现行回退来源、配对配置和保留当前库的操作只取[生产维护](production-maintenance.md#保留当前库的设计与源码回退)。本地测试恢复与生产灾难恢复分别处理。

设计回退只替换网站与已确认兼容的服务资源，继续使用同一个当前账号、成绩、来源资格、隐藏/撤销状态与社区权威库。数据备份/灾难恢复另行处理；不得把本文的测试 snapshot 或旧生产数据库覆盖后来新增的用户数据。备份与秘密存放在受保护的 F 盘范围，公开仓仅保留源码、说明和脱敏结果。
