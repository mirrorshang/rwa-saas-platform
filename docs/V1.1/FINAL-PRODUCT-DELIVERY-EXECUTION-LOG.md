# V1.1 最终产品交付执行日志

最后更新：2026-12-02（北京时间）。原 S00～S11 Goal 已按产品负责人指令停止自主实施；本文件保留历史检查点，**停工交接状态以文末「终止与成果保全交接」为准**。每阶段只记录实际证据和提交，不以计划代替验收。

| 阶段 | 当前状态 | 已验证证据 / 下一步 |
| --- | --- | --- |
| S00 基线和范围审计 | 部分完成 | 冻结 PRD/DEC、三工作树和 PR 基线已核；完整页面/按钮清单尚未逐项签收。 |
| S01 FINAL-FIX 剩余问题 | 部分完成 | 契约、5 份 DTO 结构和两条 Dubai 同源数据通过；全部异常反例尚未复核。 |
| S02 正式页面 UX | 部分完成 | 主要业务页已去除测试入口、示例填充与直出测试术语；两条主链路业务页未检出 Mock，余页仍需逐页最终审核。 |
| S03 测试控制台与共享数据 | 部分完成 | 独立控制台已备住宅/债权资料草稿、虚构 PDF、原 KYB/套餐/钱包/文件/发行任务外部结果；Issuer 发布、M 独立决议、V/M 订单和 Claim 回流有既有 Chrome 证据。新发行控制与一键完整场景仍待浏览器验收。 |
| S04 Issuer 浏览器 | 部分完成 | 两条主路径共 43 张 Issuer 页面状态截图、11 个去重 URL；全站其他操作和异常态待验。 |
| S05 V/M 浏览器 | 部分完成 | V 27 张、26 个去重 URL；M 21 张、13 个去重 URL；账户、订单、持仓、消息、披露和客服已补拍，详情/异常态未全覆盖。 |
| S06 同源联合闭环 | 关键路径通过、全量待验 | 住宅 AED 租金与债权 12 期利息、到期本金的双渠道订单和投后回显通过；住宅 Claim V Unknown 同请求成功、M 失败，以及债权首期利息/本金 Claim 均有 Chrome 关联证据。其余异常逆向路径仍待验。 |
| S07 页面级视觉与控件 | 部分完成 | 关键页面 1280/1440/1920 采样，当前住宅 65 页、债权 29 页 0 溢出；其余页面视觉、字段和控件待逐项确认。 |
| S08 操作手册 | 主要完成 | 依用户最新要求沿用 Issuer V1.0 手册，新增 V1.1 增量交接；V/M 完整手册、开发 PRD 和测试控制台指南已形成并补当前截图。领取异常细节仍待产品规则确定。 |
| S09 Platform Admin 文档 | 已核对，无需改写 | 现有 P01～P18 逐页 UI-Ready 规格、2026-11-20 完整性审计和 README 均记录产品负责人确认；本轮不开发 P 前端。生产参数仍待独立决策。 |
| S10 V1.5/V2.0 整理 | 已形成候选 | Docs-only Draft PR #24：原 42 个历史 ID 逐项归属，现行 V1.5 产品/UI PRD 与 README；V2/V3/TBD 原批准池不改版号。待产品负责人复核归属。 |
| S11 工程交付 | 部分完成 | Issuer、V/M、Docs-only 三条 Draft PR 已建立；最终报告和文件索引待提交，全站回归仍有明确缺口。 |

下文按发生顺序保留历史检查点、旧 SHA 与当时判断；当前结果以本表和文末最新联合会话记录为准，不将早期失败截图或旧哈希当作最终通过证据。

## 基线核对（S00 已验证部分）

- Issuer 工作树 `.worktrees/v11-issuer`：`feat/v1.1-issuer-investment-disclosure-and-spv`，本地与 GitHub 远端均为 `9adf92c3d32ffe225448c40f6e3d5055443f48ef`，无未提交文件。PR #22 Draft/Open/Unmerged，Base `release/v1-engineering-handover-20261116`。
- V/M 工作树 `.worktrees/v11-vm`：`feat/v1.1-vm-investment-disclosure-and-spv`，本地与 GitHub 远端均为 `0166bd286409565ae6891aa12ba14673aee9dcc4`，无未提交文件。PR #23 Draft/Open/Unmerged，Base `feat/vm-investor-platform-productization`。
- 主工作区存在其他工程师的未提交文件；本任务只在独立工作树操作。PR #21 Approved R01～R06 DEC 与跨端补充 PRD 已从 SHA `630fa4b99c6b14aca430c4d3ea7b1c19d6f94981` 读取。PR #21 仍为 Draft/Open/Unmerged。
- Issuer 当前导航为工作台、资产与发行、投资者门户、投资者与认购、资金与结算、Token 管理、收益与分配、数据与报表、企业管理；资产、权益、Offering、发行准备有详情路由。V/M 实际 HTML 入口是 `redesign.tsx`，`main.tsx` 是未使用的旧原型入口；V/M 共用首页、列表、详情、企业、账户、四步认购、订单、持仓、收益、消息、披露、客服等页面，另有隔离 `/demo`。
- R01～R06 保持：六模板公开白名单、三类权益独立、已有单层 SPV、固定发行快照与动态容量分离、文件授权及版本、Issuer 权威披露与 M 独立 Listing。住宅和单笔债权是当前两条闭环，其他四模板不提前开放。

## 已发现问题与待决

1. `docs/V1.1/generate-openapi.mjs` 的 `V11Spv` 只有旧单角色；`PublishedOfferingDisclosure.spv` 无 `roles[]`；Asset 原币字段与 `moneySchemaVersion` 缺失；校验器只检查路径和 `$ref`，未验证真实导出 DTO。这是 S01 必修。
2. 前次 Dubai 测试资产名称、地区与北京详细地址/权利人语义冲突；历史证据保留，新数据集需重新建立。
3. V/M `data.ts` 仍导入静态披露快照；Issuer 与 V/M 的动态账本是分离本地存储，M 运行时无合法 Listing 决议入口。S03/S06 需最小隔离适配，不能靠同值 fixture 声称联动。
4. 正式页面出现 Mock、演示、内部对象名称。非生产环境标识需移到统一外壳或测试入口；不能把真实金融服务伪装成已开放。
5. AED 住宅净租金如何按获批准依据形成 U 可分配额，需要遵守现有显式换算流程；不自行设定生产汇率。法定本金映射、Claim 失败重试、法律适格性仍按 DEC 待决，不自行新增规则。

## 下一动作

完成 S00 文档和页面清单；按 S01 建立语义一致的新测试数据，再开展 S03 的隔离共享测试适配。

## S01 契约阶段实测（2026-11-30）

