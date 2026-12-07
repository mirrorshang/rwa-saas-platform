# RWA SaaS V1.1 本机演示与人工验收

状态：本机演示已启动；完成轻量技术验收，产品负责人浏览器验收待进行。本文不宣称最终验收通过。

## A. 整改范围

沿用原 V1.1 Issuer、V/M 页面及发行、认购、投后业务规则，复用此前已有的登录、门禁、Mock 和共享状态成果。本轮补齐杉衡资本六个关联项目、三端同源演示服务、浮动演示助手、模拟业务日期、新企业 KYB/Standard/发行、模拟余额及支付、认购文件摘要、跨端订单与持有人同步。正常业务入口直接位于产品页面，无需打开独立联测后台。

## B. 本机地址与登录

| 平台 | 地址 | 登录 |
|---|---|---|
| Issuer SaaS V1.1 | http://127.0.0.1:8765/issuer | 点击“体验演示企业 — 杉衡资本”，或输入新模拟邮箱，验证码 `246810` |
| V 企业投资者平台 V1.1 | http://127.0.0.1:8765/v/cedar | 输入模拟邮箱，验证码 `246810` |
| M 总投资者平台 V1.1 | http://127.0.0.1:8765/m | 输入模拟邮箱，验证码 `246810` |

三端使用同一来源的浏览器存储共享数据；请在同一浏览器、同一用户配置下打开。数据保留在该浏览器中，不跨设备同步。重启命令：在本工作树执行 `powershell -ExecutionPolicy Bypass -File docs\V1.1\DEMO\start-demo.ps1`。脚本先构建两套前端，再启动监听本机 `8765` 端口的演示服务；需要 Node 与项目依赖已安装。

## C. 杉衡资本预置项目

| 项目 | 资产 | 初始状态 | 发行份数 × 单价 | 展示 | 可体验 |
|---|---|---|---|---|---|
| 深圳安居住宅租金收益首期 | 住宅 | 认购中 | 500 × 100 U | V、M | 认购、租金分配 |
| 华南物流企业借款债权首期 | 单笔企业借款债权 | 认购中 | 400 × 100 U | V、M | 认购、利息分配 |
| 前海住宅租金收益运营期 | 住宅 | 存续中 | 300 × 100 U | V、M | 历史持仓及租金 |
| 南山企业借款付息期 | 单笔企业借款债权 | 存续中 | 300 × 100 U | V、M | 利息 |
| 宝安企业借款到期兑付 | 单笔企业借款债权 | 待偿还本金 | 300 × 100 U | V、M | 本金偿还，预置到期日 2026-12-31 |
| 杉衡住宅租金专属项目 | 住宅 | 认购中 | 200 × 200 U | 仅 V | 渠道差异、认购 |

收益、利息的演示日期可在右下角演示助手调整；实际日期及资格以对应项目页面和业务规则显示为准。

## D. 本轮验证结果

| 检查 | 结果与依据 |
|---|---|
| 三端地址及资源 | 2026-12-07 本机 HTTP 检查：三个页面与静态资源均返回 200，演示标记存在 |
| TypeScript | Issuer 与 Investor Portal 均通过 `tsc --noEmit` |
| Vite 构建 | 两端均构建成功；Issuer 存在大块文件警告，不影响本机打开 |
| 自动化业务测试 | Issuer 128/128、Investor Portal 93/93 通过 |
| 页面操作抽检 | 先前在内置浏览器走通新企业住宅发行与 V/M 展示、杉衡资本 V 住宅及 M 债权购买和 Issuer 联动、租金/利息/本金领取；并检查了演示文件摘要。此次简版验收未在 Chrome 重走全部流程 |
| Chrome 逐项人工验收 | 待产品负责人按本机地址验收，包括六类资产填充、异常付款、领取、数据重置及跨标签页更新 |

推荐人工顺序：Issuer 快捷进入杉衡资本 → V 新邮箱登录、KYC、钱包、住宅认购 → Issuer 查看订单、募集进度和持有人 → M 查看同项目容量 → 调整演示日期，在 Issuer 收益页面创建并发放批次 → V 领取并核对余额。M 债权认购、付息和到期本金可按同一方式单独检查。右下角悬浮助手提供日期、状态及演示数据准备；正常业务在正式页面办理。

## E. GitHub 与待办

整改分支：`feat/v1.1-unified-interactive-demo`，基于 `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8`。原型代码提交：`53229fd2589a470024373010b4ec695a18fd7ac2`；最终分支 HEAD 以 [Draft PR #27](https://github.com/mirrorshang/rwa-saas-platform/pull/27/commits) 顶部提交为准。PR 目标为 `release/v1.1-engineering-handover-20261206`，保持 Draft，不合并。

变更文件：Issuer 的 `App.tsx`、`IssuerDemoAccess.tsx`、`QuickTestAssistant.tsx`、`cedarDemoState.ts`、`jointTestState.ts`、`testHost.ts`、`index.css`、`issuerPage.test.mjs`；Investor Portal 的 `AccountPage.tsx`、`QuickTestAssistant.tsx`、`SubscriptionPage.tsx`、`account.ts`、`data.ts`、`demoBalance.ts`、`jointTestState.ts`、`jointTestState.test.mjs`、`testHost.ts`、`redesign.tsx`、`redesign.css`；以及本目录的报告、`demo-host.mjs`、`start-demo.ps1`。

尚未完成：产品负责人 Chrome 全量人工验收；六类资产的一键填充尚未全覆盖（当前演示助手仅有住宅资产和收益参与权快捷填充）；异常结果及重置的逐项页面验证；根据反馈修复问题。本机地址不是公网部署。
