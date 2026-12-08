# V1.1-EQUITY-01 交付核对记录

**状态：PARTIAL，非完整交付候选。** 截至 2026-12-07，不能将两条股权交易或股息 Claim 认定为已通过浏览器闭环。本文保留本轮可复核成果和缺口；完成全部 EQ11 用例后再更新为最终交付记录。

## 依据、基线与隔离

- 批准依据：产品 PR #29，固定 commit `541e52e4364e4eb2142eaa8ce702a8d1a6b2fdb0`。本分支纳入该 commit 的 `V1.1-DIRECT-EQUITY-UI-READY-PRD.md` 与 `DEC-V1.1-DIRECT-EQUITY-SCOPE-20261207.md` 原文。
- 实施工作树：`C:\Users\82623\.codex\worktrees\v11-direct-equity\rwa-saas-platform`，分支 `feat/v1.1-direct-equity-closed-loop`；起点为 PR #27 候选 HEAD `0c3112f302259f8497a7c40df06ad4de0fb78809`，其正式历史基线为 `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8`。当前增量尚未提交或推送，未创建 Draft PR。
- 原 SPV 股权试作已在独立工作树 `C:\Users\82623\.codex\worktrees\spv-equity-v11\rwa-saas-platform` 的本地分支 `codex/v11-spv-equity-issuance` 保全，commit `84840c7`，未进入本分支。主工作区原有未提交修改未触碰。
- 复用 PR #27 的资产、权益、Offering、发布快照、V/M 披露、订单、配售、登记、Token、分配和 Claim 基础模块；保留其他资产类型现有 SPV 规则。

## 已实现及修改文件

| 范围 | 文件 | 当前事实 |
| --- | --- | --- |
| 普通股资产、权益与 Offering | `apps/issuer/src/App.tsx`, `data.ts`, `v11AssetTemplates.ts`, `v11Instrument.ts`, `directEquity.ts` | 直接持股表单、企业资料复用、总股本/内部名册依据、普通股权益、增发/单一出售方转让字段与门禁；现有页面内增加 RWA 股东名册。 |
| 确认、发行与登记 | `apps/issuer/src/issuerModule01.ts`, `issuerModule02.ts`, `issuerModule03.ts` | 确认快照冻结股权交易、股本；七组发行准备复核；有效登记后按交易方式重建 T/R/E，来源重复及授权余额门禁。 |
| 三端投影 | `apps/issuer/src/v11PublishedDisclosure.ts`, `jointTestState.ts`; `apps/investor-portal/src/domain.ts`, `publishedDisclosure.ts`, `SubscriptionPage.tsx`, `PostInvestmentPage.tsx`, `jointEquityCapital.ts` | 公开交易类型、股份映射、资金经济归属和收款钱包；V/M 认购展示预计股数；Issuer 公布不含个人身份的股本汇总，投资者持仓显示本人股数与有依据时的持股比例。 |
| 测试 | `apps/issuer/src/directEquity.test.mjs`; `apps/investor-portal/src/publishedDisclosure.test.mjs`, `jointEquityCapital.test.mjs` | 股本、登记时间、来源、发行快照、金额尾差、披露与渠道隔离的自动化检查。 |
| 批准文档 | `docs/V1.1/V1.1-DIRECT-EQUITY-UI-READY-PRD.md`, `docs/V1.1/DEC-V1.1-DIRECT-EQUITY-SCOPE-20261207.md` | 固定批准版本原样纳入。 |

## 已核对的数值样例

自动化样例起始 `T=1,000,000, R=0, E=1,000,000`。新股实际登记 60,000 股后，`T=1,060,000, R=60,000, E=1,000,000`；老股实际登记 60,000 股后，`T=1,000,000, R=60,000, E=940,000`。这是模块测试数据，不是浏览器交易记录。

分红纯计算测试以登记日 `T=1,100,000`、平台 100,000 股、批准总额 110,000 U 为输入，算得平台毛额 10,000 U、外部汇总毛额 100,000 U；平台扣项 1 U 后净额 9,999 U。六位小数最大余数测试通过。**分红批次与 Claim 尚未接入此计算，不能据此认定股息流程通过。**

## 验证结果

