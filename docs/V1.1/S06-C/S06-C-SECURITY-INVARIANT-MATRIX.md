# S06-C 安全不变量矩阵

| 不变量 | 住宅 | 债权 | 验证 |
|---|---|---|---|
| Record Date 快照来源可重建 | 统一门禁 | `debtBatchError` | 缺 Mint 反例拒绝 |
| 快照权益与批次基数一致 | 统一门禁 | `debtItems` | 篡改权益反例拒绝 |
| 批次明细合计等于总额 | 微 U 合计 | 固定本金分母 | 单元测试通过 |
| 已支付金额不重复 | 支付记录扫描 | 原有债权门禁 | 重复支付测试通过 |
| Unknown 只查询原意图 | Claim 原 request | Claim 原 request | 住宅 Chrome 正向通过 |
| 后续事件不覆盖历史快照 | `verifyHolderSnapshot` | 同左 | S06-B 历史测试通过 |
| 缺少历史事件 fail closed | 统一门禁 | 原有门禁 | S06-C 两个反例通过 |
| 生产 Provider/链上结果 | 未验证 | 未验证 | 仅 Sandbox |

资金安全不变量属于 V1.1 必须项；不能降级为 V1.5 体验或 V2.0 复杂业务。
