# S06-A-DEBT-CROSS-PLATFORM-ACCEPTANCE

## 已完成

- Issuer：`AST-DXB-DEBT-B-20261201` → `INS-8c221178-38ef-4e9b-93ab-c6a0f3cb80f6-V1` → `OFF-3001` → `PUB-OFF-3001`。
- M Listing：申请、批准并上架；V 与 M 均可见同一债权发布。
- V Alice：`alice.debt@example.test`，订单 `W16QRX`，2,000 Token / 200,000 U，付款、配售、登记、交付均完成。
- M Carol：`carol.debt@example.test`，订单 `S2RS2Z`，2,000 Token / 200,000 U，付款、配售、登记、交付均完成。
- 首期利息：Actual/365 Fixed，400,000 U × 12% × 31/365 = 4,076.712329 U；两名持有人各 2,038.356164/165 U。`DST-1001` 已确认、已备付；V/M Claim 均完成，Alice 经 Unknown 查询后支付成功，重复点击未产生第二请求。

## 结果

12 期月息与到期本金均已在 Sandbox 控制台按原批次逐笔支付；Issuer 正式到期页显示原始本金 400,000 U、已偿还 400,000 U、剩余 0 U、名册 2 人已清偿、Token 2 笔已处置、清偿完成。生产支付、法定登记、链上 Mint 和真实 Claim 仍 NOT VERIFIED。

V/M 正式收益与本金页分别显示快照本金 200,000 U、已偿 200,000 U、剩余 0 U；截图 S06A-24、S06A-25。本金采用直接支付，未测试本金 Claim 方式。首期利息双端 Claim 已通过。
