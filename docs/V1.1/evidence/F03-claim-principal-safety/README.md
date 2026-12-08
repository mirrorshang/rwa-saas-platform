# F03 Claim 与本金安全 · 浏览器 Mock 证据

源码 SHA `1d3710c07892c1b1630b62a950c0749fe255cfe2`；执行时间 2026-11-29 13:41～13:42（北京时间；日志为 UTC）。隔离 Mock 账户 `f03.audit@example.test`、M 渠道债权持仓 `f03-order`；事件 `f03-income-a`、`f03-income-b`、`f03-principal`。浏览器实际点击演示控件，截图和逐步 URL、状态、请求号、金额、console 记录在 `run-log.json`。

| 用例 | 前后值 | 结论 |
| --- | --- | --- |
| A 双击 Claim | `f03-income-a`：claimable → processing；只产生一个请求号 | PASS |
| B/F 异常持仓和失败 Claim | `reorg` 时 `f03-income-b` 保持 claimable、无请求号；持仓 1、已付收益 0 | PASS |
| C 缺本金依据 | `f03-principal` 保持 confirmed，已偿本金 0 | PASS |
| D 重复已付 | 显式 Mock 本金 100.00 U；首次支付 50.00 U，重复操作后已偿/剩余仍为 50.00/50.00 U | PASS |
| E 分列汇总 | 已付收益 10.00 U、已偿本金 50.00 U，投资者页分别显示 | PASS |

以上均为本机 Mock，不表示真实 Claim、资金到账或法定本金已确认；生产行为 **NOT VERIFIED**。