- `node docs/V1.1/validate-openapi.mjs`：PASS。先新增断言并确认旧生成文件因缺住宅金额契约而失败，再更新生成器和重新生成候选 OpenAPI；75 条 V1.0 路径保留，候选 77 条路径、784 个已解析引用。
- `validate-published-dto.mjs` 对三份现有 Issuer 导出 DTO 做结构校验，并以缺币种、未知及重复 SPV 角色作为反例；均通过。此处仅证明 DTO 结构，历史 Dubai 样本的地区/地址语义矛盾仍未解决，不能作为新闭环数据证据。
- Issuer `node --test 'src/*.test.mjs'`：62/62 PASS，0 FAIL、0 SKIP；`node node_modules/vite/bin/vite.js build`：PASS，Vite 仅提示单个构建块超过 500 kB。`npm` 命令当前不可用，使用本机 Node 直接执行。
- 浏览器与真实后端仍未在本阶段复验，不能据以上检查标记 S04～S07 PASS。

## 住宅跨端检查点（2026-11-30；暂非最终验收）

- 本地同源宿主 `/test-console`、`/issuer`、`/v`、`/m` 在显式启用的 127.0.0.1 会话中共享状态，普通生产构建入口不启用联合写入。Issuer 发布快照、动态销售/容量及独立 M Listing 决议分开保存。
- 浏览器从空状态创建 `Dubai Property A LLC`、`Dubai Marina 住宅租金收益参与权首期`；住宅月合同租金 AED 10,000、已核月净租金 AED 8,500。完成 KYB 模拟结果、资产 Ready、收益参与权 Ready、Offering 确认和 Sandbox 发布；V 显示实际 Issuer DTO，M 在未申请时不可见，申请并批准上架后可见，暂停后仅 M 受影响。Issuer 时钟推进后两端认购状态更新。
- V 投资者经正常账户页面注册、提交 KYC；独立控制台返回审核及钱包就绪。投资者在正式四步页面阅读文件、创建 100 份/1,000 U 订单，完成本地支付、配售、登记、交付；M 可售量从 25,000 减至 24,900；Issuer 通过已有订单状态迁移收到同一请求并登记 100 Token 持有人。以上为本地模拟业务状态，未接入生产支付、登记或链上服务。
- 浏览器记录与截图：`docs/V1.1/evidence/joint-dubai-20261130/run-log.json`、`01`～`37` 阶段截图、`published-offering-v1.1.json`；本次 39 个页面检查均无 Console Error 或横向溢出。最近一次住宅 DTO SHA-256：`6B76D8DF9C89D5246958D46153F03EAFC6B0F4FBE1359FCED95A898F1010FC0F`。当前截图仍含开发文案，不能作为最终 S02/S07 手册截图；浏览器生成的部分 ID 非确定性，最终证据需在最终功能 SHA 上重跑并重新计算哈希。
- 当前代码回归：Issuer `node --test 'src/*.test.mjs'` 66/66，V/M 78/78；两端 `tsc --noEmit` 与 Vite Build 通过；OpenAPI 校验 75 条原路径、77 条候选路径、784 引用、4 份 DTO 样本 PASS。构建有单块超过 500 kB 的非阻断提示。第一次误在仓库根目录运行单测得到 0 个测试并找不到依赖，随后已在各应用目录重跑；测试日志以正确目录结果为准。
- 修复一项新增适配器回归：Issuer 组件使用未定义的全局 `location`，导致 JSDOM 页面测试失败；改为 `window.location` 后 66/66 通过。

## 住宅双渠道与收益联测（2026-11-30；暂非最终验收）

- 后续同一 Chrome 会话从 M 正常账户页面创建第二名投资者、提交 KYC，由独立控制台按账户回传通过及钱包就绪；M 完成第二笔 100 份订单。V/M 共用 25,000 份发行容量，最终剩余 24,800；Issuer 收到 `ORD-3001`、`ORD-3002` 两笔独立完成订单、两名持有人共 200 Token。测试脚本首次误点第一个账户的同名控制台按钮，M 订单被 KYC 守卫拒绝；修正按邮箱定位按钮后复测通过。失败截图保留为 `failure.png`，成功日志以最后一次 `run-log.json` 为准。
- 发现现有住宅收益上报和旧分配草稿表单把 AED 租金硬编码为 CNY，并预设 1 U = 8 CNY。已改为显示资产原币、手工输入本次换算依据；历史 `sourceAmountCny` 保持 CNY 语义，新报告记 `sourceAmount`/`sourceCurrency`，原币与资产币种不符时阻断。单测覆盖 AED、缺币种、币种冲突及历史 CNY。
- Issuer 正式页面以 AED 8,500 和**明确输入的本地测试依据** `1 U = 4.25 AED`，生成净额 2,000 U；固定 `2026-12-31` 的 `HSP-3001` 双持有人快照，批次 `DST-1001` 两人各 1,000 U，确认后在测试控制区逐笔记录 `DPA-3001`、`DPA-3002` 支付成功。该换算值仅为本地联测输入，未验证生产汇率或实际资金。
- Issuer 的已付收益账本以来源发布 ID、原始订单请求、投资者账户和支付记录形成只读本地投影。V 的 Alice 与 M 的 Carol 各只看到本人 1,000 U 的已付收益；无权账户、错误发布 ID 和非 loopback 会话被拒绝。该路径属于模拟**直接支付**；投资者 Claim 发起与结果回写尚未打通，不能标记完整闭环通过。
- 当前增量验证：住宅收益测试 6/6、Issuer 联测测试 4/4、V/M 收益投影测试 1/1，均 PASS；当前两端全量单测 Issuer 67/67、V/M 79/79，TypeScript 检查和构建通过。正式页面文案整改后仍需再做最终回归。

## 债权双渠道全期联测与本金投影（2026-11-30；暂非最终验收）

- 与住宅案例隔离清空本地状态后，浏览器在 Issuer 创建 `Dubai Debt B LLC` 和单笔固定利率债权，投资者名义本金 400,000 U，年合同利率 12%，Actual/365 Fixed，每月付息、2027-12-01 到期还本。M 经独立 Listing 申请和上架后开放；V、M 分别从正常账户/KYC/四步认购页面完成 2,000 Token、200,000 U 订单。Issuer 收到 `ORD-3001`、`ORD-3002`，固定两位各 200,000 U 权益持有人，V/M 共用可售容量减为 0。
- Issuer 页面操作生成 12 个月息事件与逐月固定快照、确认并分别支付两位持有人：12 个批次、24 笔利息流水合计 48,000 U。首期 31 天毛额 4,076.712329 U，分为 2,038.356165 U 和 2,038.356164 U；V/M 保留六位小数。到期独立本金批次 400,000 U，2 笔各 200,000 U 已支付；`investorIncomes` 仍只有 24 条利息，不混入本金。Issuer 随后更新清偿后登记、Token 处置并生成 `DCO-OFF-3001`，持有人剩余权益及 Token 均为 0。
- 修复 Issuer 本金只在独立付款流水、不在收益账本导致 V/M 不回显的问题：只读投影要求原发布 ID、订单、账户、债权计划、固定持有人快照、已完成批次和原支付流水相符。V/M 分开显示已付利息和已偿本金，并使用发行方快照本金核对剩余 0 U，不用认购价格推断本金。浏览器最终各渠道显示 200,000 U 已偿本金；12 期利息累计 V 为 24,000.000006 U、M 为 23,999.999994 U，六位小数尾差合计仍为 48,000 U。
- 真实 Chrome 脚本 `docs/V1.1/joint-dubai-browser.mjs` 成功运行；债权证据 `docs/V1.1/evidence/joint-debt-20261130/run-log.json` 与 `01`～`38` 截图，其中 `37`、`38` 分别为 V/M 本金及收益终态。最终浏览器检查未发现 Console Error 或横向溢出；截图仍可见测试说明/示例文案，故 S02/S07 尚未验收。浏览器生成的部分 ID 和时间每次不同，正式最终证据需在最后代码 SHA 重跑。
- 新住宅 DTO SHA-256 `5DB6DFD3EEDF179638DEF30947002F8558E02C2E039E3B7EEA13128D68DC091D`；新债权 DTO SHA-256 `6F2CCE93C94E53AFBD439747E77F6085CA1FDDF401CBA8E87C43863CEDC156AD`。这两个哈希仅对应本次浏览器输出，不应和未来重跑后的文件混用。
- 增量单测先确认新本金投影测试失败，修复后 Issuer 67/67、V/M 80/80 PASS；两端 `tsc --noEmit` 与 Vite 构建 PASS。OpenAPI 保留原 75 路径，候选 77 路径、784 个引用、5 份实际 DTO 样本 PASS。下一步是全站文案、独立控制台覆盖、Claim 双向回流和产品交付文档。

