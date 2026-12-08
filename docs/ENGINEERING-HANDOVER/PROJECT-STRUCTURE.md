# 实际项目结构

## 应用

| 路径 | 用途 | 当前状态 |
| --- | --- | --- |
| `apps/website` | 官网和演示登录入口 | V1.0 Website，保留冻结边界 |
| `apps/issuer` | Issuer SaaS 前端、资产/权益/Offering/发行和投后 Sandbox | V1.1 前端交付 |
| `apps/investor-portal` | V/M 共用投资者前端、账户、认购、订单、持仓、收益和消息 | V1.1 前端交付 |

`apps/investor-portal` 通过路由和渠道状态区分 V、M；仓库中没有独立的 `apps/v` 或 `apps/m` 目录。

## 产品与工程文档

| 路径 | 内容 |
| --- | --- |
| `docs/V1.0` | V1.0 产品基线、Backend Developer PRD、OpenAPI 和 Mock 状态 |
| `docs/V1.1` | V1.1 PRD、字段/API 差异、前端交接、测试控制台和验收证据 |
| `docs/V1.1/S08` | 工程师手册、字段字典、状态机、API/Data Contract 和服务端待办 |
| `docs/S10` | V1.1 增量盘点、V1.5/V2.0 路线图、决策追溯和开发规划 |
| `docs/V1.5` | V1.5 需求与范围文件 |
| `docs/V2` | V2 统一候选需求池 |
| `docs/PLATFORM-ADMIN` | P V1.0 UI-Ready 产品设计和审计 |
| `docs/INVESTOR-PLATFORMS` | V/M 产品 PRD、用户手册、开发规格和审计证据 |
| `docs/ENGINEERING-HANDOVER` | 本次统一工程师交接入口 |

## 测试与证据

- 各应用单元测试位于对应 `src/*.test.mjs`。
- Issuer/V/M 联测脚本和测试控制台位于 `docs/V1.1`。
- S06/S07 的报告和截图证据位于 `docs/V1.1/S06*`、`docs/V1.1/evidence` 及相关 `docs/V1.1` 报告。
- S08、S10 的最终报告分别位于 `docs/V1.1/S08` 和 `docs/S10`。

当前没有独立后端应用目录、数据库迁移目录或生产 Provider 适配目录；这些属于服务端后续交付范围。
