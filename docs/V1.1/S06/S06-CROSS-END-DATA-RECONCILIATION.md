# S06 三端字段与业务 ID 对账

| 对象/字段 | Issuer | V | M | 结论 |
|---|---|---|---|---|
| 住宅资产/企业 | Dubai Property A LLC（Sandbox）/住宅 | 同源展示 | 经过批准后展示 | PASS |
| 住宅 Offering | `OFF-3001` / `PUB-OFF-3001` | 同源 | 同源 | PASS |
| 住宅文件元数据 | 文件名、版本及授权状态 | 同源元数据 | 同源元数据 | PASS |
| 住宅订单 | `ORD-3001/3002` | 各自渠道订单 | 各自渠道订单 | PASS |
| 住宅持有人/Token | `HOL-3001/3002`，各100 | Alice/Carol各100 | 本人持仓 | PASS |
| 住宅收益/分配 | `HSP-3001`、`DST-1001` | 1,000 U可领取/已付 | 1,000 U可领取/已付 | PASS |
| 住宅 Claim | 原请求 ID 保持一致 | 本人状态 | 本人状态 | PASS |
| 债权资产 | `AST-DXB-DEBT-B-20261201` Ready | 未进入同源发布 | 未展示 | BLOCKED |
| 债权权益/Offering/Publication | 未生成 Ready/Offering | 无 | 无 | BLOCKED |
| 债权利息/本金 | 未创建事件 | 未展示 | 未展示 | NOT VERIFIED |

住宅金额语义保持 AED 净租金与 U 领取额分列；债权本金不得从认购金额推定。本矩阵不把历史债权演示数据当作本轮 S06 同源证据。
