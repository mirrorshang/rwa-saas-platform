# S06-A-DEBT-CROSS-PLATFORM-ACCEPTANCE

## 已完成

- Issuer：`AST-DXB-DEBT-B-20261201` → `INS-8c221178-38ef-4e9b-93ab-c6a0f3cb80f6-V1` → `OFF-3001` → `PUB-OFF-3001`。
- M Listing：申请、批准并上架；V 与 M 均可见同一债权发布。
- V Alice：`alice.debt@example.test`，订单 `W16QRX`，2,000 Token / 200,000 U，付款、配售、登记、交付均完成。
- M Carol：`carol.debt@example.test`，订单 `S2RS2Z`，2,000 Token / 200,000 U，付款、配售、登记、交付均完成。
- 首期利息：Actual/365 Fixed，400,000 U × 12% × 31/365 = 4,076.712329 U；两名持有人各 2,038.356164/165 U。`DST-1001` 已确认、已备付；V/M Claim 均完成，Alice 经 Unknown 查询后支付成功，重复点击未产生第二请求。

## 未完成/阻断

剩余月息尚未逐笔支付；到期本金批次 `DST-1013` 已按 `DSC-OFF-3001` 与到期快照 `HSP-3003` 正式确认，分配为两名持有人各 200,000 U，但尚未支付。系统按规则阻止在未结清利息前完成清偿。生产支付、法定登记、链上 Mint 和真实 Claim 仍 NOT VERIFIED。
