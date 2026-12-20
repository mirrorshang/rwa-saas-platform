# Valnori V1.1 前端定稿版

2026-12-20，产品负责人确认四端品牌统一、历史资料展示、业务编号核对与登录辅助操作的调整。官网「企业登录」进入 Valnori Issuer，企业在「投资者门户」打开本企业网站（V）。官网「投资者平台」进入 Valnori Invest（M）。

[官网与四端展示规则](../WEBSITE/VALNORI-WEBSITE-V1.1.md) · [发行端 PRD](../PRODUCT/ISSUER-V1.1-FINAL-PRD.md) · [投资者端 PRD](../INVESTOR-PLATFORMS/V-M-V1.1-DEVELOPER-PRD.md)

## 2026-12-14 发行端单独验收记录

[唯一正式PRD](../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)，版本1.1/发布标识1.1.0，负责人已暂定前端人工验收通过。PRD内直接链接正式手册、字段/状态规范、工程交接、永久台账与发布索引。Website/V/M/P原成果保留，不纳入本次最终验收；V1.5/V2.0继续需求池。下文历史交付入口按原日期保留。

---

# RWA SaaS V1.1 增量工程交接

> **当前产品索引：**[三端完整手册](S08/USER-MANUALS-INDEX.md)；[永久人工测试 BUG 台账](V1.1-MANUAL-TEST-ISSUE-REGISTER.md)；[P 端兼容性设计](../PLATFORM-ADMIN/PLATFORM-ADMIN-V1.1-COMPATIBILITY-ADDENDUM-UI-READY-PRD.md)；[直接普通股范围决策](DEC-V1.1-DIRECT-EQUITY-SCOPE-20261207.md)及[已批准 UI-Ready PRD](V1.1-DIRECT-EQUITY-UI-READY-PRD.md)；[认购资金托管与自动收款决策](../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md)；[跨版本需求入口](../ROADMAP/README.md)。直接普通股代码仍在独立 WIP 备份，未完成或验收。

> **人工测试处理规则（PR #28 原文）：**Issuer、V、M 三端人工测试发现的问题先统一登记，不逐项即时修复；待产品负责人宣布测试结束后，再统一分类、确认规则并形成一轮整改任务。[永久台账](V1.1-MANUAL-TEST-ISSUE-REGISTER.md)继续使用。原人工测试候选为 [PR #27](https://github.com/mirrorshang/rwa-saas-platform/pull/27)，其提交现已通过 PR #30 进入 `main`，但人工验收仍待完成。

> **当前正式入口：**先读[统一工程交接入口](../ENGINEERING-HANDOVER/README.md)、[S08 三端使用手册索引](S08/USER-MANUALS-INDEX.md)和[仓库清理盘点](../REPOSITORY-CLEANUP/REPOSITORY-FILE-INVENTORY.md)。本目录中的 S01～S05、历史联测和旧版操作说明保留用于追溯；当前页面行为以正式分支源码、S07 证据、S08 完整手册和 S11 边界报告为准。

> **当前最终候选入口：**[交付文件索引](FINAL-DELIVERY-INDEX.md)、[最终产品与前端交付报告](FINAL-PRODUCT-DELIVERY-REPORT.md)、[联合业务泳道图](V1.1-JOINT-BUSINESS-FLOW.md)。以下 2026-11-29 记录为历史检查点；以最终报告中的验证 SHA 与限制为准。

