# Issuer SaaS V1.1 工程师增量交接说明

## 2026-12-12 当前定向候选交接（已授权同步）

以[Draft PR #53](https://github.com/mirrorshang/rwa-saas-platform/pull/53)、[最终报告](FRONTEND-REMEDIATION/ISSUER-FINAL-CLOSURE-REPORT.md)及[同步附录](FRONTEND-REMEDIATION/ISSUER-FINAL-CLOSURE-PRODUCT-ADDENDUM.md)为最新候选入口；浏览器接入BLOCKED，尚未最终验收。以下历史交接原文保留。

`offeringLifecycle.ts`统一七状态/受控操作，`issuerOfferingLaunch.ts`提供四态，`OfferingLifecycleActions.tsx`承接原因确认、原任务重试/查询及结算阻断。`directEquity.ts`仅取消当前recipient/collectionBasis必填guard，保留来源/授权/股本保护；`issuerModule01.ts`固定钱包状态且兼容容量释放持久化。

`fundsSummary.ts`只读去重和UTC+8发生时点统计，`holderExport.ts`接当前权限筛选，`IssuerPortalDetail.tsx`接本企业发布快照/公开白名单，`finalClosureScenarios.ts`幂等追加；钱包异常授权在`sandboxWallet.ts`保留原请求，无真实签名。均由App.tsx接入，V/M及Website未改。

未来服务端必须权威复核租户、权限、版本、当前条件、容量、状态和唯一任务，并原子保存审计。Unknown查询原Intent，不重复金融操作；同交易Mint/Transfer最终性、退款资格及去重不能信任浏览器。真实API、数据库、签名和链上服务不在本轮。

> **后续资金规则更新（2026-12-11）：**本文件第 9 行原“老股款项的收款操作与出售方经济归属须分别建模”已被 [DEC-V1.1-FUNDS-20261211](../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md) 取代。新股/老股认购款均先进入 Offering 合约托管；有效登记后 Mint 与 USDT 自动转入 Offering 固定企业收款钱包在同一笔交易完成。平台只记录老股股份来源及转让授权，不配置出售方收款钱包、不管理企业对出售方的线下付款。

## 2026-12-10 普通股模块增量

批准范围仍以 `docs/PRODUCT/DEC-V1.1-DIRECT-EQUITY-SCOPE-20261207.md` 和 `docs/PRODUCT/V1.1-DIRECT-EQUITY-UI-READY-PRD.md` 为准。代码在独立分支 `feat/v1.1-direct-equity-completion`，尚未提交、推送或合并；验收状态在 [交付核对记录](EQUITY/EQUITY-01-FINAL-DELIVERY-REPORT.md)。

Issuer 的股本事实由 `directEquity.ts` 从企业证明版本和有效登记重建。`equityCapital` 返回已发行总股本 T、平台登记 R、外部股份 E；新股登记令 T/R 同增，老股登记令 R 增、E 减且 T 不变。`issuerModule02.ts` 在普通股 Offering 到期时保留已登记及待核实订单容量，只释放未售部分；`issuerModule01.ts` 加载时校验释放记录并保留原始损坏数据。`equityDividend.ts` 固定登记日全体股份分母、平台明细和外部汇总，`equityAnnouncement.ts` 固定公告版本与受众。`jointTestState.ts` 与 V/M 投影只用于显式本地联测，不构成生产 API。

后端落地需以原请求键保证付款、登记、Token 与 Claim 幂等，分别保存真实审计时间和业务有效时间；历史股本和股息快照不可覆盖。外部股东只保存汇总，不把企业私有名册公开到 V/M。老股认购款按统一规则在有效登记后 Mint+Release 同一交易转入 Offering 固定企业收款钱包；出售方仅作为股份来源与转让授权记录，不管理其线下经济对价。正式数据库、法定登记、文件签署、实款及链上服务仍未实现或验收。

版本：2026-12-01，产品/UI 前端候选。本文件只说明 V1.1 相对 V1.0 的变化和接手位置；原有登录、企业、资产、发行、认购、资金、Token、收益等操作步骤继续参阅[Issuer SaaS V1.0 全流程操作手册](../Issuer%20SaaS%20V1.0%20全流程操作手册.md)，不在此重写。候选前端和本地联测均不等于正式业务服务。

## 1. 从哪里拉取与阅读

| 对象 | 工程师入口 |
| --- | --- |
| 仓库 | `https://github.com/mirrorshang/rwa-saas-platform` |
| Issuer V1.1 | 分支 `feat/v1.1-issuer-investment-disclosure-and-spv`；[Draft PR #22](https://github.com/mirrorshang/rwa-saas-platform/pull/22)，Base `release/v1-engineering-handover-20261116`。以 PR 最新 HEAD 和本文件下述证据核对。 |
| V/M 配套前端 | 分支 `feat/v1.1-vm-investment-disclosure-and-spv`；[Draft PR #23](https://github.com/mirrorshang/rwa-saas-platform/pull/23)，Base `feat/vm-investor-platform-productization`。两 PR 独立，不相互合并。 |
| 产品设计补充 | 分支 `codex/v11-final-product-docs-20261130`；[Draft PR #24](https://github.com/mirrorshang/rwa-saas-platform/pull/24)，含 P 端已获确认的 UI-Ready 状态复核与 V1.5 剩余需求原 ID 对照。 |
| 产品依据 | [V1.1 PRD DELTA](V1.1-PRD-DELTA.md)、[变更清单](V1.1-CHANGELOG.md)、[页面矩阵](V1.1-UI-CHANGE-MATRIX.md)、[字段公开映射](V1.1-PUBLIC-FIELD-MAPPING.md)、[数据结构差异](V1.1-DATA-SCHEMA-DIFF.md)、[API 差异](V1.1-API-DIFF.md)、[候选 OpenAPI](V1.1-OPENAPI.yaml)。PR #21 的 R01～R06 决议及跨端补充 PRD 是本轮批准基线。 |

在现有仓库执行 `git fetch origin` 后，分别检出上述远端分支并查看对应 Draft PR。以 PR 实际 HEAD 的文件树为准核对变更清单；本地检查点 SHA 只用于追溯，不代替远端取码。V1.0 原冻结 SHA、`main` 和历史 PR 不改写。

**当前取码状态（2026-12-02）：** Issuer 本轮功能、KYB、独立控制台、PDF 样例、余额不足跨端及补件证据已同步至 [PR #22](https://github.com/mirrorshang/rwa-saas-platform/pull/22)；V/M 余额不足显示与既有投资者手册/PRD 已同步至 [PR #23](https://github.com/mirrorshang/rwa-saas-platform/pull/23)。两条 PR 的最终 HEAD 以 GitHub 页面为准；已核对远端完整文件树分别与本地已测 Issuer/V/M 树一致。#24 文档工作树未改动，三条 PR 均保持 Draft/Open/Unmerged。本地与远端提交 SHA 可因历史同步方式不同而不相同，不影响按 PR 分支取码。

## 2. V1.1 改了什么

| 主题 | Issuer 产品/UI 增量 | 关键实现位置 |
| --- | --- | --- |
| 六类底层资产 R01 | 住宅、写字楼、商铺、工业园/仓储物流、非上市普通股权、单笔企业借款债权分别录事实与证明；V11-009 后已填写模板字段默认公开，证明文件独立授权；住宅/单笔债权仍是当前可闭环类型，其余为资料草稿。住宅四类金额（约定价、估值、月租、净租）成对保存显式原币，净租 0 与未提供不同，历史 CNY 字段不改含义。 | `apps/issuer/src/App.tsx`、`v11AssetTemplates.ts`、`data.ts` |
| 三类权益 R02 | 股权、债权、收益参与权各有独立字段与 Ready 校验；新版普通股不复用收益参与比例。权益总量与 Token 数量要求整数精确映射，修改关键文件或容量需重核。 | `v11Instrument.ts`、`App.tsx` |
| 已有 SPV R03 | 显式“不涉及”或“已有”；已有 SPV 可承担多个获准角色，但法律主体、资产关系和注册/授权/权益证明必须一致。历史空值保留待核实，不自动解释为无 SPV。 | `v11Instrument.ts`、`v11PublishedDisclosure.ts` |
| 回报与发行 R04 | 债权投资者合同固定利率与发行方预期回报分别披露；预期值可缺失、有依据的零或负值，不能用于实际付息。价格变更需重核测算。Offering 确认后固定资产、权益、价格、回报、风险、文件版本快照。 | `issuerModule01.ts`、`issuerModule02.ts`、`v11Disclosure.ts` |
| 文件 R05 | 内部、公开、授权投资者权限分开；公开 DTO 只含获准字段与可引用文件，阅读/下载不等于签署。 | `v11PublishedDisclosure.ts`、`App.tsx` |
| 跨端 R06 | Issuer 发布产生不可变 `1.1.0` 披露；V 读取同一版本，M 需独立申请/审批/上架才展示。固定披露与动态认购、容量和投后记录分离。 | `v11PublishedDisclosure.ts`、`jointTestState.ts`、`jointOrderSync.ts` |
| 存续与分配 | 住宅按显式原币净租、手工输入本次 U 换算依据、固定 Record Date 持有人快照形成收益；不内置 AED 汇率。债权按 Actual/365 Fixed 生成月息，独立到期本金批次、支付、清偿名册及 Token 处置。本金不计收益。 | `issuerModule03.ts`、`issuerModule04.ts`、`issuerModule05.ts`、`jointTestState.ts` |

V1.0 两条原闭环、旧版本字段语义和已发布快照保持兼容；新字段缺失时显示待核实，不从地理位置、合同租金、认购价或估值推断币种、净租、本金和收益。

## 3. 工程接手时怎样使用前端与证据

1. 在 Issuer 分支的 `apps/issuer` 安装锁定依赖后运行 `npm run dev`、`npm test` 和 `npm run build`（如本机无 npm，可直接运行 Node 下的测试/Vite 程序）。从现有 V1.0 手册熟悉企业/KYB、资产→权益→Offering→发行准备→任务核验→发布的顺序。
2. V1.1 在资产页核对模板与授权字段；权益页核对法律主体、SPV 角色、证明及精确份额映射；Offering 页核对价格、最低额、期限、预期回报与文件；确认与发布后导出冻结披露 JSON。不要把草稿数据直接交给 V/M 展示。
3. 从[本地操作增量](V1.1-OPERATION-GUIDE.md)、[工程升级实施清单](V1.0-TO-V1.1-ENGINEERING-UPGRADE-CHECKLIST.md)及[候选升级方案](V1.0-TO-V1.1-MIGRATION.md)核对旧 v4 本地记录、缺失新字段、版本和文件引用。候选迁移方案不是已执行的生产数据库迁移。
4. 同源隔离联测需先在两个独立工作树分别构建 Issuer（`vite build --base /issuer/`）和 V/M（`vite build --base /investor/`）。再于 Issuer 工作树运行 `node docs/V1.1/joint-test-host.mjs "<V/M 工作树的 dist 绝对路径>"`，打开 `http://127.0.0.1:8765/test-console`；缺少该参数时宿主不会启动。浏览器业务操作仍通过 Issuer、V、M 页面点选；控制台准备虚构关联资料，并只向原 KYB、文件、钱包、发行、Listing、订单与 Claim 对象回传本机外部结果。具体顺序、Claim 结果守卫与未完成控制项见[独立测试控制台指南](V1.1-TEST-CONSOLE-GUIDE.md)。住宅和债权证据分别见 `evidence/joint-dubai-20261130/`、`evidence/joint-debt-20261130/` 的 `run-log.json` 与截图。

## 4. 已验证与尚不能交付为生产事实

- Issuer 既有 67 项单测、TypeScript 检查和 Vite 构建通过；本轮表单与文案调整后重新通过 TypeScript 检查和 Vite 构建。候选 OpenAPI 保留 V1.0 原 75 路径，候选 77 路径、784 个引用及 5 份实际公开 DTO 样本已做结构校验。本轮真实 Chrome 住宅 65 页、债权 29 页均无 Console Error、横向溢出或业务页 Mock 字样；V/M 联合会话排除历史静态样例，M 审批前首页空态及审批后唯一联测项目已核对。V/M 当前构建的账户、订单、持仓、消息与客服截图已补入投资者手册。
- 浏览器住宅案例：AED 10,000 合同月租、AED 8,500 已核月净租，以**测试人员本次输入** `1 U=4.25 AED` 得 2,000 U，双持有人各 1,000 U。债权案例：400,000 U 投资者名义本金、12% 合同利率、12 期利息 48,000 U、两笔各 200,000 U 的独立本金付款，最终名册权益及 Token 均为 0。V/M 分开显示利息与本金。
- 本地测试宿主、localStorage、文件名样例、支付结果和 Sandbox 状态均不是生产权威服务。真实后端仓库/分支/DDL/接口、KYC/KYB、钱包、签署、资金、链上、文件原件和生产迁移仍未核实。[同源 Claim 本机联测候选流程](JOINT-CLAIM-LOCAL-FLOW-CANDIDATE.md)已实现原批次、备付、原请求与 Issuer 结果回流；住宅及债权首期利息/本金通过跨端 Chrome，针对性代码测试与两端构建通过。全量异常场景和全部正式页面文案仍待收口，不能仅凭主路径截图或单测宣布 V1.1 完成或发布。
- P01～P18 总管理后台已有文档级 UI-Ready 规格，见[现有索引](../PLATFORM-ADMIN/README.md)；本轮不开发 P 前端，也不重写已获确认的 P 端 PRD。生产角色、法域、Provider、计费及指标口径等独立决策门仍保留。

交接后工程师应以当前两个 Draft PR、批准 PRD 和实际服务现状逐项核对；未获产品/法务/安全批准的规则不得从本地模拟结果推定。两 PR 在产品负责人独立验收前保持 Draft/Open/Unmerged。

## 2026-12-02：获批 S02 + S03 新 Goal 交接补充

本节独立于此前 S00～S11 停工交接，不改写历史章节。获批 S01-A-01 已本地提交 afc4f382；原 S02 草稿全部保全后迁入 codex/s02-s03-issuer 与 codex/s02-s03-vm。原 v11-issuer/v11-vm 未提交草稿仍保留，未推送或修改 PR。

S02 已独立提交：Issuer b12b04180a1d2db13db21947fce65b4445e851ab；V/M e70e8bf57601dae9ffdb77d95820f8dbccb26927。S03 统一中心与最终定向证据见 S03-UNIFIED-TEST-CONSOLE-ACCEPTANCE.md、S03-UNIFIED-TEST-CONSOLE-GUIDE.md、S03-OLD-TEST-ENTRY-MIGRATION.md；联合阶段最终提交定位见 S02-S03-JOINT-HANDOFF.md。

最终工程结果：Issuer75/75、V/M92/92；TypeScript与Build0；控制台9/9、入口门控7/7、宿主隔离1/1；原草稿/业务模块/祖先30项保护检查通过。Chrome证据包括双发行2流程19页、统一中心37项、Listing/订单跨端28项、最终页面7页。失败运行保留，不能当作PASS引用。

历史两条SPV隔离保留，合法新发布BLOCKED。真实文件、资金、身份、法律、登记、链上服务NOT VERIFIED。S04全站验收、全部组合异常、生产安全与Provider接入不在本轮。停止在S03联合验收，等待产品负责人审核。

## 2026-12-11 Batch 05 Issuer 前端整改交接

产品负责人已要求后续批次专注 Issuer，已交付批次不回改，V/M 与 Website 留待各端人工验收时整改。Issuer 新建 Offering 的数量、单价、最低额和日期无演示默认值；演示助手独立填充。`offeringAmount.ts` 按 USDT 分整数校验保存及确认，最低额不得向上取整或超过目标。回报表单一入口、三种模式；`calculationNotes` 合并新表单说明，旧分字段草稿仍可编辑；改价需主动核对。`v11Disclosure.ts` 复核资本增值口径、风险摘要和公开文件，`v11PublishedDisclosure.ts` 从固定快照导出兼容现有 DTO 的数据。当前仅为前端 Mock，人工浏览器验收及正式服务未完成。

## 2026-12-11 Batch 06 Issuer 版本与容量交接

`assetLifecycle.ts`、`instrumentLifecycle.ts` 实施资产/权益版本保留及无引用删除；`issuerModule01.ts` 装载校验历史版本，旧 Project/Offering 可继续引用有效历史权益版本。`App.tsx` 重新检查上游资料，Offering 草稿重新保存才更新当前 Asset/Instrument 版本，确认函数再次校验。`issuerModule02.ts` 发布成功时权益进入 Active；Ready/Active 有足额容量及 Ready Asset 才能创建下一期。旧确认及发布快照按原记录保留。操作均为 Issuer Mock；生产服务及人工验收未验证。

## 2026-12-11 Batch 07 Issuer Offering 交接

`issuerOfferingLaunch.ts` 对草稿模拟确认执行只读预检查；最终函数重新调用确认及既有七组准备校验，在同一前端 Mock 状态更新中提交唯一任务。校验失败返回原 `AppState`。`offeringLifecycle.ts` 统一列表状态标签/筛选口径并实现无历史草稿删除。旧 R2-05 两步人工页面顺序按已批准 V11-038 补充规则替代，七组实质校验保留。真实服务端原子事务、权限、Provider、合约及资金执行均未实现或验证。

## 2026-12-12 标准场景与浏览器验收交接

[统一报告](FRONTEND-REMEDIATION/ISSUER-FULL-BROWSER-ACCEPTANCE-REPORT.md)记录52项矩阵、实际浏览器操作和限制。新`acceptanceSandbox()`通过原受控函数生成关联事实：6房地产、4债权、1直接普通股/4股权发行场景；22投资者、21订单、12持有人、11Token事件、6快照、5分配批次。用户原数据不覆盖；显式重置先备份当前tenant原字节。

`sandboxWallet.ts`是独立前端Mock余额/普通转出事实，不是生产托管或支付服务。新钱包快照字段和资金证据可选字段见S08字典。到账还须匹配实配数量×固定价格；清偿后保留原交付时点的历史Transfer。两类二维码已由独立jsQR解码实际页面SVG验证完整地址。

已执行195/195测试、TypeScript、Build及真实内置浏览器回归。不得据此宣布完整发行状态机、生产Provider/Signer、事件监听/补扫、授权退款服务或Token/收益/报表专项已验收。V11-038、042、044仍PARTIAL；V11-054新旧股权/资金方案冲突先决策，保留历史；截图文件归档受浏览器写权限限制，不能声称仓库已有证据包。专用服务只监听127.0.0.1:5193，交付保持运行。
