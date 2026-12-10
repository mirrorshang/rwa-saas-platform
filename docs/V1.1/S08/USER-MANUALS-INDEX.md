# V1.1 三端使用手册索引

版本：V1.1｜日期：2026-12-06  
适用对象：Issuer 企业发行方、V 企业投资者、M 总投资者，以及负责联测和服务端接入的工程师。

## 阅读边界

本索引下的三本手册以当前正式分支源码和 S07 最终截图为依据；认购资金业务规则另以 [DEC-V1.1-FUNDS-20261211](../../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md) 为准：

- Issuer：`apps/issuer/src/App.tsx`，入口为 `/`。
- V/M：`apps/investor-portal/index.html` 构建 `src/redesign.tsx`，入口分别为 `/v/{issuerSlug}` 和 `/m`。
- 截图：`docs/V1.1/S07/evidence/S07/`，主图优先使用 1440px。
- 所有页面中的 Sandbox、Mock、本机联测和测试控制台状态都不等于生产服务。

能力标记：

| 标记 | 含义 |
|---|---|
| `UI / local state` | 当前页面、字段、校验和本地状态可以操作 |
| `Sandbox Mock` | 结果由本机测试状态或 Issuer Sandbox 逻辑生成 |
| `NOT VERIFIED` | 真实后端、数据库、Provider、文件、签署、资金、登记或链上能力尚未被当前仓库证明 |

## 三端入口

| 端 | 入口 | 权限边界 | 权威手册 |
|---|---|---|---|
| Issuer SaaS | `/`、`/assets`、`/portal`、`/investors`、`/funds`、`/token`、`/revenue`、`/reports`、`/company` | 企业管理员；KYB 未通过时发行和运营模块受限 | [Issuer V1.1 完整手册](issuer/ISSUER-V1.1-USER-MANUAL.md) |
| V 企业投资者 | `/v/{issuerSlug}` | 仅当前发行企业公开项目和当前渠道账户记录 | [V V1.1 完整手册](investor/V-INVESTOR-V1.1-USER-MANUAL.md) |
| M 总投资者 | `/m` | 仅独立 Listing 有效且当前公开的跨企业项目和当前渠道账户记录 | [M V1.1 完整手册](investor/M-INVESTOR-V1.1-USER-MANUAL.md) |

## 业务主流程

`企业入驻 → KYB → 资产创建 → Asset Ready → 权益结构 → Offering → 发行准备 → 发布快照 → 投资者认购 → OP Mainnet USDT 合约托管 → 配售 → 有效登记（按权威来源标识平台登记/法定登记）→ 同一笔链上交易 Mint+实际 USDT Transfer（可选 FundsReleased 业务事件）→ 链上最终性与订单/钱包同步 → 持有人快照 → 租金/利息分配 → 本金偿还 → Claim / 清偿`

当前源码可以在本机记录或 Sandbox 中演示其中部分阶段。真实 KYC/KYB、电子签署、钱包签名、支付合约托管、登记 Provider、原子 Mint+USDT 自动释放、链上事件监听/定时核验、退款服务、文件服务、链上 Token 和生产 Claim 均仍需服务端实施与独立验收。无真实法定登记 Provider 时不得将平台登记标记为法定登记。

## 截图与证据

三本手册在每个页面节末提供对应截图。截图编号约定：

- `001–027`：Issuer 工作台、资产、发行、投资者、资金、Token、收益和企业管理。
- `028–066`：V 登录、公开页面、账户、认购、订单、持仓、收益、消息、披露和客服。
- `067–105`：M 对应页面。
- `106–125`：住宅认购、资产模板和 Issuer 核心响应式补充。

早期 DEV 截图只作为历史证据，不作为本手册的当前页面截图。

## 相关工程资料

- [S08 工程师总交接](engineering/ENGINEERING-HANDOVER.md)
- [字段字典](engineering/DATA-DICTIONARY.md)
- [业务状态机](engineering/BUSINESS-STATE-MACHINES.md)
- [前后端映射](engineering/FRONTEND-BACKEND-MAPPING.md)
- [服务端实施待办](engineering/BACKEND-IMPLEMENTATION-BACKLOG.md)
- [S07 页面验收矩阵](../S07/S07-PAGE-ACCEPTANCE-MATRIX.md)
- [统一工程交接入口](../../ENGINEERING-HANDOVER/README.md)
