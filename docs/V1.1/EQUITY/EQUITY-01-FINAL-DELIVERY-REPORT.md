# V1.1-EQUITY-01 普通股交付核对记录

**状态：前端与产品交付候选；人工验收仍有 PARTIAL 项，main 合并未获批准。** 核对日期：2026-12-10。依据 `docs/PRODUCT/DEC-V1.1-DIRECT-EQUITY-SCOPE-20261207.md` 和 `docs/PRODUCT/V1.1-DIRECT-EQUITY-UI-READY-PRD.md`；冻结范围未变。独立工作树分支 `feat/v1.1-direct-equity-completion` 已基于最新 `origin/main` 的 `6e8113a924d8d74b4bbbe3f08d6be5f2ff434abf` 形成 PR 候选。按本轮用户指示，本阶段优先交付产品、字段、前端功能与逻辑；服务端由后续工程师接入，未完成的页面负例及尺寸验收留待用户人工测试，不将其标为 PASS。

## 变更文件

- Issuer：`apps/issuer/src/App.tsx`、`data.ts`、`directEquity.ts`、`equityDividend.ts`、`equityAnnouncement.ts`、`issuerModule01.ts`～`issuerModule04.ts`、`jointOrderSync.ts`、`jointTestState.ts`、`v11AssetTemplates.ts`、`v11Instrument.ts`、`v11PublishedDisclosure.ts`、`distributionSafety.ts`、`QuickTestAssistant.tsx`、`index.css`、`vite.config.ts` 及相关测试。
- V/M：`apps/investor-portal/src/AccountPage.tsx`、`InvestorContentPage.tsx`、`PostInvestmentPage.tsx`、`SubscriptionPage.tsx`、`domain.ts`、`investorContent.ts`、`jointIncome.ts`、`publishedDisclosure.ts`、`redesign.tsx`、`demoBalance.ts`、`equityAnnouncements.ts`、`jointEquityCapital.ts`、`QuickTestAssistant.tsx` 及相关测试。
- 两端共用的 Sandbox 重置键清理由 `apps/shared/demoReset.ts` 和回归测试覆盖。
- 原有产品 PRD、Issuer/V/M 手册、Issuer 工程交接、S08 数据字典与候选 API、统一演示报告、P 端兼容设计已增量更新。本记录及 `evidence/` 保存专项验收资料。

## 实际自动验证

| 检查 | 结果 |
|---|---|
| Issuer Node 全量 | 153/153，通过；含交易方式切换剔除不适用内部文件。 |
| V/M Node 全量 | 99/99，通过；含渠道隔离、公告受众、Claim、六位精度钱包。 |
| 共用重置回归 | 1/1，通过；页面重置后微单位钱包余额恢复基准。 |
| TypeScript | Issuer 与 V/M 均通过。 |
| Vite Build | 两端通过；Issuer 有超过 500 kB 的分包提示。 |
| `git diff --check` | 最新源码与文档修改前通过；提交前须复跑。 |

## 真实页面业务证据

仅使用 `127.0.0.1:8766` 独立 Mock/Sandbox 浏览器。主工作区、8765 人工验收服务、用户浏览器与 SPV WIP 均未操作。演示文件只有元数据，不是真实法律文件或付款凭证。

