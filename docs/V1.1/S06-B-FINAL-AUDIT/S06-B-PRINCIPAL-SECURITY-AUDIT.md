# S06-B 本金分配安全审计

审计基线：`984af912d304be5e38724a3e17bbf5c21b3a9bd2`。本报告只读，未修改业务源码或原始材料。

## 结论

**债权本金路径：PASS。住宅共享支付安全：FAIL。整体 P1-01：PARTIAL。**

债权路径以已确认 Offering 的法律本金、Token 映射和冻结版本作为依据，见 `apps/issuer/src/debtEntitlements.ts:6`、`:24-40`。`debtItems` 使用固定总本金分母，以微 U `BigInt` 计算并把尾差分配给确定性最大权益持有人；`debtBatchError` 在确认、备付、Claim 请求、结果和 push 支付入口复核批次、快照、明细、已有支付和重复义务，见 `apps/issuer/src/debtEntitlements.ts:43-63`。

独立安全测试实际通过 12/12；完整 Issuer 测试 89/89。现有反例证明原始本金 `400,000 U`、部分发行/持有权益 `200,000 U` 时不会按认购价或实时持仓放大，部分转让后两方各 `200,000 U`，重复支付被拒绝，金额合计不超过授权本金。测试脚本位于 `apps/issuer/src/s06bSafety.test.mjs`。

原始债权账本也通过逐期对账：`DST-1013` 本金总额 `400,000 U`，`DPA-3025` 与 `DPA-3026` 各 `200,000 U`，仅一次支付，清偿后剩余本金为 0。

## 阻断发现

住宅收益批次使用共享 Claim/支付入口，但入口只调用 `debtBatchError`；该函数对非债权事件直接返回 `undefined`，见 `apps/issuer/src/debtEntitlements.ts:43`。住宅 `createRentBatch`、`confirmRentBatch`、`fundClaimBatch`、`recordClaimRequest`、`recordClaimOutcome` 位于 `apps/issuer/src/issuerModule04.ts:72-181`，没有对住宅批次重新执行 `verifyHolderSnapshot`。

独立住宅账本浏览器回归后，内存探针 `evidence/residential-snapshot-probe-result.json` 在当前 HEAD 实测：

- 删除两名持有人的 Mint 历史后，`verifyHolderSnapshot` 拒绝（缺少最终交付历史），但住宅租金批次、备付、Claim 请求和 `paid` 仍全部 `changed=true`，写入 `DPA-3001`、`INC-3001`，支付 `1,000 U`。
- 将快照权益篡改为 `150,000/50,000` 后，`verifyHolderSnapshot` 拒绝，但批次仍按篡改快照分配并支付 `1,500 U` 给第一持有人；`validateIssuerState` 仍为空。

这满足用户要求的“缺少历史事件时拒绝基于不可靠快照支付”反例，属于 V1.1 基本资金安全缺陷，不能延期到 V1.5/V2.0。

## 边界

并发竞争、真实 Provider 幂等和链上最终结算未验证；当前支付记录明确为 `environment: Sandbox`。该缺口不能抵消上述顺序调用即可复现的住宅安全失败。
