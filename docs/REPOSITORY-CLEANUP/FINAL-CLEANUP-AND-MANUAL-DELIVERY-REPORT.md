# V1.1 最终仓库清理盘点与三端使用手册交付报告

日期：2026-12-06  
源分支：`chore/v1.1-repository-cleanup-user-manuals-20261206`
目标分支：`release/v1.1-engineering-handover-20261206`

## 1. 交付范围

本任务完成两部分工作：

1. 对正式 V1.1 工程交付分支的全部已跟踪文件进行清理盘点和分类。
2. 基于当前 Issuer、V/M 前端源码、真实路由、页面状态和 S07 截图，重建三端 V1.1 使用手册。

本轮只增加和更新文档、索引和分类清单，没有删除、移动、重命名或复制历史文件，也没有修改业务源码、业务测试、V1.0 Frozen、S06/S07 原始安全证据、历史 DEC/SCOPE、历史追溯或 Tag。

## 2. 基线与 Git 结果

| 项目 | 结果 |
|---|---|
| 正式基线分支 | `release/v1.1-engineering-handover-20261206` |
| 正式基线 HEAD | `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8` |
| 正式 Tag | `handover-v1.1-20261206`，指向同一 HEAD |
| 工作分支 | `chore/v1.1-repository-cleanup-user-manuals-20261206` |
| 当前提交 | `c96d178fc5b641973d97adb19caa8fcf31ff90c9` |
| 工作树 | 干净 |
| 文件变更 | 14 个文档文件，业务源码和业务测试差异为 0 |
| 分支推送 | 已推送到 `origin` |
| PR | [#25](https://github.com/mirrorshang/rwa-saas-platform/pull/25)，`Open/Draft/Unmerged` |

## 3. 仓库文件盘点

完整清单见 [REPOSITORY-FILE-INVENTORY.md](REPOSITORY-FILE-INVENTORY.md)，分类表见 [FILE-CLASSIFICATION.csv](FILE-CLASSIFICATION.csv)。

正式分支共盘点 2220 个已跟踪文件：

| 分类 | 数量 | 判断 |
|---|---:|---|
| `KEEP` | 604 | 正式源码、测试、V1.0 Frozen、S06/S07/S08/S10 成果、工程交接和批准规划 |
| `ARCHIVE` | 1305 | 历史阶段报告、临时验收证据、历史截图和阶段性材料，保留原路径和 Git 历史 |
| `REVIEW` | 311 | 需要结合产品归档策略、外部依赖和 Git 历史进一步确认 |
| `REMOVE` | 0 | 当前没有达到安全删除证据门槛的文件 |

本轮没有执行 Git 删除，也没有为了“整洁”重新复制历史文件到新的 archive 目录。S06/S07 安全证据、V1.0 Frozen、历史 DEC/SCOPE、193 项原始追溯和既有验收资料均保留。

## 4. 三端手册

统一入口为 [USER-MANUALS-INDEX.md](../V1.1/S08/USER-MANUALS-INDEX.md)。

| 手册 | 页面覆盖 | S07 截图 | 主要边界 |
|---|---:|---:|---|
| Issuer | 18 | 13 | 企业入驻、KYB、资产、权益结构、SPV、Offering、发行准备、投资者、资金、Token、投后收益和审计 |
| V | 13 | 18 | 首页、机会、企业和资产详情、账户、KYC、钱包、认购、订单、持仓、收益、Claim、消息、披露和客服 |
| M | 7 | 17 | 多发行企业机会展示、资产筛选、独立 Listing 展示和状态、账户隔离、订单、持仓、收益、Claim、披露和客服 |

每个页面均说明页面用途、真实路由、角色权限、信息结构、字段规则、按钮用途、操作步骤、前端校验、成功状态、失败和 Unknown、补件与异常、下一步页面及对应截图。

手册截图全部来自 `docs/V1.1/S07/evidence/S07/` 的现有 S07 证据，未使用 AI 生成图片，也未把 DEV 截图冒充正式页面。

## 5. 真实性边界

手册区分了正式页面、Sandbox/Mock、统一测试控制台和待验证生产服务：

- Issuer 真实入口为 `apps/issuer/src/App.tsx`。
- V/M 真实构建入口为 `apps/investor-portal/index.html` 和 `src/redesign.tsx`。
- V/M 当前真实筛选包括项目或资产搜索、资产大类和子类、权益类型、地区、认购状态、M 独有发行企业筛选、最新上架和认购截止时间排序、清空筛选及 20 条分页。
- 认证、KYC/KYB、电子签署、MPC 钱包、USDT 支付、文件服务、法定登记、链上 Token、生产收益和本金支付、Claim、Listing 审核服务均保留 `NOT VERIFIED` 边界。
- 前端 Mock、Sandbox 和统一测试控制台不描述为生产事实。
- M 不能绕过独立 Listing 决议；V/M 的账户、订单、持仓和业务数据保持角色隔离说明。

## 6. 实际验证

| 检查项 | 结果 |
|---|---|
| `git diff --check` | 通过 |
| 本地 Markdown 链接 | 249 个，0 个断链 |
| 本地图片路径 | 48 个，0 个断链 |
| 业务源码和业务测试差异 | 0 个文件 |
| Issuer 单元测试 | 128/128 通过 |
| Issuer TypeScript | 通过 |
| Issuer Vite Build | 通过；仅有 chunk size 提示 |
| Investor Portal 单元测试 | 93/93 通过 |
| Investor Portal TypeScript | 通过 |
| Investor Portal Vite Build | 通过 |
| Website TypeScript | 通过 |
| Website Vite Build | 通过 |
| 统一测试控制台 | 9/9 通过，进程退出码 0 |

回归使用当前工作树已有依赖目录，没有下载新依赖。构建输出中的大 chunk 提示不影响本任务文档交付。

## 7. 未决事项

- `ARCHIVE` 和 `REVIEW` 只是盘点结论，本轮没有执行实际归档或删除；后续应由仓库维护者结合发布策略、外部依赖和安全证据关系逐项确认。
- 认证、KYC/KYB、电子签署、MPC 钱包、USDT 支付、生产文件服务、法定登记、链上 Token、生产收益和本金支付、Claim 及 Listing 审核服务仍需按后端工程任务实施和验证。
- 本轮不修改、关闭、合并或删除既有 PR，不修改正式 Tag，不执行关机指令。

## 8. PR 交接

建议提交标题：

`docs(v1.1): add repository audit and complete user manuals`

PR 源分支：

`chore/v1.1-repository-cleanup-user-manuals-20261206`

PR 目标分支：

`release/v1.1-engineering-handover-20261206`

PR 地址：

https://github.com/mirrorshang/rwa-saas-platform/pull/25

PR 应保持 `Draft/Open/Unmerged`，完成审查后再由维护者决定是否合并。
