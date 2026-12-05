# S06-C Chrome 回归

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
