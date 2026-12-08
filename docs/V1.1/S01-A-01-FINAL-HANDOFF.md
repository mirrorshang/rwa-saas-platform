# S01-A-01 最终交接补充（2026-12-02）

## 结论与基线

**当前状态：PASS（仅 S01-A-01 FINAL 已批准的测试迁移范围）。** Issuer 源码测试74/74、正式页面门控7/7、独立测试控制台9/9；TypeScript和Vite Build退出码0。住宅、债权真实Chrome发行流程2/2，19个页面状态及截图，Console Error 0。业务源码没有修改，原S02差异指纹未变。最终结果见第8节；第1～7节保留迁移批准前的历史检查记录，不能再将其中73/74和授权阻断作为当前结论。

| 工作树 | 未改变的 HEAD | S01-A 代码及首批证据提交 |
| --- | --- | --- |
| `s01a-issuer` / `codex/s01a-issuer-p1` | `d1dddd0fb401d081c745070500208807d1677cd8` | `813a8c194f6f883c4d0b8df11a79d239dcf01cca` |
| `s01a-vm` / `codex/s01a-vm-p1` | `3757deed239a75383d1606cf88ede342b92ee1f2` | `7783169ccc0e56d6669f50446413e44b8ae9e768` |

最终迁移修改原测试、新增测试Fixture、脚本、报告及日志；没有改业务代码、旧验收文件或旧证据。没有新 Commit、推送、PR 修改、合并或生产服务接入。PR 远端状态本轮不作新的核实声明。Issuer 精确远端父 commit 对象一致性仍沿用上一轮 NOT VERIFIED，不能用本次本地验证替代。以下第1～7节的“本轮/本次”均指测试迁移获批前的核验阶段。

## 1. 三个 P1 的代码关闭范围

| P1 | 已实现及证据 | 仍然保留的限制 |
| --- | --- | --- |
| DTO 法律主体跨字段校验 | Issuer `validate-published-dto.mjs` 和 V/M `publishedDisclosure.ts` 校验无 SPV 发行主体及双角色 SPV 发行/责任主体。真实双角色 DTO 正反例与缺失关系测试通过。 | 历史两条 SPV 数据继续隔离；真实主体、法律效力与重新发布决定不属于技术校验 PASS。 |
| 虚构法律文件下载 | V/M `authorizedFile.ts` / `InvestorContentPage.tsx` 阻断程序生成的法律文件替代下载；原件未核验时不给查看/下载入口，显示文件暂不可查看。 | 正例仅有模拟授权响应及文件字节单测；真实授权文件服务 NOT VERIFIED。 |
| V/M 五项测试失败 | 四项旧文案断言已按当前行为修正，未删除失败测试；第五项区分干净基线与原 S02 草稿影响，并覆盖无来源公告及历史版本隔离。 | 本轮 V/M 全部相关测试维持 86/86；不等于生产资金或法律服务通过。 |

## 2. Issuer 剩余测试的历史阻断记录（已由第8节关闭）

`apps/issuer/src/issuerPage.test.mjs` 使用 `http://issuer-module01-test.invalid/`，第 66～67 行仍寻找并断言存在“演示控制台”。正式实现 `App.tsx:515` 要求 localhost / 127.0.0.1 且显式 `?test=1`，所以普通页面正确隐藏入口。

旧测试后续还在第 80、96、146、160 行调用已移除的示例填充按钮，并通过旧虚构文件按钮准备住宅和债权发行数据。测试控制台指南已说明这些准备操作应来自独立控制台。仅反转第 67 行断言，或只更改 URL，都不能使原测试完整运行。

本轮新增独立核验 `s01a-01-gate-check.mjs`，不替换或跳过原失败测试。七种 URL 检查全部通过：非本机无参数、非本机 `test=1`、localhost 无参数、127.0.0.1 无参数、localhost `test=0` 均无入口；两个本机 `test=1` 入口可以打开辅助控制台，原有 KYB 和 Standard 结果注入有效且未创建资产或发行记录。该证据是 **JSDOM 页面运行检查，不是 Chrome 截图**。

独立 `/test-console` 在 `joint-test-host.mjs:30` 提供，宿主在第 55 行只监听 `127.0.0.1`；其结果注入、会话门控、草稿准备、备份及状态保护等现有功能测试 9/9 通过。该路径独立于普通业务导航；本轮没有启动宿主进行新的 HTTP/Chrome 路由验收，不能把源码与单测误称为实机网络隔离证明。

