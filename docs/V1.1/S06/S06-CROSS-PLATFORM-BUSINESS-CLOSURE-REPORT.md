# S06 三端跨平台业务闭环总报告

日期：2026-12-03。工作树：`codex/s06-cross-platform-closure-audit`。业务基线：Issuer `de07069376eedfdf7b7f51fcfd028ea2ff0dead9`；V/M 业务基线 `30e3468ab19a1f709dc128f2b8246dce53865a42`；S05 审计材料基线 `91b2a94d31c91561293e4cb98c91d6a509438204`。仅新增审计材料，未改业务源码、V/M、S04/S05 或 PR。

## 结论

- 住宅：Issuer → V → M Listing → V/M 认购 → Issuer 订单/持有人 → Issuer 租金分配 → V/M Claim，**PARTIAL/PASS（已完成的 Sandbox 路径）**。
- 债权：正式 Issuer 资产可创建并保存；当前独立场景未完成权益 Ready、Offering 和 V/M 认购，**BLOCKED**。原因是控制台外部扫描结果绑定准备场景原始文件，不能为新建正式资产文件返回结果；原始权益草稿一次切换模板后缺少投资者本金，正式检查拒绝。未绕过。
- 生产能力：真实 KYB/KYC、法律文件原件及签署、钱包签名、USDT 实收、链上部署、法定登记、生产支付均 **NOT VERIFIED**。

## 住宅实际证据

同源发布快照 `PUB-OFF-3001`；Issuer/ V/M 同源资产展示。V/M Listing 经过待审、拒绝、批准、暂停后状态符合规则；M 暂停隐藏新入口但历史订单保留，V 不受 M 暂停影响。V Alice 与 M Carol 通过正式账户/KYC 页创建订单，各 100 Token×10 U；控制台仅返回付款、配售、登记、交付外部结果。Issuer 对账显示 `ORD-3001/3002`、`HOL-3001/3002`，各 100 法定权益及 Token。住宅租金批次 `HSP-3001`、分配批次 `DST-1001`，Alice/Carol 各领取 1,000 U；Alice 原 Claim `0d687dad-136a-4fec-a3a6-a1409ae06f50` 经同一请求先 Unknown 后成功，Carol 请求 `03b3f3e7-93fb-4e5e-a9f5-dc8148920284` 成功。

## 证据与限制

浏览器驱动：`evidence/S06/combined-browser.cjs`；住宅日志：`combined-session.json`；债权补验日志：`debt-session.json`。Chrome 158 headless、独立 Profile、住宅端口 57638、债权端口 59327/63136。业务 JS 错误未发现；日志中的 Google Fonts CSP 和早期宿主静态资源 404 为测试宿主噪声，已单独保留。截图编号见 `evidence/S06/`。

S06 总体结论：**PARTIAL，等待产品负责人审核；不进入 S07。**
