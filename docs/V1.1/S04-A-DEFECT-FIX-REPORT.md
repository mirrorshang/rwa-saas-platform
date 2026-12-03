# S04-A 缺陷修复报告

日期：2026-12-03。工作树：`codex/s04a-issuer-fix`。基线：`8a7684cb4851e8526e86943d18e0b89845465ca1`。

## 结果

- P1 文件授权恢复：修复了未确认 Offering 草稿引用权益时的死锁；已确认/已发布 Offering 仍不可覆盖。
- P2 日期：增加严格 ISO `YYYY-MM-DD` 校验；异常日期不得 Ready。
- P2 文案：非债权使用“资产价值 / 规模”和“未提供”；“未偿本金”只用于企业借款债权。

## 浏览器证据

真实 Chrome 完成住宅正式 KYB、Sandbox 审核/Standard/钱包投影、资产 Ready、权益 Ready。Offering 内部/待扫描披露文件确认时阻断，文案明确缺少版本化公开权益/发行披露文件。证据在 `evidence/S04-A/`。

## 限制

真实法律文件、真实 KYB/KYC、资金、钱包签名、法定登记、链上和 Provider 仍 NOT VERIFIED。测试宿主拦截 Google Fonts，产生 CSP 记录；未发现业务 JS 错误。
