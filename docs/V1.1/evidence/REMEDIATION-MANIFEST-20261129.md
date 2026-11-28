# Issuer V1.1 本轮浏览器证据清单

执行环境：本地 Vite + headless Chrome，Sandbox Mock；产品依据 PR #21 `630fa4b99c6b14aca430c4d3ea7b1c19d6f94981`。代码版本 `a6c8b9a3566923a84347038cdbbba341f9921f81`；此前证据与交接文档 Commit `135a097d0a6c1d98a2a4f2cfd26e85d98aca52a5`。下列时间为各次 `run-log.json` 的实际写入时间（UTC；北京时间加 8 小时）。

| 目录 | 路径 | 页面记录 | 日志写入时间 UTC | 结果 |
| --- | --- | ---: | --- | --- |
| `issuer-remediation-residential-debt-20261129/` | 非 SPV 住宅及债权，Ready→确认→Sandbox 发布→DTO | 20 | 2026-11-28 19:23:03 | PASS |
| `issuer-remediation-spv-20261129/` | SPV 收益参与权发布→DTO | 3 | 2026-11-28 19:10:15 | PASS |
| `issuer-remediation-spv-debt-20261129/` | SPV 债权发布→DTO | 3 | 2026-11-28 19:11:49 | PASS |
| `issuer-remediation-20261129/` | 正区间 4%–6% 发布→DTO，三档预览 | 15 | 2026-11-28 19:08:22 | PASS |
| `issuer-remediation-zero-20261129/` | 0% 预期发布→DTO，三档预览 | 15 | 2026-11-28 19:28:21 | PASS |
| `issuer-remediation-negative-20261129/` | 负区间发布→DTO，三档预览 | 15 | 2026-11-28 19:28:53 | PASS |
| `issuer-remediation-templates-20261129/` | 六模板中的非闭环草稿与守卫 | 13 | 2026-11-28 19:12:35 | PASS（配置） |

合计 **84** 个页面记录。七份最终 `run-log.json` 的 `log` 无错误，`pages[*].consoleErrors` 全为空，横向溢出全为 0。每个页面记录含 URL、截图路径、页面摘要、Console 与溢出值；截图均为本轮新拍摄。发布目录另有原样导出的 JSON。Issuer 自动化测试 58/58、TypeScript、Vite build、OpenAPI 75/77 路径与 781 引用校验均通过。真实后端、正式文件与生产金融服务 **NOT VERIFIED**。
