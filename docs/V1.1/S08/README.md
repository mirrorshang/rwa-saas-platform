# S08 工程师使用手册与服务端交接

版本：V1.1｜文档日期：2026-12-11（资金模块交接增量修订）
适用范围：Issuer SaaS、V 企业投资者平台、M 总投资者平台、统一本机测试控制台，以及服务端工程实施准备。

## 1. 文档定位

S08 是产品与前端原型完成后的工程交接文档包。本目录描述当前页面、字段、状态、候选 API 和后端待办，帮助工程师从现有 V1.0 原型和 S07 验收结果继续实施。

当前文档依据：

- S07 Issuer 最终工作树：`codex/s07-issuer-ux-final`，本地 HEAD `955641f7ec8bbf30ebb51a53ae45da8f41351afd`。
- S07 V/M 最终工作树：`codex/s07-vm-ux-final`，本地 HEAD `f12bb057b47b71cb03be285036cdfc35141f1c9e`。
- 当前 S08 文档工作树：`codex/s08-engineering-handover`，基于 Issuer S07 HEAD 建立。
- 已批准的 V1.0 文档、V1.1 PRD Delta、S06/S07 验收报告和当前源码。

本目录不代表真实服务端已经存在，也不代表 Sandbox 结果已经成为生产事实。

## 2. 当前正式资金规则

认购资金流以 [DEC-V1.1-FUNDS-20261211](../../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md) 为准：付款进入 Offering 专属支付合约托管；有效登记后，同一笔链上交易完成 Token Mint 与 USDT 自动转入 Offering 固定企业收款钱包；真实资金移动以 USDT Transfer Log 为准，FundsReleased 若为独立合约业务事件则作为关联证据；事件监听与定时核验恢复状态。Issuer 无募集款领取/划拨/确认到账操作。

[V1.1 资金与结算模块 UI-Ready 产品规格](../../PRODUCT/V1.1-FUNDS-AND-SETTLEMENT-UI-READY-PRD.md) 的页面级 UI-Ready 范围仅为 V11-043～V11-045（收款与对账、退款与异常及旧结算入口移除）；V11-046～V11-048 仅完成跨端共同业务规则/事件证据/统计口径对齐，相应 V/M、Token、工作台和报表页面仍需独立设计。当前 Mock 源码仍可能保留旧募集款结算页面/路由，后续按 PRD 兼容规则实施。V1.0 历史基线保留原文，生产资金/合约/登记服务仍 NOT VERIFIED。

## 3. 交付索引

