# S10 文档文件清单

## 1. 本轮新增

| 文件 | 用途 |
|---|---|
| `docs/S10/README.md` | S10 入口和权威来源 |
| `docs/S10/S10-FINAL-DELIVERY-REPORT.md` | 最终交付、验证和边界 |
| `docs/S10/VERSION-ROADMAP-MATRIX.md` | V1.0/V1.1/V1.5/V2.0 版本矩阵 |
| `docs/S10/V1.1-INCREMENTAL-FEATURE-INVENTORY.md` | V1.1 实现状态盘点 |
| `docs/S10/V1.5-REQUIREMENTS-INDEX.md` | V1.5 需求范围和 42 项分类 |
| `docs/S10/V2.0-ROADMAP-AND-CANDIDATES.md` | V2 候选池和路线图分层 |
| `docs/S10/DECISION-TRACEABILITY.md` | DEC/SCOPE/PRD 追溯 |
| `docs/S10/V1.5-V2.0-DEVELOPMENT-PLAN.md` | 分阶段开发计划 |
| `docs/S10/CROSS-PRODUCT-DECISIONS.md` | 跨产品待确认事项 |
| `docs/S10/DOCUMENT-INVENTORY.md` | 文件清单 |

本文件仍是 S10 的版本规划清单；全仓库文件分类和三端手册交付分别以 [仓库清理盘点](../REPOSITORY-CLEANUP/REPOSITORY-FILE-INVENTORY.md) 和 [S08 三端手册索引](../V1.1/S08/USER-MANUALS-INDEX.md) 为准。

## 2. 复用的现有核心文件

| 文件 | 状态 |
|---|---|
| `docs/V1.5/README.md` | 保留，作为 V1.5 当前权威入口 |
| `docs/V1.5/V1.5-REMAINING-SCOPE-PRD.md` | 保留，作为 V1.5 实施范围 |
| `docs/V1.5/V1.0-V1.1-V1.5-REQUIREMENT-RECONCILIATION.md` | 保留，作为 42 项 ID 追溯 |
| `docs/V1.5/V1.5-REQUIREMENTS-AND-ACCEPTANCE.md` | 保留，作为历史原始清单 |
| `docs/V2/V2-UNIFIED-REQUIREMENTS-POOL.md` | 保留，作为 47 项候选池 |
| `docs/PLATFORM-ADMIN/README.md` | 保留，作为 P-01～P-18 UI-Ready 索引 |
| S08 分支 `codex/s08-engineering-handover` | 不在本分支改写；作为 V1.1 工程交接依据 |

## 3. 文件治理

- 本轮不删除旧文件，不重命名历史文件，不覆盖原始决策。
- 新文档只做索引、归类、版本解释和规划。
- 历史文件中的外部 GitHub 链接保留，不把远端 PR 状态当成本地实现证据。
- 任何未来变更应新增版本或 DEC/ADR，避免修改已冻结历史记录。
