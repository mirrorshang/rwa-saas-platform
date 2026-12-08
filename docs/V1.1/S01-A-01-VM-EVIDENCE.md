# S01-A-01 V/M 证据索引（2026-12-02）

基线 HEAD `3757deed239a75383d1606cf88ede342b92ee1f2`；代码修复提交 `7783169ccc0e56d6669f50446413e44b8ae9e768`。本轮未修改业务源码或测试，未提交、推送、修改 PR 或合并。

## 重新执行的工程验证

从 `apps/investor-portal` 使用已有依赖执行：

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `node --test src/*.test.mjs` | 0 | 86/86；[日志](evidence/S01-A-01-20261202/vm-tests.log) |
| `tsc --noEmit` | 0 | PASS；[日志](evidence/S01-A-01-20261202/vm-typecheck.log) |
| `vite build --outDir <外部目录>` | 0 | PASS；[日志](evidence/S01-A-01-20261202/vm-build.log) |

实际完整构建命令见 [命令清单](evidence/S01-A-01-20261202/commands.json)，产物在工作树外 `.worktrees/s01a-01-build-vm-20261202`。

## 原 S01-A Chrome 证据（本轮未重新运行）

对应代码提交 `7783169ccc0e56d6669f50446413e44b8ae9e768`；Chrome 1440×1000，3 条路由，Console Error 0：

- [机器结果](evidence/S01-A-20261202/browser-result.json)及[日志](evidence/S01-A-20261202/vm-browser.log)。
- [已发布文件缺服务](evidence/S01-A-20261202/01-published-file-unavailable.png)：无下载入口。
- [旧示例无发布来源](evidence/S01-A-20261202/02-unpublished-example-unavailable.png)：无核验和下载入口。
- [历史 SPV 隔离](evidence/S01-A-20261202/03-dto-browser-route.png)：拒绝错误角色关系，保留其他有效项目。真实双角色 DTO 浏览器正反例见机器结果。

## 不得改为 PASS 的边界

- 内置第 3、4 条单角色 SPV 发布记录继续隔离；恢复公开前须产品/法律确认后新发布，**BLOCKED**。
- 真实授权文件服务、文件原件和真实浏览器授权下载正例 **NOT VERIFIED**；自动化授权正例使用模拟响应。
- 生产资金、钱包、身份、法律签署及法定登记服务 **NOT VERIFIED**。
- 不自定 AED→U 生产换算、法定本金映射或 Claim 失败重试。

完整跨端交接报告在 Issuer 修复工作树 `docs/V1.1/S01-A-01-FINAL-HANDOFF.md`。Issuer 旧页面测试仍为 73/74，整个 S01-A-01 未达到完整收口条件；不能用本端 86/86 代替跨端完成声明。
