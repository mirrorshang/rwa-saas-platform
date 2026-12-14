## 当前Issuer基线（2026-12-14）

Issuer产品版本1.1，包/发布标识1.1.0。已验收候选6d757044d585d2aae0aea7869ddc4b6caf60645a，业务源码dc8173a46ae6f7bf9e7a6828a17ecf9fc47ccc89。本轮交付经独立累计PR进入个人main；实际合并/CI/标签回执见发布PR或本地最终报告，不能把候选当成main已合并。正式标签issuer-v1.1.0仅在main检查通过后冻结；组织main独立历史不得覆盖。下文release/v1.1-engineering-handover-20261206是历史交接基线，不再作为Issuer当前发布起点。

---

# 版本基线

## V1.0

V1.0 正式基线为远端 `release/v1-engineering-handover-20261116`，本轮核验到远端 HEAD `48e3e0b65b125d301975f7f25c3bb4c9321977d5`。V1.0 Frozen 文档和历史验收证据保留，Website 和 P 产品设计没有被本轮改写。

## V1.1

当前正式工程交付分支为 `release/v1.1-engineering-handover-20261206`。它从远端 V1.0 基线建立，并按 Git ancestry 普通合并：

- `codex/s07-issuer-ux-final`：包含 Issuer V1.1、S06 Issuer 修复和 Issuer S07 验收。
- `codex/s07-vm-ux-final`：包含 V/M V1.1、S06 V/M 修复和 V/M S07 验收。
- `codex/s08-engineering-handover`：15 份 S08 工程师文档。
- `codex/s10-version-documentation-final`：10 份 S10 版本与追溯文档。

S07 分支已经包含对应 V1.1 功能分支历史；未提交的功能工作树改动没有纳入本交付。

## V1.5

V1.5 以 `docs/V1.5/V1.5-REMAINING-SCOPE-PRD.md` 和 `docs/S10/V1.5-REQUIREMENTS-INDEX.md` 为规划依据。它是后续产品范围，不是当前开发承诺。

## V2.0

V2 以 `docs/V2/V2-UNIFIED-REQUIREMENTS-POOL.md` 和 `docs/S10/V2.0-ROADMAP-AND-CANDIDATES.md` 为候选依据。原始 V2.0、V3.0、TBD 归属保留，候选池不等于批准的 V2.0 开发范围。

## 继承规则

V1.1 继承 V1.0 冻结业务和文档基础，S06/S07 提供前端最终实现与验收资料，S08 提供服务端开发交接，S10 提供后续版本边界。任何生产能力都必须重新通过真实服务、权限、数据和安全验收。