## 产品负责人范围调整与文档核对（2026-11-30）

- 只做产品/UI 与工程交接；非关键流程不反复运行浏览器或全量单测。后续验证集中在实际改变的流程和文档引用。
- `docs/PLATFORM-ADMIN/README.md` 列齐九个一级导航、P01～P18、I67/I68 及逐页 UI-Ready 规格；`docs/Platform Admin V1.0 产品设计完整性审计报告.md` 已在 2026-11-20 复审并由产品负责人确认。故 S09 不新写 P 端 PRD；仍保留角色、法域、Provider、计费、指标/API 等后续决策门。
- V/M 分支新增 `docs/INVESTOR-PLATFORMS/V-M-V1.1-USER-MANUAL.md` 与 `V-M-V1.1-DEVELOPER-PRD.md`，继承已批准 DEV-08 逐页规格，并补当前发布、Listing、双渠道、住宅/债权投后差异。Issuer 分支新增 `docs/V1.1/ISSUER-V1.1-ENGINEERING-HANDOFF.md`；V1.0 全流程手册不重复编写。当前文档仍需跟随最终前端和 PR SHA 核对，不据此宣布整体验收完成。

## 投资者结果隔离与账户文案复核（2026-11-30）

- 发现联合模式的进度页仍允许投资者自行确认付款、配售、登记和凭证交付；已将这些外部结果操作移到独立 `/test-console`。控制台按原订单键、当前会话与前置阶段守卫写入，不创建订单。正常页面只完成 KYC 申请、文件阅读、订单创建及付款请求；旧显式 `?demo=1` 与联合入口分离。
- 联合模式账户页不再把导航自动带入 `?demo=1`，不展示本地验证码、内部钱包操作 ID 或自行设置钱包就绪按钮。验证码仅在独立控制台显示；控制台新增 KYC 通过/失败/未知、钱包就绪/失败/未知，并在停用联合会话时阻止点击及写入。正式账户页的申请按钮、认证状态、认购订单号及文件版本改为用户可读文案。
- 账户按钮文案变化后，更新 `joint-dubai-browser.mjs`，并在最终 V/M 构建上重新运行同源真实 Chrome 双链路：住宅 39 页、债权 29 页，均 0 Console Error、0 横向溢出；四个订单终态页无自确认按钮。债权仍为 12 期利息、24 笔利息付款 48,000 U、2 笔本金付款 400,000 U，V/M 分别回显各自已付利息和 200,000 U 本金。证据见两个 `evidence/joint-*-20261130/run-log.json` 与对应截图。
- 本次住宅公开 DTO SHA-256 为 `ce58130c2feb5ce22c72b37f128b9430583ddbb9a493d98143e7e23e139a0254`，债权为 `37713f804d80dff892efa5660606c3ee6c6919789df24a295dd0ff1418931d9c`。V/M `tsc --noEmit`、Vite 构建和控制台脚本语法检查通过；本次未重复全量单测。页面级全站文案、控制台完整结果集、Claim 异常链路与 S10/S11 尚未完成。

## Claim 既有请求外部结果与文档补齐（2026-11-30）

- 独立 `/test-console` 增加对**已经由投资者正常收益详情发起、仍在 processing 且带原 requestId** 的 Claim 注入 paid/failed/unknown。守卫要求显式联合会话、精确事件存储键、领取方法和非本金事件；终态不可重写，也不生成分配事件或新请求。控制台保留原请求 ID，正式页面仍用用户可读结果。针对成功/失败/未知、禁用会话、缺原请求、本金事件及重复注入，`node --test docs/V1.1/joint-test-console.test.mjs` 为 2/2 PASS；`git diff --check` PASS。
- 当前 Issuer 的同源收益投影只回显已实际支付记录，**不会产生待领取 Claim 事件，也没有 Claim 结果回 Issuer 的权威关联**。因此 S03 Claim 结果注入只是对既有 V/M 本地申请的受控测试能力，不能把 S06 Claim 跨端闭环标为完成；真实服务和失败重试产品规则仍待独立批准。
- 新增 `V1.1-TEST-CONSOLE-GUIDE.md`，逐步写明双工作树构建、必填的 V/M dist 参数、会话隔离、Issuer 与独立控制台职责、住宅/债权复现和控制台未完成项。V/M 使用手册已链接本次实际截图及历史结构参考，并明确未补拍页面不是最终视觉验收证据。Docs-only Draft PR #24 已逐 ID 核对原 V1.5 42 项，P01～P18 已确认 UI-Ready 无需重写。

## 控制台状态备份与重置（2026-11-30）

- 独立 `/test-console` 新增受限 JSON 导出、导入和重置。只处理 `rwa-v11-joint-*`、Issuer 状态、`rwa-mock-*` 与 V/M 草稿/会话等联测键，不触碰其他应用键；导入文件版本和键范围须检查，10 MB 上限，导入及重置需用户明确确认。导出/导入不含启用标记，导入后须重新手动启用，避免备份自动恢复写权限。
- `node --test docs/V1.1/joint-test-console.test.mjs`：3/3 PASS，覆盖 Claim 原请求/终态、停用会话、状态备份恢复、无关键保留及重新启用门槛。`git diff --check` PASS。本次未改 Issuer/V/M 正常业务流程，未重复运行 68 页浏览器主路径；浏览器中真实文件选择/保存体验仍待页面级验收。

## Issuer 测试辅助入口从普通页面隔离（2026-11-30）

