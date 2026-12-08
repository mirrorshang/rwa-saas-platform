# S06-B 住宅回归审计

## 结论

**正式页面功能回归：PASS；共享资金安全回归：FAIL；整体：PARTIAL。**

住宅与债权共用 `createHolderSnapshot`、Issuer 分配批次和 Claim/支付入口，不能仅沿用历史 V/M 92/92 结论。审计在当前 Issuer HEAD `984af91` 与独立 V/M 构建上，用正式页面操作完成了住宅前置账本、双持有人、`DST-1001` 租金批次和 V/M Claim。

证据：`evidence/residential-browser-result.json`，状态为 `PASS`，断言 7 项：

- 两个正式完成订单、两个持有人；
- 历史住宅批次总额 `2,000 U`，两项各 `1,000 U`；
- V Unknown 后页面显示待核实并阻断再次领取；
- V paid 重载后仍已支付且无领取按钮；
- M processing 阻断再次领取；
- M paid 重载后仍已支付且无领取按钮；
- 两笔唯一付款、两笔收入、总额 `2,000 U`，Issuer 重载不重复。

操作由正式 V/M/Issuer 页面发起，测试控制台仅导入发行后前置状态并注入 Sandbox 外部结果。该回归未重做住宅 KYB、资产创建和发行全流程，符合本轮范围。

## 安全回归失败

同一独立账本随后运行 `evidence/residential-snapshot-probe.mjs`：缺少 Mint 历史和篡改 Record Date 权益均被 `verifyHolderSnapshot` 拒绝，但住宅 Claim 仍可完成备付、请求及 paid。功能页面的正确样本通过，不能证明异常历史下的资金门禁通过。

因此住宅收益分配、V/M Claim、领取状态及重复领取保护有正向回归证据，但住宅历史依据的 fail-closed 资金安全没有通过。

## 业务分级

住宅页面闭环属于 V1.1 基本业务闭环，判定 PARTIAL；缺史/篡改快照支付属于 V1.1 必须具备的资金安全，判定 FAIL；真实 Provider、真实链上销毁和生产并发为 NOT VERIFIED。