| 检查 | 实际结果 |
| --- | --- |
| Issuer TypeScript、全量 Node 测试、Vite Build | PASS；`139/139` 测试通过；构建通过。Vite 提示主包超过 500 kB，不影响本次构建退出码。 |
| V/M TypeScript、全量 Node 测试、Vite Build | PASS；`95/95` 测试通过；构建通过。 |
| Website TypeScript 与 Vite Build | PASS；依赖经用户指定安装到 `D:\CodexDeps\rwa-saas-v11-direct-equity`，独立工作树的 `node_modules` 仅以 Junction 引用。 |
| 本地演示宿主 | 已启动 `http://127.0.0.1:8766/issuer`、`http://127.0.0.1:8766/v/cedar`、`http://127.0.0.1:8766/m`；三个地址的 HTTP GET 均返回 200。地址可用不等于业务可验收。 |
| Chrome 1280/1440/1920 与业务路径 | NOT VERIFIED；Chrome 窗口检测到用户输入，停止操作，未取得页面截图或控制台日志。 |

## EQ11 专项结果

| 用例 | 结果 | 依据或缺口 |
| --- | --- | --- |
| T01 资产及总股本依据 | PARTIAL | 表单与模块门禁已有，未进行正式页面闭环。 |
| T02 普通股权益与映射 | PARTIAL | 专项校验及测试已有，未完成真实页面验收。 |
| T03 新股 Offering | PARTIAL | 表单、授权与确认/准备检查已有，未发布并走完浏览器路径。 |
| T04 老股 Offering | PARTIAL | 单一出售方与重复来源门禁已有，资金结算仅区分显示，未走完结算。 |
| T05 V/M 发布与 Listing | PARTIAL | DTO、渠道测试已有，未进行真实页面验收。 |
| T06 V 新股认购、登记、交付 | NOT VERIFIED | 无 Chrome 交易证据。 |
| T07 M 新股认购与共享容量 | NOT VERIFIED | 无 Chrome 交易证据。 |
| T08 新股部分完成与结束 | NOT VERIFIED | 未完成容量释放验收。 |
| T09 老股顺序发行、扣股与分账 | NOT VERIFIED | 未完成双渠道顺序交易和资金核对。 |
| T10 付款、登记、Token 异常 | NOT VERIFIED | 仅有原流程自动化，股权异常矩阵未实测。 |
| T11 股息决议、登记日批次 | PARTIAL | 只有纯计算函数，正式页面批次未实现。 |
| T12 历史资格、缺源、重复决议 | NOT VERIFIED | 尚无公司级股息事件门禁。 |
| T13 备付与 V/M Claim | NOT VERIFIED | 未接入普通股股息 Claim。 |
| T14 尾差、扣项、非 U 原币 | PARTIAL | U 纯计算测试通过，非 U 换算及批次未实现。 |
| T15 Claim 连点、Unknown、缺源 | NOT VERIFIED | 普通股专项未接入。 |
| T16 股东公告、会议 | NOT VERIFIED | 尚未开发股权专项公告流。 |
| T17 持仓、收益、退出、报表 | PARTIAL | 本人股数、比例、老股资金归属已有；股息与完整报表未完成。 |
| T18 助手、日期、刷新、重置 | NOT VERIFIED | 股权双场景演示数据和重置未完成。 |
| T19 住宅、债权回归及三端构建 | PARTIAL | 自动化和三端构建通过，四条真实浏览器路径未完成。 |
| T20 三种桌面尺寸 Chrome UI | NOT VERIFIED | 无截图、无控制台日志。 |

## 后续必须完成的工作

1. 公司级股本版本及历史登记来源完整核对；当前版本按有效登记记录递增，但尚未提供企业外部股本变更的正式入口和证明版本流程。
2. 企业级股息决议、登记日快照、分配批次、扣项/币种、备付、支付日、V/M Claim 与异常安全；保留原 Claim 原请求幂等语义。
3. 两条真实交易的演示数据与助手、股东公告、资金/Token/退出/报表及 P-15/P-16/P-07/P-17 文档增量。
4. EQ11-T01～T20 的真实 Chrome 业务操作、三种宽度截图、日志、住宅和债权路径回归。完成后才可提交 GitHub Draft PR；不得把当前 PARTIAL 状态作为完整交付。

真实后端、法定股东登记、签署、真实支付及链上服务均为 NOT VERIFIED。