- `apps/issuer/src/App.tsx` 的侧栏及空企业工作台不再在普通页面显示“演示控制台/载入演示场景”；仅 loopback 的显式 `/issuer?test=1` 可见测试辅助入口。独立 `/test-console` 提供该链接。联合浏览器脚本在显式已启用会话中通过测试事件打开原辅助面板，正常 Issuer 截图不带入口。
- Issuer `tsc --noEmit` 与 `vite build --base /issuer/` PASS。真实 Chrome 重新走住宅 39 页、债权 29 页，均 0 Console Error、0 横向溢出；日志中 Issuer 业务页出现“演示控制台”入口的页数为 0。住宅收益和债权 12 期利息/独立本金主路径仍完成。该检查仅证明入口隔离和主路径；面板内部控制项尚未完全迁到独立控制台，普通业务页其他开发文案仍待逐页清理。

## 工作台测试入口补漏（2026-11-30）

- 在企业已创建的工作台发现“切换场景”仍可打开测试辅助面板；现与空企业工作台统一受显式本机 `?test=1` 条件控制。普通工作台不展示场景名、固定测试邮箱或测试操作提示；六类资产资料模板也不再被误称为全部已开放发行。
- 本轮只改 `apps/issuer/src/App.tsx` 的入口条件与文案；`tsc --noEmit`、`git diff --check` PASS。未再跑 68 页联合浏览，因为没有改动订单或资金主路径。该入口的最终浏览器可见性仍需在页面级验收中单独核对。

## KYB 与套餐外部结果隔离（2026-11-30）

- 普通 KYB 页仍能一键填充演示企业资料，普通套餐页还能点击后直接写入 Standard 成功状态。现删除两个正常页的测试能力：企业仍可逐步填写并提交 KYB 申请，套餐页展示当前状态及订阅服务未开放原因；虚构资料填充、KYB 审核结果与 Free/Standard 切换由显式 `/issuer?test=1` 辅助面板提供。
- KYB 提交与审核结果文案改成用户可读，测试申请编号在普通页面不展示 `DEMO` 标记。浏览器联测脚本改从显式测试辅助面板填充企业空字段，不覆盖已由用户填写的迪拜企业资料；正常页面仍逐步提交申请。
- Issuer `tsc --noEmit`、Vite 构建、浏览脚本语法与 `git diff --check` PASS。真实 Chrome 在改动后的构建上再次完成住宅 39 页和债权 29 页，均 0 Console Error、0 横向溢出；债权 12 期、24 笔利息合计 48,000 U、2 笔本金合计 400,000 U 仍按同一来源回显。住宅 DTO SHA-256 `5c9a5faf91ec7af5b632e22d4271aace37142a8b8b93310ddceb5af736265789`，债权 DTO SHA-256 `cbf9f2a99b302404b0eb16d2316707572ff74aa06171678ebcefe247eeb2554a`；对应文件见 `evidence/joint-*-20261130/`。此轮为关键流程回归，其余纯文案不重复跑全链路。
- 查看 `01-initial-1440.png` 发现当前账户卡片头像与身份文字重叠；修正 DOM 结构与头像固定宽度后，**仅重截该受影响页面**并目视确认无重叠。截图来自卡片修复后的构建，其他 67 页浏览证据来自卡片修复前、同一业务逻辑的构建；最终代码版本的全量验收仍待 S11。

## Issuer 正常页面文案及表单入口收口（2026-11-30）

- 按现行 `App.tsx` 逐项清理一级页面与发行/收益详情中直接展示的 Mock、Sandbox、模拟执行、固定测试账号、技术式提示；内部存储状态未改，持有人“模拟已清偿”等仅映射为“已清偿”展示。顶栏统一“演示环境 · 非生产”继续提示当前服务边界。
- 从正常资产、权益、SPV、Offering、住宅收益表单移除“填充示例空字段/条款”和“模拟添加文件”按钮；保留用户自行填写、选择文件、保存草稿、确认与发布的业务动作。显式测试辅助面板继续准备虚构资料及外部结果。普通 Token 页原两个按钮只有提示、不创建业务记录，现移除无效操作并指向发行/订单来源。
- 住宅收益已有证明下拉框保留正常“引用已有证明”动作，只更改用户可读字段名；对应浏览脚本字段标签已同步。钱包绑定按钮明确只添加待验证钱包，不声称已经签名。`tsc --noEmit`、Vite 构建、浏览脚本语法、`git diff --check` PASS。本轮未重复运行双链路浏览器；表单提交和页面级视觉仍待针对性验收，不能据构建结果标记 S02/S07 完成。
- 发行准备、合约/Token、持有人、资金、分配详情和门户预览继续清理直出测试术语；内部 `Sandbox`/`模拟已清偿` 状态仅做展示映射，原记录与守卫不改。KYC `Unknown` 在用户筛选及详情显示为“待核实”。两个原先只有外观、没有执行动作的“导出脱敏列表”和“运行差异对账”按钮改为明确禁用并说明服务尚未开放，避免用户误认为结果已产生；正式服务能力仍为生产依赖。

## 当前构建的联合页面与手册证据（2026-11-30）

- 同步 `joint-dubai-browser.mjs`：普通表单删除示例按钮后，浏览器逐项填写住宅和债权必填资料，并经文件输入选择本地测试文件；测试辅助面板仍只提供外部审核、文件核验和支付等结果。对不同文件生成唯一名称，避免投资者法律文件阅读确认把两份文件误识别为同一份。
- 修正 KYB 测试准备顺序：先在显式测试辅助入口填充空白资料，再在正常表单输入 Dubai Property A LLC、Dubai Debt B LLC 的法定资料。之前先输入再填充会重置向导，导致发布 DTO 沿用北京演示企业名；本轮重新核对两个发布 DTO 的 `issuer.legalName`、V 品牌、详情及持仓截图，均已与各自企业对应。
- Chrome 同源联测：住宅 63 页（新增 V/M 当前构建首页、列表、账户、KYC、钱包、订单、持仓、消息、披露、客服等页面）；债权 29 页。两条日志均为 0 Console Error、0 横向溢出，业务页 0 `Mock`/`MOCK` 直出；独立 `/test-console` 保留测试术语。住宅两位投资者各收 1,000 U；债权 12 期利息合计 48,000 U、两位持有人各偿本金 200,000 U，收益与本金分列。证据见两个 `evidence/joint-*-20261130/` 目录。
- 测试辅助操作结束后短暂浮在业务页的 Toast 改为业务中性描述；本轮仅针对跨端主体错配和表单入口调整重跑关键双链路，没有扩展生产服务测试。投资者手册已将对应历史截图替换为本次联测截图。尚未逐一核查所有异常态、详情页和真实文件原件；不能把本地通过等同于生产集成验收。

## 联合会话项目来源隔离（2026-11-30）

- 在 M 首页实拍发现，显式联合会话原来仍混入两个历史静态演示项目。V/M `data.ts` 现只在该会话装载 Issuer 发布的联测项目；独立预览模式保留既有样例。浏览器新增 M 申请前首页空态和独立审批后仅有当前迪拜项目的断言与截图。
- 当前 Issuer/V/M 构建重新跑住宅 65 页、债权 29 页，同源日志均为 0 Console Error、0 横向溢出、正常业务页 0 `Mock` 字样。住宅发布 DTO SHA-256 `4841A322605DCEA6ECE3D47462F5DC0D97C0AFFDCC3CA4F9B962EFF16F48D096`，债权 DTO SHA-256 `F68158501EEE83CFE1447115EE1DE70504B4C5FC25810C9733E33EBBAC58DDF9`。两文件哈希只对应本次最新运行数据，运行生成 ID 与时间不稳定；详见 `run-log.json`。