1. **新股**：`AST-1001`、1:1 权益结构、`OFF-3001` 七组检查后发布为 `PUB-OFF-3001`。V 100 股／1,000 U、M 50 股／500 U，均完成付款、配售、登记、Token 模拟交付。2026-12-09 股本 T=1,000,150、R=150、E=1,000,000。结束时释放 99,850 未售份额，重载后未重开。
2. **老股**：`OFF-3002`／`PUB-OFF-3002` 为单一出售方 200 股授权。V 80 股／800 U、M 40 股／400 U，均完成四阶段；名册 T=1,000,150、R=270、E=999,880。资金页显示 1,200 U 归出售方、企业仅代收，结算依据待核实。该草稿先按新股建立后改成老股，已发布快照留有两份不适用的新股内部文件；本轮修复后续切换时的文件过滤，未追改历史快照。
3. **股息**：`DST-1001` 登记日 2027-03-09，批准 1,000.15 U；全体 1,000,150 股，平台 270 股，外部 999,880 股。外部 999.88 U，平台备付 0.27 U。V 收到 0.10＋0.08 U，M 收到 0.05＋0.04 U。Issuer 刷新后四条均为 paid，付款记录 `DPA-3001`～`DPA-3004`。住宅回归前 V 钱包 98,200.18 U、M 钱包 99,100.09 U，与普通股认购扣款和股息相符。
4. **原币与扣项**：Issuer 表单生成待复核 `DST-1002`：7,001.05 CNY × 0.14 U/CNY = 980.147 U，汇率日期及依据已记录。外部 979.8824 U，平台 0.2646 U；四条明细 0.0392／0.0784／0.098／0.049 U。另生成待复核 `DST-1003`，从一名股东 0.10 U 毛额中扣 0.005 U，净额 0.095 U，平台备付净额由 0.27 降至 0.265 U。两批次均未确认、备付或支付。
5. **股东公告**：缺会议资料时表单阻断；补齐会议字段与附件后，草稿预览并发布。另发布公开经营公告、附附件的会议决议。M 未登录只见公开公告；M 已登记股东同时见公开及两条定向公告，V 已登记股东能进入会议通知详情；未登录 M 访问定向详情被拒绝。发现并修复消息深链与公告详情路由不一致，重建后真实页面复验。附件原件须另行核验。
   V 老股详情曾将固定发布快照的 1,000,000 股标为“当前已发行总股数”，与后续实际登记后的 1,000,150 股不符；已改为“披露基准日已发行总股数”并在页面复验。当前动态持股比例仍由有效股本同步单独计算。
6. **PC 截图**：`evidence/asset-form-*.png`、`issuer-dividend-*.png`、`v-holdings-*.png`、`m-announcement-*.png`、`v-equity-detail-*.png`、`m-equity-detail-*.png`、`equity-dividend-modal-*.png` 均含 1280／1440／1920 宽度。所测页面与弹窗无横向溢出，并抽查图像。股权项目原先借用不相关的仓储图片，已改为普通股专属代码绘制示意图。其余页面、弹窗和异常态未完成三档验收。
7. **住宅/债权回归**：V 住宅项目五区及认购入口可见，核对五份演示文件后新建 1 份／100 U 订单；Sandbox 模拟付款、配售、登记和凭证交付均在页面完成，Issuer 同步为 `ORD-3010`，V 钱包随之为 98,100.18 U。旧的住宅 `ORD-3001` 与债权 `ORD-3002` 在 Issuer 仍显示已完成。债权新订单及收益/本金回归尚未执行。住宅页面原有“收款目标待核实”与自动 Mock 完成语义不清；已将通用付款目标和结果明确标成 Sandbox 模拟，真实收款地址仍未核验。
8. **异常门禁**：在 Issuer 正式股息表单重复提交 `DIV-2027-Q3-DEDUCTION`，显示“同一企业的同一分红事项已有有效批次”，未新增批次；截图 `evidence/duplicate-dividend-1440.png`。V 正式页面另创建 1 股、10 U 老股订单 `P3EK3U`，Sandbox 付款失败后，配售、法定登记与权益凭证交付均保持“未开始”；1280／1440／1920 截图为 `evidence/failed-payment-*.png`，三档无横向溢出。再创建 1 股、10 U 老股订单 `QY9WRF`，模拟付款待核实后，配售、登记、交付均未开始；返回付款页显示“付款请求已存在”，再次点击未产生新订单。订单列表中两笔异常订单各仅一条，V 有效持仓仍为新股 100 股、老股 80 股，演示钱包仍为 98,100.18 U；`evidence/unknown-payment-*.png` 为三档无横向溢出截图。
9. **退出与切换**：M 股东 `equity-m@example.test` 退出后，持仓、消息与会议决议深链均要求登录；重登后 50 股新股、40 股老股及会议决议恢复。同一标签切到 V 渠道时 M 身份不通用。切换到 `equity-m-alt@example.test` 后，持仓为空，仅公开经营公告可见，原股东会议决议深链显示无权；切回原账户后持仓和会议决议恢复。空持仓和无权页三档截图为 `evidence/m-alt-empty-holdings-*.png`、`evidence/m-alt-denied-announcement-*.png`，均无横向溢出。
10. **重置**：在 D 盘新隔离浏览器资料中，将 M 测试账户余额改为 1,234.56 U、业务日推进到 2026-12-07。首次页面重置后，业务日及五条 M 基准上架申请/决定恢复，但重登仍见 1,234.56 U，暴露微单位余额键遗漏。修复两端共用清理逻辑并重建后再次执行页面重置：测试账户退出，重登钱包恢复 100,000.00 U；M 基准申请/决定各五条，连续两次刷新均无重复。原隔离资料的 M 股东余额仍为 99,100.09 U。

