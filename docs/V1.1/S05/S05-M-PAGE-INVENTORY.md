# S05 M 统一投资者平台页面清单

基线 `30e3468ab19a1f709dc128f2b8246dce53865a42`。下表只把本次真实 Chrome 操作支持的项目记作实访；静态预览资产不等于经 P 批准的有效 Listing。证据位于 [S05 证据](../../../evidence/S05-VM/)。

| 编号 | 路由/页面 | 本次覆盖与状态 | 证据 |
| --- | --- | --- | --- |
| M-01 | `/m` 首页 | 实访 PASS，住宅与债权两类旧静态展示 | `m-home-1280/1440/1920.png` |
| M-02 | `/m/opportunities` 列表 | 实访 PASS；搜索空态与清空已操作，分页无 20+ 项 BLOCKED | `m-opportunities-*.png`、`m-search-empty.png` |
| M-03 | `/m/opportunities/residence-01` 住宅详情 | 实访 PASS，真实文件原件 NOT VERIFIED | `m-residence-detail-*.png` |
| M-04 | `/m/opportunities/debt-01` 债权详情 | 实访 PASS，债权利率与本金提示可见 | `m-debt-detail-*.png` |
| M-05 | `/m/issuers/harbor` 企业资料 | 实访 PASS | `m-harbor-company.png` |
| M-06 | `/m/issuers/cedar` 企业资料 | 实访 PASS | `m-cedar-company.png` |
| M-07 | `/m/account` 登录/账户概览 | 错误与正确测试验证码、首次建号、返回原页、退出后重登实访 PARTIAL；真实邮箱服务未接入 | `joint-m-otp-invalid.png`、`joint-m-return-after-login.png`、`joint-m-relogin-return.png` |
| M-08 | `/m/account/profile` 基础资料 | 公开态实访；登录后资料修改未逐项提交 PARTIAL | `m-profile.png` |
| M-09 | `/m/account/kyc` | 未开始→处理中→控制台 approved 实访 PARTIAL；真实 KYC NOT VERIFIED | `joint-m-kyc-approved.png` |
| M-10 | `/m/account/wallets` | 控制台 MPC ready 后页面实访 PARTIAL；自有钱包签名 NOT VERIFIED | `joint-m-mpc-ready.png` |
| M-11 | `/m/account/security` | 登录态退出与重登实访 PASS（本机） | `joint-m-security-before-logout.png`、`joint-m-account-after-logout.png` |
| M-12 | `/m/subscribe/residence-01/quote` | 0、低于最小、超容量、有效份数实访 PASS（Mock 报价） | `joint-m-quote-*.png` |
| M-13 | `/m/subscribe/debt-01/quote` | 实访 PARTIAL | `joint-m-debt-quote.png` |
| M-14 | `/m/subscribe/{id}/documents` | 两类逐份元数据展开/勾选并建 Mock 订单 PARTIAL；正式签署 NOT VERIFIED | `joint-m-residence-documents-ack.png`、`joint-m-debt-documents-ack.png` |
| M-15 | `/m/subscribe/{id}/payment` | 两类实访、原付款请求已记录 PARTIAL；真实实收 NOT VERIFIED | `joint-m-residence-payment.png`、`joint-m-debt-payment.png` |
| M-16 | `/m/subscribe/{id}/progress` | 两类实访；住宅 Mock 四状态推进，债权余额不足失败且后三阶段未开始 PARTIAL | `joint-m-residence-delivery-progress.png`、`joint-m-debt-insufficient-progress.png` |
| M-17 | `/m/investments?tab=orders` | 两订单列表实访 PASS（Mock 数据） | `joint-m-orders.png` |
| M-18 | `/m/investments/orders/{id}` | 订单详情实访 PARTIAL；首个债权订单付款失败 | `joint-m-orders-detail.png` |
| M-19 | `/m/investments?tab=holdings` | 仅已登记住宅持仓显示实访 PARTIAL | `joint-m-holdings.png` |
| M-20 | `/m/investments/holdings/{id}` | 住宅持仓详情实访 PARTIAL | `joint-m-holdings-detail.png` |
| M-21 | `/m/investments?tab=returns` | 住宅收益与本金分栏实访 PARTIAL | `joint-m-returns.png` |
| M-22 | `/m/investments/returns/{id}` | 住宅收益 Claim 处理中及失败实访 PARTIAL；真到账 NOT VERIFIED | `joint-m-claim-processing.png`、`joint-m-claim-result.png` |
| M-23 | `/m/messages`、`/messages/{id}` | 两订单消息及详情、已读实访 PARTIAL | `joint-m-messages.png`、`joint-m-message-read.png` |
| M-24 | `/m/disclosures`、文件 `/disclosures/{id}/{index}`、公告 `/disclosures/announcements/{id}` | 披露列表实访；当前无已发布来源，动态详情 BLOCKED | `m-disclosures.png`、`joint-m-announcements.png` |
| M-25 | `/m/support`、`/account/tickets`、`/account/tickets/{id}` | 本地工单实访 PARTIAL，人工处理 NOT VERIFIED | `joint-m-support.png`、`joint-m-tickets-detail.png` |
| M-26 | `/m/terms`、`/m/privacy` | 实访 PASS，正式法务文本 NOT VERIFIED | `m-terms.png`、`m-privacy.png` |

动态路由及 Tabs 对照 `apps/investor-portal/src/redesign.tsx` 约 220–260 行。本次未凭代码路由存在就把每种数据状态判 PASS。M Listing 审批/暂停/下架需要有效联合来源，见隔离审计。
