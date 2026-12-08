# S06-C 投后资金操作入口矩阵

审计/修复基线：S06-B `984af912d304be5e38724a3e17bbf5c21b3a9bd2`。当前分支：`codex/s06c-unified-distribution-safety`。

| 业务入口 | 住宅 | 债权利息/本金 | 统一校验 |
|---|---:|---:|---|
| 创建分配批次 | `createRentBatch` | `createDebtInterestBatch` / `createDebtPrincipalBatch` | Record Date、Offering、快照和权益明细 |
| 确认批次 | `confirmRentBatch` | `confirmDebtBatch` | 历史来源、明细、总额、版本 |
| Claim 备付 | `fundClaimBatch` | `fundClaimBatch` + `debtBatchError` | 快照、资金状态、已有支付 |
| 原 Claim 请求 | `recordClaimRequest` | 同左 | 原持有人、原金额、原 request |
| Claim 结果 | `recordClaimOutcome` | 同左 | paid/failed/Unknown 原请求和支付幂等 |
| 直接支付 | `payMockDistributionLine` | push 债权支付 | 金额、重复支付、Unknown 原意图 |
| Token 处置 | `disposeDebtTokens` | 债权专用 | 清偿状态和实际余额；由既有 S06-B 门禁覆盖 |

统一历史校验实现为 `apps/issuer/src/holderHistory.ts` 的 `distributionHistoryError`，由 `apps/issuer/src/issuerModule04.ts` 所有住宅资金写入口调用。债权入口继续使用 `debtBatchError`，其内部调用 `verifyHolderSnapshot` 和固定本金分母校验。

每个入口均在状态写入前返回 `changed: false`；错误状态不会先写入再回滚。