## 同源 Claim 定向收口（2026-12-01）

- Issuer PR #22 本机代码提交 `930de8f`、远端代码提交 `cd17da5bf2d668b6ab22fd1da4e80158ac6f33c8`：住宅租金、债权利息/本金批次可选 Claim，固定快照与金额不变；独立控制台只对原批次注入备付结果、对投资者原请求注入结果。Issuer 记录原请求、同请求 Unknown 结算及支付/收益流水，不能把 Claim 批次改走直接支付。
- V/M PR #23 本机代码提交 `9e0206c`、远端代码提交 `49fd864a78e09d1dae408d098b5ce7a57b0eadd5`：投资者仅见本人原订单、发布版本与已备付的 Issuer Claim 事件；正常详情发起唯一原请求，后续状态读 Issuer 投影。开发演示控件不改写联动事件。Issuer `tsc --noEmit`、Vite 构建、11 项相关测试及控制台 3 项测试通过；V/M `tsc --noEmit`、Vite 构建及 43 项相关测试通过。上述计数只是定向集合，不代表全量测试。
- 住宅真实 Chrome：从空会话完成企业发布、M Listing、V/M 认购、固定持有人快照；选择 Claim 批次、确认、备付。V 可领取→Unknown→原请求成功，M 可领取→失败；Issuer 仅两笔关联付款和一笔非本金收益。[精简关联日志](evidence/joint-claim-residential-20261201/claim-summary.json)保存双订单、发布 ID、DTO SHA-256、事件与付款 ID；运行采样 44 个页面状态，关键 6 张截图，Console Error 0、横向溢出 0。
- 债权真实 Chrome：同样从空会话建立双订单及固定计划；首期 Actual/365 Fixed 利息 Claim 分别 `2,038.356165 U`、`2,038.356164 U`，到期本金 Claim 各 `200,000 U`。Issuer 有两笔利息付款、两笔本金付款，非本金收益只计两笔。[精简关联日志](evidence/joint-debt-claim-20261201/claim-summary.json)保存发布 DTO SHA-256、计划、批次与付款；运行采样 30 个页面状态，关键 10 张截图，Console Error 0、横向溢出 0。首期利息及本金路径通过，不代表 12 期 Claim 全量验收。
- 目视检查发现债权本金可领取详情的固定本金依据误显示“待核实”；V/M 随后修正详情数据映射与失败文案，并重新通过 `tsc --noEmit`、Vite 构建。该修正在上述截图后，截图不能证明新文案视觉。证据及文档本机提交 `87c1686`，远端 Issuer 证据提交 `a0f79bfb7502ca64d0d565c7bc8856de741da896`；V/M 页面与手册远端提交 `47474a585ab9a01644d0b043319c2cf66117400d`。
- 待办：独立控制台一键准备完整关联场景、其余外部异常注入、全站页面字段/按钮/空错态验收。生产资金备付、Claim 服务与合同规则仍待工程及产品专项确定，不能以本机联测替代。

## 独立控制台关联资料准备（2026-12-01；本机待提交）

- `/test-console` 新增住宅和债权两个一键资料场景，使用固定虚构企业、资产、证明材料名、4 类投资者邮箱及跨端业务参数。住宅原币为 AED，债权本金、合同利率与发行方预期回报在清单中分开说明。两家企业必须在隔离清空后的会话分别运行。
- 场景只写入 Issuer 企业/KYB 草稿与资产 Draft、待扫描文件引用和清单，不写 KYB 通过、Standard、Ready、公开字段、权益、Offering、发布、账户、订单、持仓、收益或 Claim。KYB 文件字段为空，须经正常页面选择。已有联测记录不覆盖；显式启用和 loopback 宿主是前置条件。无效力 PDF 样例由测试人员确认保存位置后下载。
- 定向测试 `node --test docs/V1.1/joint-test-console.test.mjs`：5/5 PASS；Issuer 状态结构及校验、固定 ID、语义一致性、覆盖守卫、禁止预造已完成记录均已覆盖。真实浏览器中已核住宅一键按钮、参数清单和投资者身份；Issuer 首页显示该企业及 1 个资产 Draft，企业 KYB 草稿预填；未通过 KYB 时资产管理仍被门禁阻断。返回控制台后发布、投资者账户、订单和 Claim 均为空；603 px 浏览器视口无横向溢出。
- 该检查点后增加债权入口浏览器定向核对，见下文。Issuer 旧显式测试辅助面板仍有部分局部动作，其余异常态及全站按钮验收仍待完成。

## 独立控制台原对象回传与 KYB 修复（2026-12-01；本机待提交）

- KYB 第五步原来可在“审核中”重复提交并换申请号。现在 `submitKybApplication` 同时验证必填字段、邮箱、证明材料和两项声明，并在审核中或已通过时保持原状态与资料；“待补件/未通过”可按原有流程提交更正后的新申请。准备场景的 KYB 文件不再预填，须在正常页面选择。相关定向测试 2/2 PASS。
- 独立 `/test-console` 对原 KYB 申请、企业套餐、原钱包、唯一编号的待扫描文件、原发行任务提供外部结果。文件成功/失败只改对应文件状态，资产保持 Draft，用户仍须正常资料检查与授权公开字段。发行“执行中”和成功/失败/Unknown 委托既有发行状态机，要求原任务、固定准备指纹及唯一发布快照；Unknown 查询继续沿原任务。控制台本身不创建 Offering、订单或 Claim。
- 样例文件由本机宿主即时生成 `.pdf`，页内标记 `FICTITIOUS TEST SAMPLE - NO LEGAL EFFECT`；有效文件端点 HTTP 200，伪造名称 404。PDF 1 页 A4 已用 Poppler 渲染并目视核对，样张 `evidence/sample-validation.pdf/png`。当前文件只用于本机选择器与流程演示，不能当作权属、签署或真实上传证据。
- `node --test` 对 KYB、Issuer 联测同步和控制台三组为 18/18 PASS，含原发行任务“执行中→Unknown→同任务核验发布且不能二次发布”；Issuer `tsc --noEmit`、Vite `build --base /issuer/` PASS。真实浏览器定向核对债权一键准备、Free/KYB 草稿、文件扫描按钮一次注入后禁用，以及 KYB 表单布局；新发行任务结果的完整浏览器时序尚未复核。此前住宅/债权主链路未重复运行。外部异常细项和全站字段/按钮/空错态仍待验。
- 联测同步监听每次处理事件都重新核对启用标记，停用后不再应用排队的外部结果。远端 `git ls-remote origin` 返回 `Recv failure: Connection was reset`；连接器检索显示 GitHub 插件未安装。本轮只能先保留本地提交，未推送，三条 PR 当前实时状态 NOT VERIFIED（此前记录均 Draft/Open/Unmerged），没有执行合并或发布。

