# V/M V1.1 本轮浏览器证据清单

执行环境：本地 Vite + headless Chrome，Sandbox Mock；产品依据 PR #21 `630fa4b99c6b14aca430c4d3ea7b1c19d6f94981`。V/M 代码版本 `8688e7f22b21f533b71b71db3410d01ef19c2de3`；此前七份 DTO、证据与验收 Commit `e4d8d6f4641114e117a516e3b2f6fbe94d76b607`。Issuer DTO 的每份来源 SHA-256 见 [导入日志](vm-remediation-20261129/import-log.json)。

| 目录 | 路径 | 页面记录 | 日志写入时间 UTC | 结果 |
| --- | --- | ---: | --- | --- |
| `vm-remediation-20261129/` | V/M 同源详情、SPV 债权双利率语义、文件与 M 门禁 | 13 | 2026-11-28 19:29:45 | PASS |
| `vm-remediation-full-20261129/` | 正/零/负、文件示例与下载、历史文件、Listing 六状态、PC 三档 | 36 | 2026-11-28 19:30:01 | PASS |

合计 **49** 个页面记录。最终两份 `run-log.json` 的 `log` 无错误，`pages[*].consoleErrors` 全为空，横向溢出全为 0；每页含 URL、截图路径、页面摘要、Console 与溢出值。V/M 自动化测试 73/73、TypeScript、Vite build 通过。真实 Claim 交易、正式文件服务、P 审批与生产金融主账 **NOT VERIFIED**。
