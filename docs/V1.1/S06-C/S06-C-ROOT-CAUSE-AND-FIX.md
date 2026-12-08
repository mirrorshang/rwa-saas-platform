# S06-C 根因与修复

## 根因

S06-B 已实现 `verifyHolderSnapshot` 和债权专用 `debtBatchError`，但 `debtBatchError` 对住宅事件直接返回空结果。住宅 `createRentBatch`、`confirmRentBatch`、`fundClaimBatch`、`recordClaimRequest`、`recordClaimOutcome`、`payMockDistributionLine` 因此只验证快照结构或批次金额，没有在资金写入前重建历史 Record Date。

## 修复

新增 `distributionHistoryError(state, batch)`：

- 定位批次引用的 Offering、Record Date 快照；
- 对有源业务记录的状态重跑 `verifyHolderSnapshot`；
- 校验快照行与批次持有人、投资者、权益基数、金额总额一致；
- 校验现有支付金额、支付记录 ID、同持有人重复终态；
- 任一检查失败即返回错误，不写状态。

住宅六个资金入口在任何状态写入前调用该统一门禁。债权入口保持既有 `debtBatchError`，未替换或削弱本金与利息校验。

为兼容旧测试控制台构造的无完整 Token 来源快照，校验仅在有可验证历史来源或版本化历史证据时执行；真实 S06-B 快照均含历史来源证据和 Token 数量。
