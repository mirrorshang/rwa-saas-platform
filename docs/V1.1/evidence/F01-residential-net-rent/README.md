# F01 住宅净租金 · Issuer 证据

- 源码 SHA：`d04352fed0e2ce61b4cc8bd60f28c9f7c3a8d421`；执行时间：2026-11-29 13:31～13:32（北京时间；日志为 UTC）。
- Mock 数据：Dubai Residential Test Property；`netRentCny=8500` 人民币、`netRentPeriod=2026-11`、`netRentCheckedAt=2026-11-28`、已出租。用户示例 AED 8,500 与现有模型币种不同，本轮按模型录入人民币 Mock 值，未换算。
- 操作：Chrome 创建资产、保存及资料检查、重进、配置权益与 Offering、Sandbox 发布、导出 DTO。截图按 01～14 的操作顺序命名；每页 URL、console、状态在 `run-log.json`。
- 结果：Issuer **PASS**；`published-offering-v1.1.json` 中三项字段与浏览器保存值一致。V 页面证据见 PR #23 同名目录；M 为 **BLOCKED**。
- DTO SHA-256：`895fa803f79f79dcbed3606d5ab5e8a1dd61fb66aa5338a1d39c06d40371efca`。真实租约、资金及法定收益 **NOT VERIFIED**。