> **工程师最短入口（2026-11-30）：**[Issuer V1.1 增量交接说明](ISSUER-V1.1-ENGINEERING-HANDOFF.md)列出新功能、代码分支、拉取位置、验证结果和生产依赖；[V1.0→V1.1 升级实施清单](V1.0-TO-V1.1-ENGINEERING-UPGRADE-CHECKLIST.md)列出沿用、调整、候选接口与待接真实服务。V1.0 全流程手册继续沿用。[独立测试控制台指南](V1.1-TEST-CONSOLE-GUIDE.md)说明本机联测入口与未完成项。投资者端使用手册与开发 PRD 位于独立 [PR #23](https://github.com/mirrorshang/rwa-saas-platform/pull/23) 的 `docs/INVESTOR-PLATFORMS/`；两个 Draft PR 尚未合并。

当前本机联合测试已使 Issuer→V 与独立 M Listing、双渠道订单和已付收益/本金投影跑通；见[执行日志](FINAL-PRODUCT-DELIVERY-EXECUTION-LOG.md)。[同源 Claim 候选流程](JOINT-CLAIM-LOCAL-FLOW-CANDIDATE.md)已有住宅与债权首期利息/本金的 Chrome 跨端证据。这只证明隔离本地适配，不代表正式 P 审核/上架、资金或链上服务已接入。其余异常态与全站逐页最终验收仍未完成。

## 2026-11-30 FINAL-FIX 历史入口

[FINAL-FIX 联合验收](V1.1-FINAL-FIX-ACCEPTANCE.md)记录了当时原币住宅字段、SPV 多角色及 F03-F 失败场景；其中 M Listing 的 BLOCKED 是当时真实结论，后续本地隔离联测已跑通模拟 Listing，但正式 P 服务仍未验证。以下 2026-11-29 记录保留为历史基线。

## 2026-11-29 最终证据补录入口

先读 [F01～F04 最终证据补录](V1.1-FINAL-EVIDENCE-SUPPLEMENT-20261129.md)：Issuer/V 的 F01/F02 与本地 Mock F03 已实证，M Listing 展示 BLOCKED；两条 PR 仍为 Draft/Open/Unmerged，V1.1 尚未正式交付。PR #22 保存 Issuer DTO/截图，PR #23 保存 V/M 与 F03 浏览器证据。全站模拟用户测试和平台用户操作手册属于下一阶段。

## 2026-11-29 最终定向修复补充

本轮已验证源码 Commit：Issuer a6c8b9a3566923a84347038cdbbba341f9921f81；V/M 8688e7f22b21f533b71b71db3410d01ef19c2de3。后续证据和文档 Commit 不改变这两个源码 SHA。

本轮入口：见 [2026-11-29 最终定向修复记录](V1.1-FINAL-REMEDIATION-20261129.md)。Issuer / V/M 已验证代码 Commit 分别为 `a6c8b9a3566923a84347038cdbbba341f9921f81` / `8688e7f22b21f533b71b71db3410d01ef19c2de3`；真实后端和生产迁移仍 NOT VERIFIED。

状态：**前端候选实现；后端、数据库和生产金融服务 NOT VERIFIED**。本目录是工程师阅读 V1.1 增量的入口，不替代冻结的 [V1.0 Backend Developer PRD](../V1.0/V1.0-BACKEND-DEVELOPER-PRD.md) 与 [V1.0 OpenAPI](../V1.0/openapi.yaml)。产品依据为 PR #21（`630fa4b99c6b14aca430c4d3ea7b1c19d6f94981`）中的 R01–R06 决议、联合 PRD 和整改计划。

## 2026-12-11 认购资金规则更新

当前 V1.1 认购资金唯一有效规则见[DEC-V1.1-FUNDS-20261211](../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md)：投资者付款先进入支付合约托管；系统完成配售和有效登记后，授权合约在同一笔链上交易中完成 Mint 与企业钱包自动收款；实时监听与定时核验负责状态恢复。企业不领取、不申请划拨、不手工确认到账。当前 Mock 源码仍可能保留旧募集款结算 UI/路由，属于待另行授权移除的历史实现，不代表当前产品要求。V1.0 Frozen 历史文件不回写，生产链上能力仍 NOT VERIFIED。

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
5. [S08 三端完整使用手册](S08/USER-MANUALS-INDEX.md)和[统一工程交接](../ENGINEERING-HANDOVER/README.md)。

`node docs/V1.1/generate-openapi.mjs` 从原始 V1.0 规范重新生成 1.1 候选规范；`node docs/V1.1/validate-openapi.mjs` 检查旧路径、引用与新增权限契约。**这些命令不部署接口。**

## 工程师需先确认

真实后端仓库、分支、Commit、数据库 DDL、已实现接口、文件服务和各模块进度当前均 **NOT VERIFIED**。以实际系统核对本目录的候选字段和路径后，再决定迁移、回填与上线顺序。未取得这些证据前，不能宣称生产联调完成。
