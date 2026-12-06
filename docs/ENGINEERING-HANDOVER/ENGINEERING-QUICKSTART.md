# 工程师快速开始

以下命令来自当前分支的应用配置。三个前端应用分别安装依赖；仓库没有根级 `package.json`。

## 获取代码

```powershell
git clone https://github.com/mirrorshang/rwa-saas-platform.git
cd rwa-saas-platform
git checkout release/v1.1-engineering-handover-20261206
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
pnpm dev -- --host 127.0.0.1 --port 5174
```

```powershell
cd apps/investor-portal
pnpm dev -- --host 127.0.0.1 --port 5176
```

```powershell
cd apps/website
pnpm dev -- --host 127.0.0.1 --port 5175
```

Issuer 和 Website 的本地端口来自仓库 README；Investor Portal 的 Vite 默认 host 配置在其 `package.json`，端口可按本地联测需要指定。Issuer Mock 状态写入当前浏览器源的 `localStorage`。官网演示验证码和 V/M 联测验证码只用于本机 Sandbox，不能当作真实认证。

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

构建两个前端后，可运行当前仓库内的隔离测试宿主：

```powershell
$env:RWA_LOCAL_TEST_ONLY = '1'
node docs/V1.1/s03-test-host.mjs
```

脚本只绑定 `127.0.0.1`，需要一次性会话 URL；它拒绝生产 API 请求。若需先按联测入口重建两个带路径前缀的构建，可运行 `node docs/V1.1/s02-s03-check.mjs JOINT`，再启动测试宿主。

## 开发边界

- 前端 Mock、localStorage、CDP 导入和测试控制台不等于后端服务。
- 不运行真实支付、钱包签名、法定登记、链上写操作或真实 Provider。
- 服务端工作从 [BACKEND-IMPLEMENTATION-BACKLOG.md](../V1.1/S08/engineering/BACKEND-IMPLEMENTATION-BACKLOG.md) 开始，并先补权限、数据权威、幂等和审计设计。
