# S06-C 负向案例结果

测试文件：`apps/issuer/src/s06cSafety.test.mjs`。

| 案例 | 覆盖入口 | 结果 |
|---|---|---|
| 删除关键 Mint/交付历史 | 确认、备付、Claim 结果、直接支付 | PASS：全部 `changed=false` |
| 篡改 Record Date 快照权益 | 确认、备付、Claim 结果、直接支付 | PASS：全部 `changed=false` |
| 合法住宅 Claim | 创建、确认、备付、原请求、paid、重复 paid | PASS：一次支付，重复结果被拒绝 |
| 债权部分转让本金 | S06-B 安全测试 | PASS |
| 债权 12 期 Actual/365 | S06-B 安全测试与历史账本 | PASS |

独立探针和浏览器证据写入 `docs/V1.1/S06-C/evidence/S06-C/`。测试不通过时状态对象不会生成新的付款或收入记录。
