# 历史决策追溯

## 1. 追溯原则

S10 只建立索引和版本解释，不覆盖历史 DEC、SCOPE、ADR、Master PRD 或原始验收报告。发生冲突时保留原文，并在本目录记录需要产品负责人重新确认的影响。

## 2. 决策链

| 主题 | 主要历史来源 | S10 使用方式 |
|---|---|---|
| V1 发布和冻结 | `decisions/DEC-012-release-versioning-replaces-priority-as-delivery-commitment.md`、`DEC-013-cr01-10-v1-complete-loop-and-release-directions-approved.md` | 确认 V1.0 Frozen 和版本优先于临时优先级 |
| 193 项原始功能归属 | `decisions/DEC-017-step03-r01-06-approved-193-release-assignments.md` | 保留原始 ID、原始版本和产品责任 |
| V1 核心业务 | `DEC-018` 至 `DEC-027` 及 SCOPE-059-062、SCOPE-078-085 | 作为 V1.0/V1.1 规则和生产准入依据 |
| 资产/权益/文件 | `SCOPE-160-167-batch02-asset-instrument-documents-review.md` | 约束 V1.5 模板、文件、版本和 Ready |
| Project/Offering/发布 | `SCOPE-168-175-batch03-project-offering-rules-principles.md` | 约束 Offering、发布和条款快照 |
| 投资、支付、登记 | `SCOPE-176-185-batch04-investor-payments-registration-principles.md` | 约束订单、支付、配售和登记边界 |
| Token/外部执行 | `SCOPE-186-193-batch05-token-contracts-external-execution-principles.md` | 约束钱包、Token、外部执行和授权 |
| 异常、通知、审计 | `SCOPE-194-205-batch06-lifecycle-exceptions-notifications-audit-reports-principles.md` | 约束异常、通知、审计和报表 |
| V1.1 增量 | `docs/V1.1/V1.1-PRD-DELTA.md`、S07/S08 交接资料 | 说明已形成的前端增量和生产未验证边界 |
| V1.5 复核 | `docs/V1.5/V1.0-V1.1-V1.5-REQUIREMENT-RECONCILIATION.md` | 追溯 42 项 ID，区分剩余前端、服务依赖和产品确认 |
| V2 候选 | `docs/V2/V2-UNIFIED-REQUIREMENTS-POOL.md`、`DEC-011`、`DEC-045`、`DEC-056` | 保留 47 项原始候选和 V2/V3/TBD 归属 |
| P 端 | `docs/PLATFORM-ADMIN/README.md` 及 P-01～P-18 PRD | 只作为 UI-Ready 产品规格，不写成已开发 |

## 3. 追溯结论

- `DEC-017` 是原始 193 项功能分配的版本锚点；后续文件补充解释，不自动改变原始版本。
- V1.5 42 项复核表中的“当前状态”是复核结果，不是新产品批准。
- V2 47 项统一池解决历史 ID 分散问题，但不等于 47 项全部进入 V2.0。
- S06 历史总评 `PARTIAL`、S07/S08 原始验收结论和生产 `NOT VERIFIED` 边界保持不变。
