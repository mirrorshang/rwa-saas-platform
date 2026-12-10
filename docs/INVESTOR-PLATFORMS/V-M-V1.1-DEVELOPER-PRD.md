# V/M 投资者端 V1.1 开发 PRD 与工程交接

> **资金流程规则（2026-12-11）：**V/M 认购付款进入 Offering 专属支付合约托管；有效登记后，授权合约在同一笔链上交易中 Mint Token 并将对应 USDT 自动转入 Offering 固定企业收款钱包。投资者付款成功显示“已付款（合约托管中）”，不显示企业已到账。退款由平台授权服务处理，投资者不自助取消/退款。详见 [DEC-V1.1-FUNDS-20261211](../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md)。

版本：2026-11-30，产品/UI 前端候选。工程师先读本文件，再读[完整使用手册](V-M-V1.1-USER-MANUAL.md)、[既有逐页 DEV-08 PRD](V-M-DEV-08-FINAL-PRODUCT-PRD-20261127.md)、[共用 UI-Ready PRD](V-M-SHARED-UI-READY-PRD-v0.1.md)及[M 独有规格](M-UNIQUE-PAGES-UI-READY-PRD-v0.1.md)。DEV-08 是 V1.0 产品化历史基线；其中“每页写 Mock”和“M 固定 active Listing”不覆盖本文件的 V1.1 发布与环境边界。

## 1. 获取候选代码与范围