**执行阻断：**自动审批拒绝了重写原测试的方案，原因是“仅调整测试断言”的授权不允许删除现有流程覆盖。拒绝后未修改该文件，也未用跳过、提前返回或放宽断言获取 PASS。需要批准迁移原测试的准备数据和旧按钮操作，保留住宅/债权发行流程覆盖并保持业务代码不变；不是请求修改产品规则。

## 3. 迁移批准前的可复现结果（历史）

完整命令及退出码见 [命令清单](evidence/S01-A-01-20261202/commands.json)。前四行在 `apps/issuer` 执行；其余在工作树根目录执行。构建使用已安装依赖，输出到工作树外 `.worktrees/s01a-01-build-issuer-20261202`，未安装依赖。

| 命令 | 退出码 | 结果及日志 |
| --- | ---: | --- |
| `node --test src/issuerPage.test.mjs` | 1 | 0/1，原第 67 行失败；[日志](evidence/S01-A-01-20261202/issuer-page.log) |
| `node --test src/*.test.mjs` | 1 | 73/74，未跳过任何测试；[日志](evidence/S01-A-01-20261202/issuer-tests.log) |
| `tsc --noEmit` | 0 | PASS；[日志](evidence/S01-A-01-20261202/issuer-typecheck.log) |
| `vite build --outDir <外部目录>` | 0 | PASS；[日志](evidence/S01-A-01-20261202/issuer-build.log) |
| `node --test docs/V1.1/validate-published-dto.test.mjs docs/V1.1/joint-test-console.test.mjs` | 0 | DTO 4/4 + 控制台 9/9；[日志](evidence/S01-A-01-20261202/issuer-contract-console.log) |
| `node docs/V1.1/validate-openapi.mjs` | 0 | 75/77 路径、784 引用、5 DTO；[日志](evidence/S01-A-01-20261202/issuer-openapi.log) |
| `node docs/V1.1/s01a-01-gate-check.mjs` | 0 | 七种入口 PASS；[日志](evidence/S01-A-01-20261202/issuer-gate.log) |

V/M 在对应工作树 `apps/investor-portal` 执行 `node --test src/*.test.mjs`、`tsc --noEmit`、`vite build --outDir <外部目录>`，退出码均 0，测试 86/86。证据位于 V/M 分支 `docs/V1.1/evidence/S01-A-01-20261202/`，详见该工作树 `S01-A-01-VM-EVIDENCE.md`。

## 4. 迁移批准前的 Chrome 证据分期（历史）

本次整理的 Chrome 记录来自 S01-A 代码提交 `7783169ccc0e56d6669f50446413e44b8ae9e768`，**没有本轮新 Chrome 运行或截图**。V/M 业务源码与该提交一致。

- V/M `docs/V1.1/evidence/S01-A-20261202/browser-result.json` / `vm-browser.log`：Chrome headless 1440×1000，3 条路由，Console Error 0。
- `01-published-file-unavailable.png`：已发布引用缺原件服务，无下载入口。
- `02-unpublished-example-unavailable.png`：旧示例无发布来源，无核验或下载入口。
- `03-dto-browser-route.png`：两条历史 SPV 记录被隔离，有效项目仍可见；DTO 正反例的实际结果以 JSON 为准，截图自身不证明函数断言。
- 三条实际路由分别为 `/v/galaxy-assets/disclosures/galaxy-assets--OFF-3001/0`、`/v/harbor/disclosures/residence-01/0`、`/v/galaxy-assets/opportunities`。

## 5. 历史 SPV 隔离规则

V/M `generated/published-offerings.json` 第 3、4 条仅声明收益责任主体/偿付主体，却将 SPV 写为权益法律发行主体。`data.ts` 逐条校验、隐藏无效记录并显示拒绝原因，其他有效披露可读取。没有给历史 DTO 自动补角色、改写发布快照或使用旧订单授权当前版本。

这两条记录的新发布须由有权主体核实法律文件和角色关系，仍为 **BLOCKED（待产品/法律确认）**。该状态不影响校验守卫测试 PASS，但不能被表述为历史记录已经合法修复。

## 6. 工程接入边界与生产未验证项

现有前端向 `/api/v1/public-disclosures/{publicationId}/files/{fileId}?version=…&channel=…` 请求授权，校验返回文件的 ID、版本、名称、公开/可引用状态、到期时间及文件响应。无合法原件或链接失效时保持不可查看；下载和阅读不生成签署事实。

