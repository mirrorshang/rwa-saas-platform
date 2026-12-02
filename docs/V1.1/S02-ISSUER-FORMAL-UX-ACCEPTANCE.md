# S02 正式页面 UX 独立验收

日期：2026-12-02。范围：获批 S02 受影响页面；不是 S04 全站验收。结论：本地产品/UI 范围 PASS，生产能力 NOT VERIFIED。

## 修改与依据

以获批 S01-A-01 afc4f382 和 S01-A V/M 3757deed 为基础，原 S02 草稿保全及冲突合并见 S02-S03-BASELINE-INTEGRATION.md。原草稿目录保持不动。

Issuer 修改 App.tsx、index.css、index.html：正式 Free 准入和服务状态、帮助/消息文字按钮、空态下一步、橙黑视觉、产品标题。仅显示层翻译 Sandbox 状态；原状态枚举、权限、金融规则未改。

V/M 修改 redesign.tsx、AccountPage.tsx、formalCopy.ts/test、index.html；基线整合中的 SubscriptionPage、OrdersPage、PostInvestmentPage、InvestorContentPage、investorContent 也纳入页面核对。正式页面去开发说明，保留四步认购及原文件授权/版本校验；缺少法律原件不生成下载。标注为示例的字段显示待正式披露，不能删除示例标签后当作真实事实。

## 文案对照与入口隔离

详见 S02-PAGE-COPY-MATRIX.md 及 evidence/S02-20261202/copy-changes.json。
- 演示环境顶栏 → 删除；Free 内部预览 → 可准备企业资料和资产草稿。
- 本机数据/工程说明 → 业务状态、核对原记录与联系支持。
- 投资者 Token → 份额；request ID → 用户业务引用。
- 无原件 → 正式文件原件尚未提供 / 文件暂不可查看，无下载入口。
- 账户/认证/签署/付款未开放 → 明确不能办理环节及返回项目入口，不生成真实成功结果。
- Issuer Token 专业导航按批准架构保留；DemoConsole、/demo、demo=1 仅隔离本机路径保留至 S03。普通导航无测试入口。

## 工程结果与命令

从 Issuer 树执行 `node docs/V1.1/s02-s03-check.mjs S02`。脚本分别在 apps/issuer、apps/investor-portal 执行所有 src/*.test.mjs、tsc --noEmit、vite build。build 输出到工作树外独立目录。

Issuer 74/74、V/M 87/87（含新增文案保护测试），两端 TypeScript 和 Vite Build 退出码均 0。正式页面门控 7/7，独立控制台 9/9。命令及完整输出见 commands.json、gate-commands.json 和对应 txt。

随后只复核最后受影响的 Issuer 页面测试 1/1、两端 tsc/build，均退出 0；命令见 issuer-recheck-commands.json、vm-recheck-commands.json。未重复无关全套测试。

## 真实 Chrome 证据

同目录 evidence/S02-20261202/：
1. chrome-1796190249910：70 页面，1280/1440/1920；原始结果 FAIL（企业登记号显示 DEMO），保留不改写。页面 URL、正文、按钮和截图均记录于 result.json；无 Console Error、无横向溢出。此批另发现详情侧栏 Token，已修正显示映射。
2. issuer-recheck-1796190489782：最终首页、企业页、发行准备三宽度及帮助/消息实际点击，11 页面 PASS；node docs/V1.1/s02-issuer-recheck.mjs。
3. vm-detail-recheck-1796190614626：最终 V/M 住宅详情三宽度，6 页面 PASS。该次通过 Node inline 脚本调用 s02-s03-browser-kit；最终源码同等复现路径见 s02-browser.mjs 的详情路线。未声称 inline 命令原文已留存。

代表路由：/issuer、/company、/issuance-readiness/OFF-3001；/m、/v/harbor、/m/opportunities/residence-01、/v/cedar/opportunities/debt-01、/m/account、/m/subscribe/residence-01/documents、/m/investments、/m/disclosures（实际完整地址以 result.json 为准）。已目视最终详情、首页、账户、Claim、认购文件页、无原件详情：无明显遮挡/错位。

使用隔离 Chrome profile、页面状态 Fixture；不能替代完整发行或资金闭环。非同源请求由 CDP 拦截（含字体请求），没有连接生产服务。

## 限制与待后续验证

历史两条 SPV 仍隔离。真实授权文件服务、生产身份/资金/法律/链上服务 NOT VERIFIED；不确定 AED 换算、法定本金映射、Claim 重试规则。剩余全站组合/长文本/完整异常流程进入 S04，由产品负责人另行授权。S03 将迁移现有测试能力，当前未删除。

## 提交定位

本报告随 S02 独立提交；精确 Commit SHA 由后续 S03 联合交接报告记录，避免自引用 SHA。未推送，未修改 PR。
