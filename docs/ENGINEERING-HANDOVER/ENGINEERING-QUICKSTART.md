## V1.1 官网与投资者入口（2026-12-18）

在三个应用分别安装锁定依赖后，用 Node.js 22.18+ 在仓库根目录运行 `node apps/issuer/scripts/start-frontend-demo.mjs`，打开 [官网](http://127.0.0.1:5198/)。M 使用 5197，Issuer 与 V 使用 5195，内部代理使用 5196。退出时按 Ctrl+C。

## Issuer 1.1.0 最终候选/交付运行

Node 22+；Issuer使用pnpm 10.34.3，V/M沿包声明pnpm 10.34.9。依赖分别安装在各app，不把node_modules/缓存/真实.env入库。已有合法依赖可复用；安装位置由工程师确认。本仓库根无统一package.json。

~~~powershell
cd apps/issuer
pnpm install --frozen-lockfile
cd ../investor-portal
pnpm install --frozen-lockfile
cd ../issuer
node scripts/start-post-investment-candidate.mjs
~~~

默认Issuer http://127.0.0.1:5195/issuer，V代理同源，辅端5196。若旧候选占用端口，保留旧服务，可在启动前设置ISSUER_CANDIDATE_PORT=5205、INVESTOR_CANDIDATE_PORT=5206，并统一使用新来源；端口变化不迁移原账户数据。实际版本以git HEAD及issuer-candidate-sha为准。

访问 /issuer?closureDemo=normal，exception/empty为异常/空态；顶部退出回/issuer。原/token?tab=合约管理&tokenDemo=normal（异常exceptions）和/revenue?tab=项目运营&piScenario=normal（异常exception）仍可用。不要重置负责人Sandbox；切换恢复虚构预置，不用于长期持久化。

生产构建：Issuer执行pnpm test、pnpm exec tsc --noEmit -p tsconfig.json、pnpm build；V/M执行包内测试/定向保护及pnpm build。旧8765统一宿主演示保留，完整closure门户预览优先使用上述同源候选脚本。真实API/链/身份/资金及部署均NOT VERIFIED，当前启动不是生产服务。

---

# 工程师快速开始

以 `main` 为当前正式开发主线。以下命令来自现行应用配置。三个前端应用分别安装依赖；仓库没有根级 `package.json`。

## 获取代码

```powershell
git clone https://github.com/mirrorshang/rwa-saas-platform.git
cd rwa-saas-platform
git switch main
```

要求 Node.js、pnpm 10.34.9 或兼容版本。每个应用都有自己的 lockfile。

## 安装依赖

```powershell
cd apps/issuer
pnpm install --frozen-lockfile
cd ../investor-portal
pnpm install --frozen-lockfile
cd ../website
pnpm install --frozen-lockfile
cd ../..
```

## 配置与启动

官网构建和本地运行可参考 `apps/website/.env.example`：

```powershell
Copy-Item apps/website/.env.example apps/website/.env.local
```

默认 `VITE_ISSUER_ORIGIN` 为 `http://127.0.0.1:5174`。分别打开终端：

```powershell
cd apps/issuer
pnpm dev --host 127.0.0.1 --port 5174
```

```powershell
cd apps/investor-portal
pnpm dev --host 127.0.0.1 --port 5176
```

```powershell
cd apps/website
pnpm dev --host 127.0.0.1 --port 5175
```

独立启动地址分别为 Issuer `http://127.0.0.1:5174/`、V/M `http://127.0.0.1:5176/v/cedar` 与 `http://127.0.0.1:5176/m`、Website `http://127.0.0.1:5175/`。三个端口是不同浏览器来源，`localStorage` 不跨端口共享；演示验证码只用于本机 Sandbox，不是真实认证。

## 测试、类型检查和构建

```powershell
cd apps/issuer
pnpm test
pnpm exec tsc --noEmit -p tsconfig.json
pnpm build
```

```powershell
cd apps/investor-portal
pnpm test
pnpm typecheck
pnpm build
```

```powershell
cd apps/website
pnpm exec tsc -b
pnpm build
```

Issuer 与 V/M 的浏览器联测脚本、OpenAPI 生成/校验和测试控制台脚本在 `docs/V1.1`。运行前先阅读对应报告和脚本依赖；脚本中的历史工作树路径不能未经核对直接当作生产命令。

## Issuer/V/M 统一演示

先在 `apps/issuer/` 与 `apps/investor-portal/` 安装依赖，再从仓库根目录运行：

```powershell
powershell -ExecutionPolicy Bypass -File docs\V1.1\DEMO\start-demo.ps1
```

脚本会构建 Issuer 与 V/M，并启动只监听 `127.0.0.1` 的演示宿主；默认访问 `http://127.0.0.1:8765/issuer`、`http://127.0.0.1:8765/v/cedar`、`http://127.0.0.1:8765/m`。同一浏览器配置文件、同一来源下的 `localStorage` 才能共享演示状态；不同端口或设备不共享。可用 `RWA_DEMO_PORT` 环境变量更改端口。Website 不在此宿主中，仍按上方命令独立启动。

## 开发边界

- 前端 Mock、localStorage、CDP 导入和测试控制台不等于后端服务。
- 不运行真实支付、钱包签名、法定登记、链上写操作或真实 Provider。
- 服务端工作从 [BACKEND-IMPLEMENTATION-BACKLOG.md](../V1.1/S08/engineering/BACKEND-IMPLEMENTATION-BACKLOG.md) 开始，并先补权限、数据权威、幂等和审计设计。
