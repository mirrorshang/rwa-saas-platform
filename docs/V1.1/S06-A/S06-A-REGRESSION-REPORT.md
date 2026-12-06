# S06-A-REGRESSION-REPORT

- Issuer 自动化：77/77 PASS。
- 定向业务/模块测试：12/12 PASS（包括债权计划、快照、批次、Claim 幂等与本金保护）。
- TypeScript：PASS。
- Vite Build：PASS（仅 chunk size warning）。
- 浏览器：Chrome 158.0.8127.91，独立 headless profile，Issuer/V/M/S03 控制台真实页面操作完成；证据见 `evidence/S06-A/`。
- Console：未发现业务 JS 异常；记录了 Google Fonts CSP 拦截及 favicon/不存在 `/wallets` 的 404，均与债权状态无关。

本轮没有重新执行住宅完整闭环；保留原 S06 住宅证据引用。