## EQ11-T01～T20

| 场景 | 状态 | 已验及缺口 |
|---|---|---|
| T01 | PARTIAL | 资产 Ready 已走通；缺依据、非法股数、主体不符的真实页面负例未全验。 |
| T02 | PARTIAL | 1:1 Ready 已走通；多股整除及错误映射页面待验。 |
| T03 | PARTIAL | 新股合法发布已走通；超授权、缺决议页面待验。 |
| T04 | PARTIAL | 老股合法发布及资金归属已走通；超持股、缺授权页面待验。 |
| T05 | PASS | V/M 上架及 M 上架前不可购已观察；两端老股详情五区、右卡和三档布局已核。 |
| T06 | PASS | V 新股完整 Mock 业务链及 Issuer 登记已实测。 |
| T07 | PASS | M 新股完整 Mock 业务链和共享容量已实测。 |
| T08 | PASS | 新股结束保留 150 已登股份、释放 99,850 未售授权并重载复验。 |
| T09 | PARTIAL | V/M 老股双认购、扣股与分账已实测；重复/超额负例及历史资料遗留待核。 |
| T10 | PARTIAL | 自动测试覆盖失败、Unknown、重复和交付门禁；V 老股 10 U 失败与待核实付款页面、重复付款入口及后续阶段未开始已实测；登记／交付异常仍待页面核验。 |
| T11 | PASS | `DST-1001` 页面生成并核对全体分母、登记日快照及平台/外部汇总。 |
| T12 | PARTIAL | 重复决议页面阻断已实测；历史缺源、登记日后买入及外部变更仍需页面核对。 |
| T13 | PASS | 支付日前无可领记录；确认、备付、V/M 四笔 Claim、钱包及 Issuer 同步已实测。 |
| T14 | PASS | CNY 原币、汇率、尾差及平台股东扣项页面已核；自动测试覆盖六位精度和错误金额。 |
| T15 | PARTIAL | 幂等、Unknown、缺源有测试；页面连点和异常未全验。 |
| T16 | PARTIAL | 会议通知、会议决议、公开经营公告及 V/M 股东、未登录和另一个 M 账户的受众隔离已实测；M 下架后访问、股息及重大事项公告待验。 |
| T17 | PARTIAL | 持仓、股息与钱包已核；退出及报表未全验。 |
| T18 | PASS | 助手填充、业务日期、重载持久化、M 退出/重登、M/V 渠道隔离、两 M 账户切换及独立资料页面重置均实测；微单位余额残留缺陷已修复，重置后基准上架五条且连续刷新不重复。 |
| T19 | PARTIAL | 住宅新订单完整 Mock 闭环及 Issuer 同步已实测；原住宅/债权已完成订单仍可见，债权新订单和收益/本金页面待回归。 |
| T20 | PARTIAL | 六类页面、股息弹窗、失败/待核实付款页及 M 账户空持仓/无权公告页三档截图无横向溢出；重复决议异常截图已采集，其余关键页与弹窗待验。 |

## 发布门槛

按用户最新交付顺序，保留上表 PARTIAL 项供后续人工验收及修复；本阶段以前端字段、功能、逻辑、现有自动测试、TypeScript、Build 和 `git diff --check` 作为 PR 候选依据。提交并创建 Ready for review／Open／Unmerged 的 PR，接受 ChatGPT 独立 GitHub 审核。**产品负责人明确批准且审核通过后才能合并 main**，再记录远端 HEAD 和合并后回归。当前不可宣称正式上线或将 GOAL 标记 COMPLETE。
