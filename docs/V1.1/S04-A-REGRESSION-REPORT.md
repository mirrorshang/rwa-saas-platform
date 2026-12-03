# S04-A 回归报告

## 自动化与构建

- Issuer 自动化：77/77 PASS。
- TypeScript `tsc --noEmit`：PASS。
- Vite 生产构建：PASS；仅有 chunk 大小和 sourcemap timing 提示。

## 真实 Chrome

- 首页/企业准入门控：2/2 PASS。
- 住宅正式 KYB 五步、资产 Ready、权益 Ready：PASS。
- 未授权披露确认阻断：PASS；阻断包含“缺少已授权公开的版本化权益文件”。
- Console 业务错误：0；测试宿主 CSP/字体请求被拦截，列为环境噪声。

## 未完成

本轮真实 Chrome 未完成“修正权益草稿→公开权益文件→重新检查→确认发行”的最后闭环；代码与单测覆盖该入口。债权完整发行沿用 S04 既有真实 Chrome 证据，未修改 V/M 或共享 DTO。

结论：S04-A 修复范围回归通过；产品验收仍 PARTIAL，不能标记 V1.1 全部通过。
