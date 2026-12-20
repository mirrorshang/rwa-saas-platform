# Valnori V1.1 前端定稿版

2026-12-20，产品负责人确认四端品牌统一、历史资料展示、业务编号核对与登录辅助操作的调整。官网「企业登录」进入 Valnori Issuer，企业在「投资者门户」打开本企业网站（V）。官网「投资者平台」进入 Valnori Invest（M）。

[官网与四端展示规则](docs/WEBSITE/VALNORI-WEBSITE-V1.1.md) · [发行端 PRD](docs/PRODUCT/ISSUER-V1.1-FINAL-PRD.md) · [投资者端 PRD](docs/INVESTOR-PLATFORMS/V-M-V1.1-DEVELOPER-PRD.md)

在三个应用分别安装锁定依赖后，用 Node.js 22.18+ 在仓库根目录运行 `node apps/issuer/scripts/start-frontend-demo.mjs`，打开 [官网](http://127.0.0.1:5198/)。

## 产品端与实现状态

| 产品端 | 当前状态 | 正式位置 |
| --- | --- | --- |
| Website 官网 | V1.1 前端代码已进入主线；演示登录不是生产认证 | `apps/website/` |
| Issuer 企业发行端 | V1.1 前端 Mock/Sandbox 流程已进入主线；生产后端与真实业务服务未验收 | `apps/issuer/` |
| V 企业投资者端 | V1.1 前端 Mock 流程已进入主线，路由 `/v/:issuerSlug/*` | `apps/investor-portal/` |
| M 总投资者端 | V1.1 前端 Mock 流程已进入主线，路由 `/m/*` | `apps/investor-portal/` |
| P 总管理后台 | 已完成正式产品设计，尚无 P 端业务前端 | `docs/PLATFORM-ADMIN/` |

已批准的直接普通股前端随验收候选交付；SPV新业务及其他独立WIP不纳入本次，SPV规划保留V1.5。

## Issuer 1.1 最终交付

[Issuer 正式 PRD](docs/PRODUCT/ISSUER-V1.1-FINAL-PRD.md) · [使用手册](docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md) · [发布/工程索引](docs/ENGINEERING-HANDOVER/ISSUER-V1.1.0-RELEASE.md)。完整演示为本机5195的 /issuer?closureDemo=normal（exception/empty），启动及退出见[快速开始](docs/ENGINEERING-HANDOVER/ENGINEERING-QUICKSTART.md)。正式main/标签及组织同步以实际回执为准，不代表生产上线。

## 文档入口

| 内容 | 入口 |
| --- | --- |
| 全局产品基线与正式决策 | [PRODUCT](docs/PRODUCT/README.md) |
| 官网产品文档 | [WEBSITE](docs/WEBSITE/README.md) |
| Issuer 产品文档 | [ISSUER](docs/ISSUER/README.md) |
| V/M 产品文档 | [INVESTOR-PLATFORMS](docs/INVESTOR-PLATFORMS/README.md) |
| P 端产品设计 | [PLATFORM-ADMIN](docs/PLATFORM-ADMIN/README.md) |
| V1.5 原始需求池 | [ROADMAP/V1.5](docs/ROADMAP/V1.5/README.md) |
| V2.0 原始需求池 | [ROADMAP/V2.0](docs/ROADMAP/V2.0/README.md) |
| BUG 台账 | [BUG-TRACKING](docs/BUG-TRACKING/README.md) |
| 工程交接与安装说明 | [ENGINEERING-HANDOVER](docs/ENGINEERING-HANDOVER/README.md) |
| 历史决策归档 | [ARCHIVE](docs/ARCHIVE/README.md) |

## 三应用独立启动

需要 Node.js 和 pnpm。仓库根目录没有统一的 `package.json`；请在三个终端中分别从仓库根目录运行。依赖安装在各应用自己的目录中。详细步骤见[工程快速开始](docs/ENGINEERING-HANDOVER/ENGINEERING-QUICKSTART.md)。

**Issuer — http://127.0.0.1:5174/**

~~~powershell
cd apps/issuer
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5174
~~~

**V/M — http://127.0.0.1:5176/v/cedar 与 http://127.0.0.1:5176/m**

~~~powershell
cd apps/investor-portal
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5176
~~~

**Website — http://127.0.0.1:5175/**

~~~powershell
cd apps/website
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5175
~~~

Website 的 `VITE_ISSUER_ORIGIN` 默认指向 `http://127.0.0.1:5174`，可参考 `apps/website/.env.example` 配置。三个端口是不同浏览器来源，`localStorage` 不会跨端口共享；独立启动不构成 Issuer/V/M 统一数据联动。

## Issuer/V/M 统一演示

先在 `apps/issuer/` 和 `apps/investor-portal/` 安装各自依赖，再从**仓库根目录**运行：

~~~powershell
powershell -ExecutionPolicy Bypass -File docs\V1.1\DEMO\start-demo.ps1
~~~

该脚本构建 Issuer 和 V/M，并启动本机演示宿主；默认只监听 `127.0.0.1:8765`。访问地址：

- Issuer：http://127.0.0.1:8765/issuer
- V 企业投资者端：http://127.0.0.1:8765/v/cedar
- M 总投资者端：http://127.0.0.1:8765/m

三端须在**同一浏览器配置文件、同一 `http://127.0.0.1:8765` 来源**访问，才能通过该演示宿主的 `localStorage` 读取共享的演示发布与流程状态。数据只在该浏览器本地保存，已有状态可能继续保留；不同端口、浏览器配置文件或设备不会共享。该宿主不托管 Website。脚本可用 `RWA_DEMO_PORT` 环境变量改端口；改动后须统一使用新端口。详见[统一演示交付记录](docs/V1.1/DEMO/DEMO-01-FINAL-DELIVERY-REPORT.md)。

## 运行边界

Website 演示登录及 Issuer/V/M 的 Mock、Sandbox、浏览器存储和演示宿主仅用于本机展示与产品验收。真实身份验证、KYB/KYC、托管账户、钱包与签名、资金收付、登记、发行及分配等生产服务需独立后端、外部服务及相应验收；页面状态和演示确认不代表真实交易完成。