| 交付物 | 文件 |
|---|---|
| 三端完整使用手册索引 | [USER-MANUALS-INDEX.md](USER-MANUALS-INDEX.md) |
| Issuer V1.1 完整使用手册 | [issuer/ISSUER-V1.1-USER-MANUAL.md](issuer/ISSUER-V1.1-USER-MANUAL.md) |
| V 企业投资者 V1.1 完整使用手册 | [investor/V-INVESTOR-V1.1-USER-MANUAL.md](investor/V-INVESTOR-V1.1-USER-MANUAL.md) |
| M 总投资者 V1.1 完整使用手册 | [investor/M-INVESTOR-V1.1-USER-MANUAL.md](investor/M-INVESTOR-V1.1-USER-MANUAL.md) |
| Issuer V1.0 原手册引用 | [issuer/ISSUER-V1.0-GUIDE-REFERENCE.md](issuer/ISSUER-V1.0-GUIDE-REFERENCE.md) |
| Issuer V1.1 增量操作手册 | [issuer/ISSUER-V1.1-OPERATION-GUIDE.md](issuer/ISSUER-V1.1-OPERATION-GUIDE.md) |
| V 企业投资者手册 | [investor/V-INVESTOR-OPERATION-GUIDE.md](investor/V-INVESTOR-OPERATION-GUIDE.md) |
| M 总投资者手册 | [investor/M-INVESTOR-OPERATION-GUIDE.md](investor/M-INVESTOR-OPERATION-GUIDE.md) |
| 统一测试控制台指南 | [console/TEST-CONTROL-CONSOLE-GUIDE.md](console/TEST-CONTROL-CONSOLE-GUIDE.md) |
| 前后端映射 | [engineering/FRONTEND-BACKEND-MAPPING.md](engineering/FRONTEND-BACKEND-MAPPING.md) |
| 字段字典 | [engineering/DATA-DICTIONARY.md](engineering/DATA-DICTIONARY.md) |
| 业务状态机 | [engineering/BUSINESS-STATE-MACHINES.md](engineering/BUSINESS-STATE-MACHINES.md) |
| API 与数据契约 | [engineering/API-AND-DATA-CONTRACT.md](engineering/API-AND-DATA-CONTRACT.md) |
| 服务端开发待办 | [engineering/BACKEND-IMPLEMENTATION-BACKLOG.md](engineering/BACKEND-IMPLEMENTATION-BACKLOG.md) |
| 工程师总交接指南 | [engineering/ENGINEERING-HANDOVER.md](engineering/ENGINEERING-HANDOVER.md) |
| 认购资金托管与自动释放 DEC | [DEC-V1.1-FUNDS-20261211](../../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md) |
| 资金与结算模块 UI-Ready 产品规格 | [V1.1-FUNDS-AND-SETTLEMENT-UI-READY-PRD.md](../../PRODUCT/V1.1-FUNDS-AND-SETTLEMENT-UI-READY-PRD.md) |
| 页面与证据索引 | [evidence/S08-EVIDENCE-INDEX.md](evidence/S08-EVIDENCE-INDEX.md) |
| S08 最终报告 | [S08-FINAL-DELIVERY-REPORT.md](S08-FINAL-DELIVERY-REPORT.md) |

## 4. 阅读顺序

1. 先读 [三端完整使用手册索引](USER-MANUALS-INDEX.md)，确认页面入口和截图来源。
2. 实施 Issuer 时读 [Issuer V1.1 完整手册](issuer/ISSUER-V1.1-USER-MANUAL.md)，必要时回看 V1.0 原手册。
3. 实施 V/M 时分别读 [V 手册](investor/V-INVESTOR-V1.1-USER-MANUAL.md) 和 [M 手册](investor/M-INVESTOR-V1.1-USER-MANUAL.md)；共用组件不能替代 M 的独立 Listing 和账户边界。
4. 以字段字典和状态机建立服务端领域模型。
5. 以 API 契约区分现有 V1.0、V1.1 候选接口和仅存在于前端 Sandbox 的能力。
6. 用后端开发待办安排真实服务、权限、持久化、幂等和安全校验。

## 5. 版本与能力边界

- V1.0 原字段和已发布快照保持兼容；旧记录缺失新字段时显示“待核实”，不得推断为零、无 SPV 或公开。
- V1.1 增量包括六类资产事实、三类权益、SPV 关系、版本化公开文件、回报披露、冻结发布快照和 V/M 渠道隔离。
- `OP Mainnet`、`USDT`、钱包地址、支付结果、KYC/KYB、签署、Token 发行、文件原件和链上记录在当前前端中都是 Mock 或本机联测边界。
- S06 历史总评仍为 `PARTIAL`；S07 已完成的缺源付款历史和重复 Claim 阻断修复保留，不在 S08 重做。
- P-01～P-18 仅引用已批准的产品规格，不开发 P 前端。

## 6. 完成标准

工程师可根据本目录：

- 找到每个正式页面的入口、用途、前置条件、字段、成功和失败结果。
- 区分 Issuer、V、M 和统一测试控制台的责任边界。
- 将当前前端模型映射到服务端领域对象、权限和事件。
- 识别所有 `NOT VERIFIED`、`PROPOSED — NOT IMPLEMENTED` 和产品决策门。
- 在不把前端 Sandbox 当成生产能力的前提下制定后端实施计划。