工程师仍需实现服务端身份/租户/渠道鉴权、不可变发布版本和文件绑定、有效授权及失效处理、真实文件存储与获取。前端字段匹配不能证明文件真实性、内容完整性、授权人的法律资格或服务端安全性。真实文件服务 **NOT VERIFIED**。

| 当前已实现并有本机证据 | 尚待工程/产品接入或确认 |
| --- | --- |
| DTO 结构与跨字段守卫、历史错误记录隔离 | 真实主体、法律适格性、历史资料合法重新发布 |
| 文件入口保守禁用与授权响应/版本检查 | 真实授权文件、服务端安全和签署/存证服务 |
| 本机隔离控制台、模拟结果注入和状态保护 | 真实支付、钱包、身份/KYC/KYB、法定登记、资金主账 |
| 本地金额、收益与本金流程测试 | AED→U 生产换算、法定本金映射、Claim 失败重试规则 |

上述生产资金、身份、法律服务均 **NOT VERIFIED**，没有自行确定待决金融规则。

## 7. 原工作树保护与交付状态

原 S02 草稿仍为 Issuer 1 文件、V/M 7 文件；完整 tracked diff 哈希分别为 `30c818a3bbeb91759229a20385a394ebb9195e99`、`7b621dc27e553db784ef0f86440f37de2bdb91f2`，与开始前一致。两个 S01-A HEAD 未变，原提交及历史文件未覆盖。

本次新增报告、入口检查脚本与证据尚未提交；`.log` 文件被仓库默认忽略，交接时应连同证据目录保存。本次停止在旧测试迁移授权边界，未进入 S02。不能宣称 S01-A-01 完成标准已经全部达到。

## 8. FINAL 已批准测试迁移的最终结果

### 8.1 改动范围及覆盖

产品负责人后续明确批准迁移测试数据准备与旧按钮操作。原4处示例按钮仅填输入，正式页面仍有完整字段、文件选择、保存、Ready和确认能力，未发现需要用数据注入代替的必要正式操作。

逐项步骤及4处按钮映射见 [迁移映射](S01-A-01-TEST-MIGRATION-MAP.md)。原业务断言保留：住宅CNY价格/估值、债权400000、Actual/365 Fixed、两类发行金额及容量占用、发行准备路由、重挂载后的2组实体与确认快照。新增空资料、待扫描文件、不可整除、披露未核验的阻断断言，没有删除、skip或降低原业务断言。

测试Fixture只初始化虚构企业原KYB申请和空业务集合；通过既有独立控制台返回KYB、套餐、钱包、文件和原发行任务结果。资产、权益、Offering创建及Ready、确认、责任声明、发起发行全部由正式页面实际交互完成。

| 文件 | 改动 |
| --- | --- |
| `apps/issuer/src/issuerPage.test.mjs` | 将旧入口和填充按钮迁移为Fixture输入、文件选择、既有控制台结果；保留原测试并补负例 |
| `apps/issuer/src/issuerPage.fixture.mjs` | 测试输入、正式存储序列化、运行原控制台脚本的Helper |
| `docs/V1.1/s01a-01-gate-check.mjs` | 上一阶段新增，最终重新执行7种URL门控 |
| `docs/V1.1/s01a-01-final-check.mjs` | 执行源码测试、门控、控制台、TypeScript及外部目录构建，保存完整命令和输出 |
| `docs/V1.1/s01a-01-issuance-browser.mjs` | 仅测试用的127.0.0.1宿主和隔离Chrome，逐控件执行住宅/债权发行，保存截图与步骤 |
| 两份S01-A-01报告及新证据目录 | 分期记录历史失败、最终通过、风险和差异 |

最终交付为未提交工作区改动。HEAD仍为上表SHA，不把未提交测试迁移描述为已有修复Commit。S01-A原代码提交完整保留。

### 8.2 最终命令与结果

工作树根目录执行 `node docs/V1.1/s01a-01-final-check.mjs`（退出码0）；该脚本执行下表命令。实际绝对可执行文件、完整测试文件列表、工作目录、开始/结束时间及退出码见 [commands.json](evidence/S01-A-01-FINAL-20261202/commands.json)；日志为未截断的`.txt`。

