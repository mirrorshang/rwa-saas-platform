# S05 证据索引与复核记录

证据目录：`evidence/S05-VM/`。生成时间以各 JSON `generatedAt` 或文件修改时间为准；本文件不替代原始截图和日志。

## 原始记录

| 文件 | 内容 | 复核结果 |
| --- | --- | --- |
| `browser-run.json` | 独立 V/M 公共页面、三种 PC 宽度、筛选空态/恢复、账户/法律页记录 | 87 条；Console Error 0；overflow 0 |
| `joint-exploration.json` | 独立测试宿主的账户、KYC/MPC、四条认购、付款异常、退款 Mock 状态、reorg、投后、消息、工单、M/V 退出重登与历史订单 | 138 条；Console Error 0；overflow 0；无脚本异常；1 条仅测试宿主 favicon 404（不属于业务接口） |
| `public-run-console.log` | 公共脚本 stdout/stderr | 已完成，未见未处理异常 |
| `joint-run-console.log` | 联测脚本 stdout/stderr | 已完成，未见未处理异常 |
| `browser-run.json`、`joint-exploration.json` 中的 `route` | 页面实际 URL | 与页面清单逐条对照；脚本错误路由已排除并重跑 |

## 证据分组

- `m-*.png`、`v-*.png`：公开页面、账户、法律页及三种宽度视觉证据。
- `joint-m-*.png`、`joint-v-*.png`：账户隔离、KYC/MPC、报价、文件、付款、进度、订单、持仓、收益、Claim、消息、工单。
- `joint-operations-*.png`：统一测试控制台初始/启用、投资者模块及渠道控制证据。
- 同名 JSON 记录按钮、表单输入、页面正文、错误及溢出；不要从截图中的乱码反推业务字段，UTF-8 JSON 为准。

## 验证命令

```text
node --check scripts/s05-browser-audit.mjs
node --check scripts/s05-joint-browser.mjs
node -e "const j=require('./evidence/S05-VM/browser-run.json'); console.log(j.counts)"
node -e "const j=require('./evidence/S05-VM/joint-exploration.json'); console.log(j.records.length,j.error)"
git diff --check
git status --short --branch
```

实际结果：两个脚本语法通过；公共 87 条记录、联测 138 条记录；两者 Console Error 与水平溢出均为 0。联合记录另捕获 1 条测试宿主 `/favicon.ico` 404，业务页面/接口未见网络失败。此前构建/测试阶段已有 V/M TypeScript、Vite Build、92/92 测试通过记录；本次复核环境的 `npm`/`pnpm` 启动器缺少 Corepack 目标文件，重跑命令被环境阻断，未将该阻断误写成源码失败。证据只存于独立 S05 分支，未推送 GitHub。

## 重要证据规则

1. 旧 `docs/V1.1/evidence`、历史自动化或其他分支截图只能作为背景，不可作为本次 S05 当前构建的 PASS。
2. 控制台“应用 Mock 结果”是本机隔离 UI；页面状态显示“已完成/已登记/已交付”时仍须结合法定效力待核实提示，不能写成真实资金或法律事实。
3. 账户、订单和 Claim 记录含随机本地 ID；报告只显示为证据定位，不作为生产编号。
