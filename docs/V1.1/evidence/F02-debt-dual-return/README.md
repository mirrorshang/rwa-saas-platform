# F02 债权双回报 · Issuer 证据

- 源码 SHA：`d04352fed0e2ce61b4cc8bd60f28c9f7c3a8d421`；执行时间：2026-11-29 13:31～13:32（北京时间；日志为 UTC）。
- Mock 数据：Dubai Corporate Debt Test；底层资产与投资者权益固定年利率均为 12%；投资者权益 2026-12-01 至 2027-12-01，现有模型只提供每月付息、到期一次还本；发行方预期年化回报 8–10%。
- 操作：Chrome 保存资产及权益、重进核对、创建 Offering、Sandbox 发布并导出。截图 15～19；每页 URL、console、状态在 `run-log.json`。
- 结果：Issuer **PASS**；`published-debt-v1.1.json` 中 `right.contractFixedAnnualRatePercent=12`，`return.minPercent=8`、`maxPercent=10`，并保留测算与风险说明。V 端展示证据见 PR #23；M 为 **BLOCKED**。
- DTO SHA-256：`21ed7097c1c5b1d81d7277f74c58b405f603ea44b08f11720f89ea990210f5c0`。真实合同、资金及法定本金 **NOT VERIFIED**。
