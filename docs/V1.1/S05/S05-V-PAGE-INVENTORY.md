# S05 V 企业专属投资者平台页面清单

基线 `30e3468ab19a1f709dc128f2b8246dce53865a42`。V 使用同一页面实现，但海岚 `/v/harbor` 与杉衡 `/v/cedar` 分别限制企业、账户及本人记录。下表“实访”只表示 Chrome 到达且页面呈现，不表示真实服务完成。截图/日志位于 [S05 证据](../../../evidence/S05-VM/)。动态 `{id}` 的其他取值仅由代码路由确认。

| 编号 | 实际路由/页面 | 本次覆盖与状态 | 证据 |
| --- | --- | --- | --- |
| V-01 | `/v/harbor` 首页 | 实访 PASS | `v-harbor-home-1280/1440/1920.png` |
| V-02 | `/v/cedar` 首页 | 实访 PASS | `v-cedar-home-1280/1440/1920.png` |
| V-03 | `/v/harbor/opportunities` 列表 | 实访 PASS；搜索空态/清空另测 | `v-harbor-opportunities-*.png` |
| V-04 | `/v/cedar/opportunities` 列表 | 实访 PASS | `v-cedar-opportunities-*.png` |
| V-05 | `/v/harbor/opportunities/residence-01` 住宅 | 实访 PASS | `v-residence-detail-*.png` |
| V-06 | `/v/cedar/opportunities/debt-01` 债权 | 实访 PASS | `v-debt-detail-*.png` |
| V-07 | `/v/harbor/opportunities/office-01` 写字楼模板 | 实访 PASS，仅预览 | `v-office-detail.png` |
| V-08 | `/v/harbor/opportunities/shop-01` 商铺模板 | 实访 PASS，仅预览 | `v-shop-detail.png` |
| V-09 | `/v/harbor/opportunities/industrial-01` 工业园模板 | 实访 PASS，仅预览 | `v-industrial-detail.png` |
| V-10 | `/v/cedar/opportunities/private-01` 私募股权模板 | 实访 PASS，仅预览 | `v-private-detail.png` |
| V-11 | `/v/harbor/issuers/harbor` 企业资料 | 实访 PASS | `v-harbor-company.png` |
| V-12 | `/v/cedar/issuers/cedar` 企业资料 | 实访 PASS | `v-cedar-company.png` |
| V-13 | `/v/{issuer}/account` 登录/账户概览 | 海岚/杉衡实访 PARTIAL；杉衡退出后重登与历史订单保留已操作，仅本机验证码 | `v-account.png`、`joint-v-same-email-new-scope.png`、`joint-v-cedar-account-created.png`、`joint-v-relogin-return.png` |
| V-14 | `/v/{issuer}/account/profile` 资料 | 海岚公开态实访 PASS；登录后的字段未逐项提交 | `v-profile.png` |
| V-15 | `/v/{issuer}/account/kyc` 身份认证 | 海岚实访及控制台状态 PARTIAL；真实 KYC NOT VERIFIED | `v-kyc.png`、`joint-v-kyc-approved.png` |
| V-16 | `/v/{issuer}/account/wallets` 钱包 | 海岚公开态实访；杉衡模拟 MPC 用于认购，真实钱包 NOT VERIFIED | `v-wallets.png` |
| V-17 | `/v/{issuer}/account/security` 安全/退出 | 杉衡登录态退出与重登实访 PASS（本机）；海岚公开态实访 | `v-security.png`、`joint-v-security-before-logout.png`、`joint-v-account-after-logout.png` |
| V-18 | `/v/{issuer}/subscribe/{id}/quote` 报价 | 海岚住宅、杉衡债权实访 PARTIAL | `joint-v-residence-quote.png`、`joint-v-debt-quote.png` |
| V-19 | `/v/{issuer}/subscribe/{id}/documents` 文件确认 | 两类实访 PARTIAL；原件/有效签署 NOT VERIFIED | `joint-v-residence-documents-ack.png`、`joint-v-debt-documents-ack.png` |
| V-20 | `/v/{issuer}/subscribe/{id}/payment` 付款请求 | 两类实访 PARTIAL；真实付款 NOT VERIFIED | `joint-v-residence-payment.png`、`joint-v-debt-payment.png` |
| V-21 | `/v/{issuer}/subscribe/{id}/progress` 进度 | 两类实访 PARTIAL；杉衡债权 Mock 四状态逐项推进，海岚住宅 Unknown→原单失败且后三阶段未开始 | `joint-v-debt-delivery-progress.png`、`joint-v-residence-unknown-progress.png`、`joint-v-residence-failed-progress.png` |
| V-22 | `/v/{issuer}/investments?tab=orders` 订单列表 | 杉衡实访 PARTIAL | `joint-v-orders.png` |
| V-23 | `/v/{issuer}/investments/orders/{id}` 订单详情 | 杉衡实访 PARTIAL | `joint-v-orders-detail.png` |
| V-24 | `/v/{issuer}/investments?tab=holdings` 持仓列表 | 杉衡实访 PARTIAL | `joint-v-holdings.png` |
| V-25 | `/v/{issuer}/investments/holdings/{id}` 持仓详情 | 杉衡实访 PARTIAL | `joint-v-holdings-detail.png` |
| V-26 | `/v/{issuer}/investments?tab=returns` 收益/本金 | 杉衡实访 PARTIAL；本金依据未建 | `joint-v-returns.png` |
| V-27 | `/v/{issuer}/investments/returns/{id}` 分配详情 | 杉衡债权利息、Claim processing/Unknown 实访 PARTIAL | `joint-v-claim-result.png` |
| V-28 | `/v/{issuer}/messages` 与 `/messages/{id}` | 杉衡实访，已读动作 PARTIAL | `joint-v-messages.png`、`joint-v-message-read.png` |
| V-29 | `/v/{issuer}/disclosures`、文件 `/disclosures/{id}/{index}`、公告 `/disclosures/announcements/{id}` | 海岚/杉衡列表实访；当前无发布来源，动态详情 BLOCKED | `v-disclosures.png`、`joint-v-announcements.png` |
| V-30 | `/v/{issuer}/support`、`/account/tickets`、`/account/tickets/{id}` | 杉衡实访与本地工单 PARTIAL；人工处理 NOT VERIFIED | `joint-v-support.png`、`joint-v-tickets-detail.png` |
| V-31 | `/v/{issuer}/terms`、`/privacy` | 海岚实访 PASS，正式法务文本 NOT VERIFIED | `v-terms.png`、`v-privacy.png` |

`/demo` 与 `/test-controls/investor` 为受门控的内部测试入口，不计入正式 V 页面。未登录账户页和认购页的服务关闭是正式预览边界。V 其他发行企业 slug 与其他动态记录 ID 未逐一实访，不能从共享代码推断其业务数据通过。
