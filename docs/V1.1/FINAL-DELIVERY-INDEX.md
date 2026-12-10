# RWA SaaS V1.1 最终候选交付索引

版本：2026-12-06（2026-12-11 资金规则补充）。先读[统一工程交接入口](../ENGINEERING-HANDOVER/README.md)、[S08 三端使用手册索引](S08/USER-MANUALS-INDEX.md)和[认购资金托管与自动收款 DEC](../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md)，再按角色进入下列文件。正式分支为 `release/v1.1-engineering-handover-20261206`，历史 PR 状态不在本任务修改。

| 读者 | 文件或 PR | 用途 |
| --- | --- | --- |
| Issuer 工程师 | [PR #22](https://github.com/mirrorshang/rwa-saas-platform/pull/22)、[V1.1 增量交接](ISSUER-V1.1-ENGINEERING-HANDOFF.md)、[V1.0→V1.1 升级清单](V1.0-TO-V1.1-ENGINEERING-UPGRADE-CHECKLIST.md) | 从 `feat/v1.1-issuer-investment-disclosure-and-spv` 拉取当前 Issuer UI，核对变化、兼容、服务替换点和未决。 |
| Issuer 产品/测试 | [V1.0 原手册](../Issuer%20SaaS%20V1.0%20全流程操作手册.md)、[V1.1 操作增量](V1.1-OPERATION-GUIDE.md)、[测试控制台指南](V1.1-TEST-CONSOLE-GUIDE.md) | 按原业务步骤操作，使用隔离本机控制台准备虚构数据及外部结果。 |
| V/M 工程师和产品 | [PR #23](https://github.com/mirrorshang/rwa-saas-platform/pull/23)、[完整投资者使用手册](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-vm-investment-disclosure-and-spv/docs/INVESTOR-PLATFORMS/V-M-V1.1-USER-MANUAL.md)、[开发 PRD](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-vm-investment-disclosure-and-spv/docs/INVESTOR-PLATFORMS/V-M-V1.1-DEVELOPER-PRD.md) | 从 `feat/v1.1-vm-investment-disclosure-and-spv` 拉取 V/M UI，逐页理解账户、认购、订单、持仓和收益。 |
| 三端实际页面 | [S08 三端手册索引](S08/USER-MANUALS-INDEX.md) | 以当前正式分支源码、S07 截图和能力边界为准。 |
| 跨端与验收 | [页面与证据矩阵](S00-S07-PAGE-ACCEPTANCE-MATRIX.md)、[同源 Claim 本机候选流程](JOINT-CLAIM-LOCAL-FLOW-CANDIDATE.md)、[业务泳道图](V1.1-JOINT-BUSINESS-FLOW.md)、[执行日志](FINAL-PRODUCT-DELIVERY-EXECUTION-LOG.md)、[住宅运行证据](evidence/joint-dubai-20261130/run-log.json)、[债权运行证据](evidence/joint-debt-20261130/run-log.json) | 区分已实测页面与待验页面，追踪同源披露、M Listing、双订单、持有人、收益和本金；住宅和债权首期利息/本金 Claim 有跨端浏览器证据。 |
| P 总管理后台 | [现有 UI-Ready 索引](../PLATFORM-ADMIN/README.md)、[完整性审计](../Platform%20Admin%20V1.0%20产品设计完整性审计报告.md) | P01～P18 文档级 UI/Mock 开发依据；没有 P 前端应用。 |
| 未来版本 | [Docs-only PR #24](https://github.com/mirrorshang/rwa-saas-platform/pull/24)、[42 项历史 ID 对照](https://github.com/mirrorshang/rwa-saas-platform/blob/codex/v11-final-product-docs-20261130/docs/V1.5/V1.0-V1.1-V1.5-REQUIREMENT-RECONCILIATION.md) | V1.5 剩余产品/UI 与生产服务依赖分离；不提前实施 V2 功能。 |

Issuer V1.1 原 PRD 与契约索引见[本目录 README](README.md)：`V1.1-PRD-DELTA.md`、`V1.1-DATA-SCHEMA-DIFF.md`、`V1.1-API-DIFF.md`、`V1.1-OPENAPI.yaml`、`V1.0-TO-V1.1-MIGRATION.md`、`V1.1-CHANGELOG.md`、`V1.1-UI-CHANGE-MATRIX.md`、`V1.1-PUBLIC-FIELD-MAPPING.md` 和 `V1.1-ACCEPTANCE.md`。候选契约不能视为生产接口已部署。
