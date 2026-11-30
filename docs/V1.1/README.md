# RWA SaaS V1.1 增量工程交接

> **工程师最短入口（2026-11-30）：**[Issuer V1.1 增量交接说明](ISSUER-V1.1-ENGINEERING-HANDOFF.md)列出新功能、代码分支、拉取位置、验证结果和生产依赖；V1.0 全流程手册继续沿用。投资者端完整使用手册与 V1.1 开发 PRD 位于独立 [PR #23](https://github.com/mirrorshang/rwa-saas-platform/pull/23) 的 `docs/INVESTOR-PLATFORMS/`；两个 Draft PR 尚未合并。

## 2026-11-30 FINAL-FIX 入口

请先读 [FINAL-FIX 联合验收](V1.1-FINAL-FIX-ACCEPTANCE.md)：原币住宅字段、SPV 多角色及独立 F03-F Mock 失败场景已复验；M Listing 实际展示仍 BLOCKED。两条 PR 保持 Draft/Open/Unmerged，V1.1 未正式发布。以下 2026-11-29 记录保留为历史基线。

## 2026-11-29 最终证据补录入口

先读 [F01～F04 最终证据补录](V1.1-FINAL-EVIDENCE-SUPPLEMENT-20261129.md)：Issuer/V 的 F01/F02 与本地 Mock F03 已实证，M Listing 展示 BLOCKED；两条 PR 仍为 Draft/Open/Unmerged，V1.1 尚未正式交付。PR #22 保存 Issuer DTO/截图，PR #23 保存 V/M 与 F03 浏览器证据。全站模拟用户测试和平台用户操作手册属于下一阶段。

## 2026-11-29 最终定向修复补充

本轮已验证源码 Commit：Issuer a6c8b9a3566923a84347038cdbbba341f9921f81；V/M 8688e7f22b21f533b71b71db3410d01ef19c2de3。后续证据和文档 Commit 不改变这两个源码 SHA。

本轮入口：见 [2026-11-29 最终定向修复记录](V1.1-FINAL-REMEDIATION-20261129.md)。Issuer / V/M 已验证代码 Commit 分别为 `a6c8b9a3566923a84347038cdbbba341f9921f81` / `8688e7f22b21f533b71b71db3410d01ef19c2de3`；真实后端和生产迁移仍 NOT VERIFIED。

状态：**前端候选实现；后端、数据库和生产金融服务 NOT VERIFIED**。本目录是工程师阅读 V1.1 增量的入口，不替代冻结的 [V1.0 Backend Developer PRD](../V1.0/V1.0-BACKEND-DEVELOPER-PRD.md) 与 [V1.0 OpenAPI](../V1.0/openapi.yaml)。产品依据为 PR #21（`630fa4b99c6b14aca430c4d3ea7b1c19d6f94981`）中的 R01–R06 决议、联合 PRD 和整改计划。

## 基线与边界

- Issuer 候选分支：`feat/v1.1-issuer-investment-disclosure-and-spv`，起点 `48e3e0b65b125d301975f7f25c3bb4c9321977d5`（`release/v1-engineering-handover-20261116`）。
- V/M 候选分支：`feat/v1.1-vm-investment-disclosure-and-spv`，起点 `052eb0416898346cd1b94d28b87f1cdea1924809`（PR #20）。
- 最终定向整改在现有 PR #22（起始 HEAD `27c1b25`）与 PR #23（起始 HEAD `8102fa0`）增量完成，均保持 Draft/Open/Unmerged；最终判定与新浏览器证据见[联合验收](V1.1-ACCEPTANCE.md)。
- 两端均为本地 Mock 候选。V1.0 发布分支、PR #17–#21 和冻结文档不被改写。Issuer 当前 `localStorage` v4 不是生产主账；没有真实支付、钱包、KYC、登记、签署、合约或 Claim 后端。
- 可供发行确认的原有闭环仅住宅收益参与和单笔企业借款债权。其余四类可记录资料与公开字段，不能因此宣称已可认购。

## 阅读顺序

1. [变更清单](V1.1-CHANGELOG.md)和[PRD 增量](V1.1-PRD-DELTA.md)。
2. [数据结构差异](V1.1-DATA-SCHEMA-DIFF.md)、[API 差异](V1.1-API-DIFF.md)、[完整候选 OpenAPI](V1.1-OPENAPI.yaml)。
3. [升级迁移方案](V1.0-TO-V1.1-MIGRATION.md)、[页面矩阵](V1.1-UI-CHANGE-MATRIX.md)、[六类资产字段映射](V1.1-PUBLIC-FIELD-MAPPING.md)。
4. [验收与限制](V1.1-ACCEPTANCE.md)和[操作手册增量](V1.1-OPERATION-GUIDE.md)。

`node docs/V1.1/generate-openapi.mjs` 从原始 V1.0 规范重新生成 1.1 候选规范；`node docs/V1.1/validate-openapi.mjs` 检查旧路径、引用与新增权限契约。**这些命令不部署接口。**

## 工程师需先确认

真实后端仓库、分支、Commit、数据库 DDL、已实现接口、文件服务和各模块进度当前均 **NOT VERIFIED**。以实际系统核对本目录的候选字段和路径后，再决定迁移、回填与上线顺序。未取得这些证据前，不能宣称生产联调完成。
