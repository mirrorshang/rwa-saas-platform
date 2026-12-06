# S06-A-DEBT-FIX-REPORT

## 修改

- `apps/issuer/src/App.tsx`：Draft 权益显示“修正当前权益草稿”；债权存续页按 Record Date 提供持有人快照入口；到期退出页提供到期快照入口。既有 `createHolderSnapshot`、Offering 快照和本金校验未放宽。
- `apps/issuer/src/issuerPage.test.mjs`：保留 Draft 修正入口回归。
- `docs/V1.1/S06-A/s06a-test-host.mjs`：审计专用宿主支持固定债权端口，便于恢复同源测试数据。

## 验证

Issuer 自动化 77/77；本轮定向页面回归 12/12；TypeScript 与 Vite Build PASS。未修改 V/M、S04、S05 或 PR。