## 债权本金详情字段定向核对（2026-12-01）

- 复核 V/M 当前 `PostInvestmentPage.tsx`：Issuer Claim 本金事件同时有固定本金微单位与本次金额时，正常详情显示“发行企业已固定本次本金依据”、快照本金、已偿还、剩余本金和依据状态；可领取动作仍由 `claimBlockReason` 及原请求处理。此项是当前代码与字段映射核对，**修正后的浏览器视觉截图仍缺**，不把旧截图计作本次验收。V/M 工作树未修改。

## 原付款 Unknown 查询补口（2026-12-01）

- 独立控制台原先只能在 `broadcast` 时注入付款成功、失败或 Unknown；Unknown 后无法对同一请求核实，认购异常路径卡住。现在仅持有原订单 `requestId` 与付款引用时可将 Unknown 结算为成功或失败，且保持原请求、付款引用和订单 ID；终态不可改写，也不能再次注入 Unknown。Issuer 既有 `recordMockPayment` 本身支持同一支付意图 Unknown 后核实，未修改生产规则或 V/M 页面。
- 定向控制台测试 9/9 PASS（含原请求保留、终态保护、缺付款引用拒绝），`git diff --check` PASS。尚未以真实浏览器走该异常时序；`余额不足` 的独立原因标签仍未在控制台提供，不能把通用付款失败冒充专项余额不足验收。

## 余额不足独立注入与用户可见状态（2026-12-01）

- 控制台在原付款请求上新增“余额不足”结果，订单状态为失败并保留独立 `paymentFailureReason`；V/M 认购进度及本人订单列表/详情显示“付款失败：余额不足”。只保存本机模拟结果，不查询真实钱包余额，也不产生退款。原请求和付款引用保留，终态不可改写。
- 独立控制台定向测试 9/9 PASS（同一测试覆盖该原因与终态保护）；V/M TypeScript 与 Vite 构建 PASS，两个工作树 `git diff --check` PASS。页面视觉和真实浏览器异常时序未验；上条记录为补口前检查点，不能据此否定本条新增能力。

## 余额不足订单详情定向视觉复核（2026-12-01）

