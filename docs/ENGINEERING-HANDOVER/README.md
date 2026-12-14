## Issuer 1.1 最终现行入口

[唯一正式PRD](../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)，版本1.1/发布标识1.1.0，负责人已暂定前端人工验收通过。PRD内直接链接正式手册、字段/状态规范、工程交接、永久台账与发布索引。Website/V/M/P原成果保留，不纳入本次最终验收；V1.5/V2.0继续需求池。下文历史交付入口按原日期保留。

---

# RWA SaaS V1.1 工程师交接入口

本目录是 V1.1 的统一工程入口，包含 V1.0 冻结基线、Issuer/V/M V1.1 前端、S06/S07 验收证据、S08 工程师手册和 S10 版本规划。原 `release/v1.1-engineering-handover-20261206` 与 Tag `handover-v1.1-20261206` 保留为历史交接基线；`main` 已通过 PR #30 纳入统一演示基线 `0c3112f302259f8497a7c40df06ad4de0fb78809`（合并提交 `15bc2af4faae1e7bb382f5b03868a5ce7ba763bc`）。后续治理进度见 [G02 状态报告](../REPOSITORY-GOVERNANCE/G02-FINAL-REPOSITORY-GOVERNANCE-REPORT.md)。

## 版本边界

- V1.0：冻结基线，继续作为历史和兼容依据。
- V1.1：当前前端工程交付基线，包含 Issuer、V 和 M 的 Sandbox/本地 Mock 能力。
- V1.5/V2.0：产品规划和候选路线，不代表已进入开发。
- 生产数据库、真实认证、Provider、资金、签署、文件服务、法定登记、链上 Token 和生产 Claim：`NOT VERIFIED`。

## 五端结构

- Website：`apps/website`
- Issuer：`apps/issuer`
- V：`apps/investor-portal` 的 `/v/*` 路由和 V 账户/认购/投后页面
- M：`apps/investor-portal` 的 `/m/*` 路由和 M 独有 Listing/运营页面
- P：`docs/PLATFORM-ADMIN` 的 V1.0 UI-Ready 产品设计；本次没有 P 前端业务代码

## 推荐阅读顺序

1. [PROJECT-STRUCTURE.md](PROJECT-STRUCTURE.md)
2. [VERSION-BASELINE.md](VERSION-BASELINE.md)
3. [ENGINEERING-QUICKSTART.md](ENGINEERING-QUICKSTART.md)
4. [DOCUMENTATION-INDEX.md](DOCUMENTATION-INDEX.md)
5. [PRODUCTION-READINESS-BOUNDARY.md](PRODUCTION-READINESS-BOUNDARY.md)
6. [S08 三端使用手册索引](../V1.1/S08/USER-MANUALS-INDEX.md)
7. [S08 工程师手册](../V1.1/S08/engineering/ENGINEERING-HANDOVER.md)
8. [S08 服务端待办](../V1.1/S08/engineering/BACKEND-IMPLEMENTATION-BACKLOG.md)

工程师应以本分支为 V1.1 前端开发起点；不得直接在 V1.0 冻结分支开发 V1.1，也不得把浏览器 Mock 状态当作生产事实。