- 仓库：`https://github.com/mirrorshang/rwa-saas-platform`。
- V/M 分支：`feat/v1.1-vm-investment-disclosure-and-spv`，审查入口 [PR #23](https://github.com/mirrorshang/rwa-saas-platform/pull/23)，Base `feat/vm-investor-platform-productization`。以 PR 最新 HEAD 为审查范围，切勿用 2026-11-27 旧 DEV-08 SHA 代替。
- Issuer 同源分支：`feat/v1.1-issuer-investment-disclosure-and-spv`，[PR #22](https://github.com/mirrorshang/rwa-saas-platform/pull/22)。两个分支保持独立，不把其中一个合并到另一个。
- 核心 UI 在 `apps/investor-portal/src/redesign.tsx`、`SubscriptionPage.tsx`、`AccountPage.tsx`、`OrdersPage.tsx`、`PostInvestmentPage.tsx`、`InvestorContentPage.tsx`。`main.tsx` 为历史入口，实际构建入口以 `index.html` 为准。
- 本轮只交付 PC 产品设计、可运行前端和隔离本地测试适配；生产 API、数据库、身份 Provider、法律签署、MPC/支付/合约/链、真实客服及 P 端前端均不在本 PR 内。

## 2. 产品边界与权威数据

| 主题 | V1.1 应有行为 | 候选前端来源 / 生产依赖 |
| --- | --- | --- |
| 固定公开披露 | Issuer 确认并发布 Asset/Instrument/Offering 后形成 `schemaVersion=1.1.0` 的不可变 Publication；V 仅显示本企业可公开字段 | `publishedDisclosure.ts` 校验公开 DTO，`data.ts` 装载；生产需授权发布与版本查询 |
| M 渠道 | Issuer 对单个已发布项目申请；P 独立批准并自动上架成功后 M 才可见；暂停、下架和待复核独立 | `jointTestState.ts` 在 loopback 会话读取本地申请/Listing 结果；生产需 P-15/P-16 的权威 Application/Listing 状态 |
| 动态销售 | 订阅状态、时钟、剩余容量与固定披露分离；V/M 同一 Offering 共用容量 | 本地联测共享浏览器存储；生产需并发安全的可售量与原订单预留服务 |
| 联测项目来源 | 显式 loopback 联合会话只装载 Issuer 当前发布项目；M 仍按独立上架结果过滤。历史静态演示项目仅供单独预览，不能混入联测审批结果 | `data.ts` 分离联合与独立预览数据；生产必须由权威项目及 Listing 查询替换 |
| 账户/本人记录 | V 与 M 账户、订单、持仓、收益、工单按渠道和账户隔离；无权 URL 不泄露 | 当前页面本机状态；生产需权威账户、鉴权与数据隔离 |
| 收益/本金 | 仅已确认批次和实际付款能进入投后；本金与收益分账 | Issuer 本地投影关联原发布、订单、账户、债权计划、固定快照及支付流水；生产需分配与资金权威来源 |

不可将 V/M 静态样例、手动导入的单份 JSON、相同数值的两份本地记录当作实时同源交易。固定披露不能随认购、收益、Listing 状态改写。公开文件必须满足授权、可引用和版本条件；未披露及未知金额保持空值，不以 0 或其它币种代填。

## 3. 逐页开发与验收要求

完整字段、按钮、状态和返回入口见[使用手册第 2～6 节](V-M-V1.1-USER-MANUAL.md)及 DEV-08 PRD P00～P14。实现时按下列 V1.1 差异验收：

| 页面组 | V1.1 增量 / 产品验收 |
| --- | --- |
| 首页、列表、详情、企业 | 同一 Issuer 发布 ID 和版本贯穿 V；M 无独立有效 Listing 时列表、详情和企业直达均阻断。住宅原币金额、净租金期间与核对日期如实展示；已有 SPV 多角色如实展示。债权投资者合同 12% 与发行方预期 8%～10% 分列，不能合并为保证收益。 |
| 详情与披露 | 六模板公开白名单、三类权益专属字段；只有住宅收益参与和单笔企业借款债权进入当前闭环。文件按公开授权和版本显示；预览正文与下载不构成有效签署。 |
| 账户、KYC、钱包 | 状态/原申请可查询，KYC 通过才允许创建订单；自有钱包签名验证与 MPC 就绪分开。页面不暴露内部请求 ID、英文异常或调试状态。 |
| 四步认购 | 份数×单价和最低额/容量校验；文件逐份阅读；付款进入支付合约托管，配售、登记、Token 交付独立。登记有效后 Mint 与企业资金自动释放在同一链上交易中完成。创建订单绑定原 `sourcePublicationId`；M/V 共用容量。 |
| 订单/持仓 | 原请求幂等；付款失败/Unknown/回滚、已付款（合约托管中）、登记、Mint/Release、退款状态分开。余额不足仅为外部失败原因。登记形成持仓来源；Token 交付与登记权益分列。退款由平台授权服务处理，投资者不能自助取消/退款；异常持仓不得领取。 |
| 收益与本金 | 住宅固定持有人快照按本次净租金分配；债权 Actual/365 Fixed 月息按六位小数保留尾差。已付利息进入收益，本金偿还独立。原 Claim 请求不可在 processing、failed、unknown、paid 状态重复创建；用户看到“领取失败/处理中”等业务文案，原 ID 留日志或测试控制台。 |
| 消息、披露、客服 | 历史订单的合法可见范围保留；通知已读、工单关闭不改变金融主状态。无权访问、无记录与服务不可用均提供返回路径。 |

生产级普通页面应使用用户语言；非生产提示由统一环境外壳或独立测试入口承担，不在字段和按钮中散布 Mock、Demo、Sandbox、内部枚举。仍须明确真实服务尚未开放，不能把本地结果伪装成生产事实。现有候选页面尚有文案残留，交付前须逐页清理并复核。

## 4. 本地联测协议与工程限制

Issuer 测试宿主 `docs/V1.1/joint-test-host.mjs` 在 `127.0.0.1:8765` 同源提供 `/issuer`、V、M 和 `/test-console`。只有显式 `rwa-v11-joint-enabled=1` 且 hostname 为 loopback 时才共享状态：Issuer 写 Publication/销售状态、读取守卫验证的投资者订单，M Listing 独立决议，Issuer 已付收益/本金只读投影返回原账户。普通生产构建不应开放测试控制台的任意状态修改能力。本地 `localStorage` 可被使用者修改，不能作为法律/金融主账或安全边界。

联合联测时，投资者在正常页面提交 KYC 申请、创建订单及记录付款请求；测试控制台只注入验证码展示、KYC/钱包服务响应、付款进入合约托管、配售、登记、Mint+企业资金自动释放及凭证交付结果。四阶段按前置状态顺序推进，正常进度页不得提供自确认按钮。旧 `/demo` 与 `?demo=1` 仅在 `localhost` 或 `127.0.0.1` 可用，供独立历史演示，不能作为跨端验收入口；其他域名访问 `/demo` 显示不可用，查询参数不启用模拟操作。正式工程对接时，控制台结果应由权威服务事件替换，不能以浏览器本地状态代替。

联合场景证据在 Issuer 分支 `docs/V1.1/evidence/joint-dubai-20261130/` 与 `joint-debt-20261130/`。当前构建的真实 Chrome 记录覆盖住宅 65 页、债权 29 页，均无 Console Error 和横向溢出；M 审批前首页空态与审批后唯一联测项目已单独截图，V/M 当前构建的账户、订单、持仓、消息、披露及客服截图已链接在使用手册。债权 12 个利息批次、24 笔利息、2 笔独立本金流水和 V/M 投后回显通过。浏览器生成的订单/版本 ID 有随机成分，截图是当次证据，不是稳定生产 ID。Claim 结果回 Issuer、独立控制台完整外部响应、其余异常态与详情页仍待收口；不能从这些主路径推断 S00～S11 全部完成。

## 5. 工程接手顺序与未决项

1. 从上述两个 Draft PR 读取各自应用；以 PR 最新 SHA 锁定审查范围。Issuer [PR #22](https://github.com/mirrorshang/rwa-saas-platform/pull/22) 的 `docs/V1.1/` 中有 Issuer 交接、数据结构差异、API 差异和候选 OpenAPI，需与本 PRD 一起核对。
2. 从前端运行脚本与现有产品 PRD 复核路由、字段和状态；对照同源浏览器日志核查发布 ID、订单、快照、付款引用和渠道授权。未接入真实服务时保留未知、失败、未开放状态。
3. 生产服务设计需另行确认权威发行/Listing、鉴权、并发容量、文件签署、支付合约托管、登记服务、原子 Mint+企业钱包自动释放、链上监听/定时核验、退款服务、分配/Claim、审计与迁移。不得把候选 OpenAPI 视为已部署接口。

待产品/法务/技术独立决策：法定本金映射和跨期部分偿还依据、统一 Claim 是否适用及失败重试授权、投资者适格地区与资格、正式文件与签署、真实服务错误/Unknown 对账规则。本文不替这些决策指定生产实现。