- 在当前本机预览中，用隔离的虚构投资者账户及失败订单打开 V 端[订单详情](evidence/visual-insufficient-20261201/01-order-detail.png)与显式本机演示模式的[认购进度页](evidence/visual-insufficient-20261201/02-subscription-progress.png)；两页均显示“付款失败：余额不足”。[结果记录](evidence/visual-insufficient-20261201/result.json)为 2 页、Console Error 0、横向溢出 0；旧的失败采样已移除。
- 此证据是合成 UI fixture，不是从 Issuer 原付款请求经控制台注入得到的跨端事件；完整付款异常时序仍为 NOT VERIFIED。未因这两页截图重复运行住宅/债权主链路。
- GitHub 网页只读核对：[#22](https://github.com/mirrorshang/rwa-saas-platform/pull/22)、[#23](https://github.com/mirrorshang/rwa-saas-platform/pull/23)、[#24](https://github.com/mirrorshang/rwa-saas-platform/pull/24) 均显示 Draft/Open/Unmerged；可见远端最后提交分别为 `3ce6659`、`47474a5`、`d8c28ce`。Issuer 本地视觉证据提交 `324ef7b`，V/M 本地余额不足提交 `6100663`；两者均未确认推送。Git HTTPS 查询仍无响应，本机没有 `gh`，浏览器 GitHub 会话未登录。上述网页状态不等于远端代码已同步。

## 原付款余额不足跨端定向联测（2026-12-01）

- 在既有 `joint-dubai-browser.mjs` 中增加 `RWA_PAYMENT_EXCEPTION=insufficient` 定向分支，使用新证据目录，不覆盖原住宅/债权主路径证据。隔离 Chrome 从空会话经正常 Issuer 页面建立住宅资产、权益、Offering、发行任务与 Publication，独立控制台完成外部结果和 M Listing，再由 V 正常页面创建订单、记录原付款请求；控制台只向该原订单注入“余额不足”。此分支在付款异常处停止，没有重复收益与 Claim 后续流程。
- [运行日志](evidence/joint-payment-insufficient-20261201/run-log.json)记录原订单 ID、请求 ID、付款引用与失败结果；后两者在注入前后保持一致，`payment=failed`、`paymentFailureReason=余额不足`。V [认购进度](evidence/joint-payment-insufficient-20261201/v-insufficient-progress.png)和[订单详情](evidence/joint-payment-insufficient-20261201/v-insufficient-order-detail.png)均实拍显示原因；Issuer 持有人数为 0。采样 28 个页面状态，Console Error 0、横向溢出 0；仅保留异常相关两张截图。发布 DTO SHA-256 `02F17ADF98ABDFD5BD5ED9E6398A4A1F2A02396DEEAB58EC7D289FF6BD785D10`。
- 这是本机同源模拟事件的真实页面操作，不是生产支付或真实余额查询；先前两张合成 fixture 截图仅作为 UI 对照。一般失败、Unknown 后余额不足、重复注入以及 M 端相同异常未在本轮浏览器逐项验证；现有定向测试覆盖终态守卫，不能替代上述页面验收。

## KYB 待补件后更正与再次提交（2026-12-01）

- 隔离 Chrome 经 Issuer 正常五步表单提交原 KYB 申请，审核中页面只显示禁用的“等待结果”；独立控制台向原申请回传“待补件”。[待补件页面](evidence/joint-kyb-needs-more-20261201/kyb-needs-more.png)保持原申请号并提示补充资料。用户在正常表单更正联系人邮箱、选择一份虚构 PDF 补充材料，再次提交生成不同的新申请号；[再次审核页面](evidence/joint-kyb-needs-more-20261201/kyb-resubmitted.png)显示新邮箱、3 份证明材料和禁用的等待按钮。
- [运行日志](evidence/joint-kyb-needs-more-20261201/run-log.json)记录两申请号、证明材料 2→3 与状态“待补件→审核中”；3 个页面状态采样为 Console Error 0、横向溢出 0、普通页无测试术语命中。首次尝试使用错误的 `/issuer/company` 直达路由得到 404，脚本改为正式 `/company` 后重跑通过；失败截图未计入证据。
- 仅证明本机 KYB 补件的页面与原对象状态流；真实审核、文件内容校验、“未通过”更正和已通过后的版本变更仍待验或产品决定。

## Draft PR 远端同步检查点（2026-12-02）

- GitHub 官方 API 实时核对：PR #22、#23、#24 均为 Draft/Open/Unmerged，Base 分别是 `release/v1-engineering-handover-20261116`、`feat/vm-investor-platform-productization`、`docs/vm-issuer-cross-platform-addendum-20261128`；未合并、未发布、未改历史 PR。此前本日志中的“未推送”是当时检查点，不能当作当前状态。
- V/M 本地通过普通合并接入先前连接器远端历史，合并提交 `3afc259be05363ae1671874a0ea14185646fb9e3` 的文件树与已测本地 `6100663` 完全一致；使用非分块普通 HTTPS 快进推送，PR #23 远端 HEAD 已核为 `3afc259be05363ae1671874a0ea14185646fb9e3`。
- Issuer 先前远端 `3ce6659` 的完整树与本地旧检查点 `dcdb8ba` 完全一致；本地合并冲突因此统一选取已经含有该树及后续整改的本地版本，合并后文件树与已测本地 `8e1e5f4` 完全一致。普通 HTTPS 推送遇到连接重置/408；随后使用本机已有凭据调用 GitHub 官方 Git 对象 API，30 个差异 blob 均与本地 SHA-1 匹配，生成树 `f86c24e9d35ed25ece2149a22e61a64366756bb8` 与本地树相同，以 `force=false` 快进更新 PR #22。API 再读到远端提交 `64979b9f11255c04ff3ce12f31c00ab1975fafa6`、Draft/Open/Unmerged。凭据只在同步进程内使用，未写入仓库；临时脚本已清除。
- 本节之后的纯文档更新须再以 PR #22 的最新文件树核对；最终 SHA 以 GitHub PR 页面为准，避免文档对自己的提交 SHA 产生循环引用。全站逐控件验收仍待完成，不因 GitHub 同步而升级为通过。

## 终止与成果保全交接（2026-12-02，北京时间）

产品负责人已要求立即终止原 `V1.1 FINAL PRODUCT DELIVERY` Goal 的自主开发、修复、测试和扩展。本节只保存已有成果及真实缺口，不表示 S00～S11 全部通过；后续仅等待独立审计和新的单项指令。原任务的生产后端、P 前端、V1.5/V2.0 功能开发本来就不在范围内。

### 工作树与 GitHub 核对

| 工作树 / PR | 本地分支与提交 | 远端 PR HEAD / 状态 | 文件树与未提交文件 |
| --- | --- | --- | --- |
| Issuer / [#22](https://github.com/mirrorshang/rwa-saas-platform/pull/22) | `feat/v1.1-issuer-investment-disclosure-and-spv`；停工前本地 `38c9f4d65b34a56927a11a3f494a6edf2025eef0` | 交接记录写入前 `70f0e01473c5ac2799f1d04989b8b618607223d6`；Draft/Open/Unmerged；Base `release/v1-engineering-handover-20261116` | 双方树均为 `efe377003b2760a5033c8d064d7a5ed2c0e1864a`；记录写入前 `git status --porcelain` 为空。此次只追加本交接日志，提交后的新 HEAD 以 PR 页面为准。 |
| V/M / [#23](https://github.com/mirrorshang/rwa-saas-platform/pull/23) | `feat/v1.1-vm-investment-disclosure-and-spv`；`3afc259be05363ae1671874a0ea14185646fb9e3` | 同本地；Draft/Open/Unmerged；Base `feat/vm-investor-platform-productization` | 双方树均为 `135922cdbabf4d7f2367baacc2b0263d0dcd62b4`；未提交文件 0。 |
| Docs-only / [#24](https://github.com/mirrorshang/rwa-saas-platform/pull/24) | `codex/v11-final-product-docs-20261130`；`d8c28ce4746dfc0f05152730050a10569c5b6fb7` | 同本地；Draft/Open/Unmerged；Base `docs/vm-issuer-cross-platform-addendum-20261128` | 双方树均为 `a647a2ee42a0fdd782e36c9f98d844a91c824ded`；未提交文件 0。 |

上述远端状态和树由 GitHub 官方 API 只读查询；本地由 `git status --porcelain`、`git rev-parse HEAD` 与 `HEAD^{tree}` 核对。旧历史段落的 HEAD 和「待提交」只代表当时检查点。没有修改 V1.0 冻结基线、`main` 或历史 PR，没有合并或发布。

### S00～S11 停工状态

| 阶段 | 已完成内容 | 已验证内容及证据 | 部分完成与未完成 | 待产品决策 |
| --- | --- | --- | --- | --- |
| S00 基线与范围 | 冻结 PRD/DEC、版本边界、三端实际页面和路由基线已梳理；[页面矩阵](S00-S07-PAGE-ACCEPTANCE-MATRIX.md)列出 Issuer 22 个导航/Tab 页、4 类详情及 V/M 页面组。 | 三独立工作树、分支和三 PR 状态本次重新核对；页面矩阵逐页标明已有证据。 | 每个字段、按钮、权限、空错态尚未签收；页面清单不是全站通过证明。 | 冻结需求如需变更，须另行审批；本轮未新增范围。 |
| S01 FINAL-FIX | 候选 OpenAPI 保留原 75 路径、现 77 候选路径；五份 DTO 结构检查及 Dubai 数据语义整改已有记录。 | `validate-openapi.mjs` 的 784 个引用及 `validate-published-dto.mjs` 结构校验记录见上文 S01 检查点；住宅/债权发布 DTO 和业务日志见[最终报告](FINAL-PRODUCT-DELIVERY-REPORT.md)。 | S01-01 契约和 S01-02 数据样本已有定向证据；S01-03 全部规则异常反例尚未逐项复核。 | Claim 失败/Unknown、法定本金和法律适格性等未决规则不得自行补定。 |
| S02 正式页面 UX | Issuer 正常页主要示例填充、伪成功按钮和测试入口已处理；V/M 旧演示入口限本机。 | 住宅/债权主路径正常业务页 `Mock`/`MOCK` 命中 0；[住宅](evidence/joint-dubai-20261130/run-log.json)、[债权](evidence/joint-debt-20261130/run-log.json)日志。 | 其他业务页及各种状态未逐页最终核对；构建通过不等于页面验收。 | 对未接入生产服务的入口是否开放，须按后续产品/工程决策处理。 |
| S03 测试控制台与共享数据 | 独立 `/test-console` 已提供住宅/债权关联草稿、虚构 PDF、主要 Issuer 原对象外部结果、付款 Unknown 核实及余额不足；本机共享状态支持发布、Listing、订单、投后投影。 | 控制台与状态定向测试、Issuer TypeScript/Vite 构建见上文；住宅余额不足[真实跨端日志](evidence/joint-payment-insufficient-20261201/run-log.json)和 KYB 补件[日志](evidence/joint-kyb-needs-more-20261201/run-log.json)。 | 旧 Issuer 辅助面板仍有局部测试动作；新发行控制完整浏览器时序、其他异常注入及一键资料后全流程未全验。 | 真实文件、审核、钱包、支付、链上及 Claim 结果的权威来源属工程/产品后续决定。 |
| S04 Issuer 浏览器 | 住宅和债权主路径、KYB 待补件与新申请页面已跑通。 | Issuer 主路径 43 张页面状态截图、11 个去重 URL；KYB 补件另有两张截图与 3 个状态采样，详见上述日志。 | 全站其他操作、详情、异常、权限与空错态未覆盖。 | 已通过 KYB 的资料更正版本入口和真实审核规则仍待决定。 |
| S05 V/M 浏览器 | V/M 主要账户、认购、订单、持仓、收益、披露等当前页面已有主路径证据。 | V 27 张/26 个去重 URL，M 21 张/13 个去重 URL；住宅余额不足 V 进度与订单详情实拍；Claim 证据见 S06。 | 详情、文件逐份阅读、M 同类付款异常、其他失败/Unknown 与权限状态未全验。 | 未授权文件、历史版本及生产签署/支付规则由产品与工程明确。 |
| S06 同源闭环 | 住宅、债权发行→M Listing→V/M 双订单→持有人→Issuer 直接支付→投资者回显关键路径完成；住宅 Claim 和债权首期利息/本金 Claim 本机完成。 | [住宅主链路](evidence/joint-dubai-20261130/run-log.json)、[债权主链路](evidence/joint-debt-20261130/run-log.json)、[住宅 Claim](evidence/joint-claim-residential-20261201/claim-summary.json)、[债权 Claim](evidence/joint-debt-claim-20261201/claim-summary.json)；余额不足见 S03。 | 其余付款和 Claim 异常、12 期逐笔 Claim、真实服务均未全验；本机模拟不构成真实交易。 | 生产备付、Claim 失败/Unknown/重试和合同效力须专项确定；住宅 AED→U 生产换算依据未批准。 |
| S07 视觉、字段与控件 | 关键 Issuer 页在 1280/1440/1920 采样；代表页面已目视检查。 | 主链路 94 张页面状态截图未见横向溢出；Claim 分别另采样 44、30 个页面状态，Console Error 和横向溢出均为 0。 | 全站字段、必填、按钮、禁用、弹窗、跳转、持久化、空错态未逐项签收；债权本金详情修正文案后的视觉截图仍缺。 | 无新增视觉规则决策；真实金融/文件信息显示口径依赖已冻结规格与后续审批。 |
| S08 使用手册 | 沿用 [Issuer V1.0 原手册](../Issuer%20SaaS%20V1.0%20全流程操作手册.md)；已有 [Issuer V1.1 增量交接](ISSUER-V1.1-ENGINEERING-HANDOFF.md)、[控制台指南](V1.1-TEST-CONSOLE-GUIDE.md)、V/M 完整使用手册和开发 PRD。 | 文档入口、工程取码和实际页面证据对应关系见[最终报告](FINAL-PRODUCT-DELIVERY-REPORT.md) D 节；已随代码候选提交。 | 文档为当前候选版本；未验页面和 Claim 异常不能据手册视为已验收。 | 未决 Claim 与生产服务规则确定后需由后续单项任务修订相应章节。 |
| S09 Platform Admin P | P01～P18 已有逐页 UI-Ready PRD、完整性审计与[索引](../PLATFORM-ADMIN/README.md)，本轮无需重写。 | 2026-11-20 产品设计完整性审计和页面索引已核；P 前端未开发，符合本轮范围。 | 真实审批、权限及指标未工程验收；UI-Ready 只指文档级。 | 角色、法域、Provider、计费、指标/API 与真实审批口径保留决策门。 |
| S10 V1.5/V2.0 | Docs-only PR #24 已整理原 V1.5 42/42 历史 ID、现行剩余 PRD；V2/V3/TBD 已批准池未改。 | 原 ID 对照和 `git diff --check` 既有记录；本次核对 #24 Draft/Open/Unmerged 与本地树一致。 | 候选文档待产品负责人独立审阅；没有实现后续版本功能。 | 42 项中 9 项标为待产品确认，详见 #24 对照表。 |
| S11 工程交付 | Issuer #22、V/M #23、Docs-only #24 已为独立 Draft PR；最终报告、手册、泳道图、文件索引和本执行日志已归档。 | 本次核对三 PR 的 HEAD/分支/Draft/Open/Unmerged 和三份远端/本地文件树一致；此前相关定向测试与构建见上述各节。 | 最终全站联合回归和独立产品验收未完成；不合并、不发布、不宣称冻结。 | 由产品负责人独立审计并下达后续单项指令。 |

### 未提交变更、已知问题与停止中的工作

- **停工核对时未提交变更：**三个工作树均为 0 个文件；完成程度为已提交候选，风险是全站验收仍不完整。本节是停工后的唯一新增交接文档变更，作为独立检查点同步 #22；不修改 V/M 或 Docs-only 代码与文档。
- **仍未完成：**S00/S07 全站逐字段/控件/空错态签收；S01 全部异常反例；S03 新发行控制和其他异常完整浏览器时序；S04/S05 其他详情和权限态；S06 其他付款、12 期 Claim 与真实服务；S11 最终独立验收。以上工作自本指令起停止，不继续自主开发或测试。
- **已知具体缺口：**债权本金可领取详情修正文案缺更新后视觉证据；旧 Issuer 显式辅助面板仍含局部测试动作；M 端余额不足同类异常、其他付款 Unknown/失败和 Claim 异常未逐项页面验证；真实文件内容、下载和签署未验。
- **生产与产品边界：**权威身份/KYB/KYC、权限、文件、钱包、USDT 支付/退款、法定持有人登记、链上部署/交付、分配与 Claim、数据库迁移和 P 真实审批均未接入；Claim 备付、失败/Unknown/重试、法定本金和 AED→U 生产依据须另行决策。本机 localStorage、事件和虚构 PDF 不具法律或交易效力。
- **正在进行但未完成的工作：**原 S00～S11 总目标已按产品负责人指令停止；无待保全的未提交业务代码或并行任务。后续审计或修复必须由新的单项指令启动。

## 2026-12-02：获批 S02 + S03 新 Goal 交接补充

本节独立于此前 S00～S11 停工交接，不改写历史章节。获批 S01-A-01 已本地提交 afc4f382；原 S02 草稿全部保全后迁入 codex/s02-s03-issuer 与 codex/s02-s03-vm。原 v11-issuer/v11-vm 未提交草稿仍保留，未推送或修改 PR。

S02 已独立提交：Issuer b12b04180a1d2db13db21947fce65b4445e851ab；V/M e70e8bf57601dae9ffdb77d95820f8dbccb26927。S03 统一中心与最终定向证据见 S03-UNIFIED-TEST-CONSOLE-ACCEPTANCE.md、S03-UNIFIED-TEST-CONSOLE-GUIDE.md、S03-OLD-TEST-ENTRY-MIGRATION.md；联合阶段最终提交定位见 S02-S03-JOINT-HANDOFF.md。

最终工程结果：Issuer75/75、V/M92/92；TypeScript与Build0；控制台9/9、入口门控7/7、宿主隔离1/1；原草稿/业务模块/祖先30项保护检查通过。Chrome证据包括双发行2流程19页、统一中心37项、Listing/订单跨端28项、最终页面7页。失败运行保留，不能当作PASS引用。

历史两条SPV隔离保留，合法新发布BLOCKED。真实文件、资金、身份、法律、登记、链上服务NOT VERIFIED。S04全站验收、全部组合异常、生产安全与Provider接入不在本轮。停止在S03联合验收，等待产品负责人审核。
