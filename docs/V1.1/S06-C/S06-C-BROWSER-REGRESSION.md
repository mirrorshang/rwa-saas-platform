# S06-C Chrome 回归

> 当前结果以末尾 2026-12-05 补充和 [S06 总报告](../S06/S06-CROSS-PLATFORM-BUSINESS-CLOSURE-REPORT.md) 为准。以下原 C 记录仅供历史追溯。

## 住宅

当前 S06-C Issuer 构建与独立 V/M 构建通过 Headless Chrome 正向回归，证据为 `evidence/S06-C/residential-browser-result.json`：

- 两个住宅交付持有人；
- Record Date 分配两项各 `1,000 U`；
- V Unknown 后阻断重复领取；
- V paid 重载保持已支付；
- M processing/paid 均阻断重复领取；
- Issuer 重载后两笔唯一支付、两笔收入、合计 `2,000 U`。

截图保存在同目录 `residential-v-unknown.png`、`residential-v-paid.png`、`residential-m-paid.png`、`residential-issuer-reconciled.png`。

## 债权

债权业务的 89/89 自动化、安全测试、12 期利息和本金对账均通过。原 S06-B 债权浏览器封装依赖旧 `joint-dubai-browser.mjs` 代码布局；在 S06-C 当前布局下未能无修改复用，不能把旧 Chrome 日志标为当前 S06-C 新执行。该项标记 `NOT VERIFIED`，需产品负责人将其作为收口前的独立人工复核项。
# 2026-12-05 当前证据补充

原C住宅记录错误绑定984af91，不能证明最终C源码；上方保留为历史。当前Issuer95fb0ce的实际Chrome住宅7/7（VM30e3468）、债权16/16（最终VM08a2659）已完成。VM最终唯一变化是本金按钮文案，住宅收益调用路径未变；按原SHA复用，不冒称住宅在新VM上重跑。完整操作、断言、业务ID、截图、错误及前置数据在`../S06/evidence/final-20261205/`。页面异常0；Console住宅24/债权26，外部字体CSP与favicon404；关键截图1440视口无横向溢出。当前债权本金两端截图已取得并实际查看，“领取本金”及已付后防重复已验证。详情见[S06总报告](../S06/S06-CROSS-PLATFORM-BUSINESS-CLOSURE-REPORT.md)。

---
