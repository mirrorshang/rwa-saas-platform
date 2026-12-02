# S01-A P1 专项修复验收（Issuer，2026-12-02）

## 基线与保护

- 修复工作树：`.worktrees/s01a-issuer`，分支 `codex/s01a-issuer-p1`，代码与证据提交 `813a8c194f6f883c4d0b8df11a79d239dcf01cca`。
- PR #22 审计 HEAD 为 `47ed1aeee29ac3a42ada8109445e0100dbf00452`。本地父提交 `b5a67656c7806d9ea977f6dcc9ad2be603b5ab1d` 的文件树曾与该远端提交核对相同；本轮 Git HTTPS 无法取得远端 commit 对象，精确对象一致性 NOT VERIFIED。
- 原 S02 工作树 `.worktrees/v11-issuer` 的未提交 `apps/issuer/src/App.tsx` 未修改；修复未进入原 PR 分支。PR #21、V1.0 冻结基线未修改。

## P1-01：法律主体跨字段

批准的产品决策：无 SPV 时，权益法律发行主体引用发行企业；有 SPV 时按明确的「权益发行主体」与「收益责任主体／偿付主体」角色分别校验，关联文本须存在。未批准的法律关系没有推断。

- 修复 `validate-published-dto.mjs`、`validate-openapi.mjs`：缺失、空值、未知或错配法律主体均给出字段级错误；真实双角色 SPV DTO 的权益发行与收益责任分别核对，不放宽约束。
- `validate-published-dto.test.mjs` 使用已提交的住宅、债权及真实双角色 SPV DTO；正确样本、错误发行主体、错误责任主体、缺失主体及关联字段反例均覆盖。
- `node --test docs/V1.1/validate-published-dto.test.mjs`：退出 0，4/4；[日志](evidence/S01-A-20261202/issuer-dto-tests.log)。
- `node docs/V1.1/validate-openapi.mjs`：退出 0，原 75 路径、候选 77 路径、784 引用、5 份实际 DTO；[日志](evidence/S01-A-20261202/issuer-openapi.log)。

## 工程复核与限制

| 命令（从 apps/issuer 执行，另注明） | 退出码 | 结果 |
| --- | ---: | --- |
| `node --test <src 下全部 *.test.mjs>` | 1 | 73/74；旧 `issuerPage.test.mjs:67` 在非本机且无 `?test=1` 的页面寻找演示控制台按钮，断言失败。[原始日志](evidence/S01-A-20261202/issuer-tests.log) |
| `node --test docs/V1.1/validate-published-dto.test.mjs`（仓库根目录） | 0 | 4/4 |
| `node docs/V1.1/validate-openapi.mjs`（仓库根目录） | 0 | 75/77、784 引用、5 DTO |
| `tsc --noEmit` | 0 | [日志](evidence/S01-A-20261202/issuer-typecheck.log) |
| `vite build --outDir .worktrees/s01a-build-issuer-20261202` | 0 | 构建产物位于独立目录。[日志](evidence/S01-A-20261202/issuer-build.log) |

**状态：P1-01 代码修复与定向证据 PASS；Issuer 全部源码测试 PARTIAL。** 页面测试过时问题与本轮 DTO 修改无关，保留失败原样。原生产接口、法律授权主体真实性和历史数据迁移均 NOT VERIFIED。不得把本轮本机 DTO 验证解释为生产法律确认。