| 实际命令（相对路径等价表示） | 工作目录 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| `node --test src/*.test.mjs`（runner明确展开11个文件） | `apps/issuer` | 0 | **74/74，fail0，skip0**；[完整输出](evidence/S01-A-01-FINAL-20261202/issuer-tests.txt) |
| `node docs/V1.1/s01a-01-gate-check.mjs` | 工作树根目录 | 0 | **7/7**；[完整输出](evidence/S01-A-01-FINAL-20261202/issuer-gate.txt) |
| `node --test docs/V1.1/joint-test-console.test.mjs` | 工作树根目录 | 0 | **9/9，fail0，skip0**；[完整输出](evidence/S01-A-01-FINAL-20261202/issuer-console.txt) |
| `node <既有typescript/bin/tsc> --noEmit` | `apps/issuer` | 0 | PASS；[输出](evidence/S01-A-01-FINAL-20261202/issuer-typecheck.txt) |
| `node <既有vite/bin/vite.js> build --outDir <外部目录>` | `apps/issuer` | 0 | PASS；[完整输出](evidence/S01-A-01-FINAL-20261202/issuer-build.txt) |
| `node docs/V1.1/s01a-01-issuance-browser.mjs` | 工作树根目录 | 0 | **住宅/债权2/2**，19截图，Console Error0，19次采样无横向溢出 |

构建目录为同级 `s01a-01-final-build-issuer-20261202`，未写入原工作树dist，未安装依赖。构建保留既有“大于500kB chunk”提示和外部目录不自动清空提示，均非构建失败。

V/M代码和HEAD未变；上一阶段86/86及TypeScript、Build退出码0继续保留为历史证据，本次没有重复执行V/M或宣称有新V/M浏览器验收。OpenAPI与DTO沿用第3节历史记录，本次未改相关内容。

### 8.3 真实Chrome操作证据

最终通过运行：`evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/`。

- [完整浏览器结果、逐控件步骤及实际URL](evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/result.json)
- [最终本机业务状态](evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/final-state.json)
- [住宅提交原任务](evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/residential-08-submitted.png)
- [住宅本机已发布](evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/residential-09-local-published.png)
- [债权未核验披露阻断](evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/debt-06-confirmation-blocked.png)
- [债权本机已发布](evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/debt-09-local-published.png)

Chrome headless真实浏览器，1440×1000，隔离新profile。两条流程从空业务集合开始，经表单、原文件选择器、Ready、确认快照、七组检查和责任声明，正式页提交任务。控制台只回传原对象结果。每条最终各1任务、1发布快照；刷新后保留；总计2资产/2权益/2项目/2Offering/2任务/2发布。原任务状态为“已提交→执行中→已核验”，发布状态为“Sandbox 已发布”，不能推断生产发行或Token已发行。所选PDF是仓库既有明确标注无法律效力的测试样例。

已目视检查上述4张关键截图：提交状态与禁用按钮、未扫描阻断原因、住宅与债权发布标题均可见，无明显遮挡。19张截图和全文采样均保留，不宣称全站或其他分辨率验收。页面仍有旧环境说明属于既有UI，本次不进入S02、不整改。

**首次浏览器运行失败记录保留：**`chrome-2026-12-02T05-21-29-841Z/result.json`，退出码1。新增测试把原任务终态误写成“成功”，实际为“已核验”。依据`issuerModule02.ts`的结果映射和既有`issuerModule02.test.mjs`第68行修正为精确等值断言，没有放宽为任意成功状态，没有改业务逻辑。再次完整运行两流程通过。

### 8.4 差异与原工作区保护

- Issuer `git diff --name-only -- apps/issuer/src ':!apps/issuer/src/issuerPage.test.mjs'` 为空；所有tracked业务源码与HEAD一致；新增源码目录文件仅测试Fixture。
- V/M无tracked改动，本次未写入其代码或证据。
- 原S02 Issuer仍只有`App.tsx`；V/M仍7个文件。tracked diff哈希仍分别为`30c818a3bbeb91759229a20385a394ebb9195e99`、`7b621dc27e553db784ef0f86440f37de2bdb91f2`。
- `git diff --check`退出码0。交付差异及文件清单见本目录最终证据中的`final-git.diff`、`added-test-report.diff`及`handoff-manifest.json`。
- 没有Commit、push、PR修改、合并、reset、stash或清理原修改。测试宿主与本轮Chrome已退出；外部构建产物和隔离profile保留供复核。

### 8.5 保留风险与停止点

三项P1的本地关闭范围仍以第1节为准；两条历史SPV记录继续隔离，其重新发布保持 **BLOCKED（产品/法律决策）**。真实授权文件服务、生产资金、身份、法律及链上服务继续 **NOT VERIFIED**。AED→U生产换算、法定本金映射和Claim失败重试规则未自行决定。

本任务所需测试迁移和本机验证完成，等待产品负责人独立审核。不宣称V1.1整体完成，不自主进入S02。
