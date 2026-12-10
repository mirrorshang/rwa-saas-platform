# Batch 03 前端整改执行记录（2026-12-11，待最终 CI 与人工验收）

## 范围与基线

- 问题：V11-008、V11-052；依据产品台账、`DEC-V1.1-DIVIDEND-USDT-ONLY-20261211`、直接股权 UI-Ready PRD 和 V1.1 PRD Delta。
- 分支：`codex/v11-batch-03-frontend`，从 Batch 02 的 `fc8149187e3e4d16b5039ac2c2577a06c7b06cca` 建立。

## 已实施的前端候选

| 范围 | 变化 | 历史与业务状态 |
|---|---|---|
| Issuer 住宅资产 | 新建金额固定 USDT、移除四个币种选择；独立虚构 USDT 示例值；新增 `moneySchemaVersion: 2` | 旧 AED/CNY 原值保留，旧非 USDT 住宅暂只读，不做无依据换算 |
| Issuer 股息 | 新草稿与批次只接受有决议依据的 USDT 批准总额；表单移除原币、汇率、日期及换算依据；历史外币草稿阻止重新生成 | 资格、登记日快照、分配、扣项、备付、Claim 规则未变；旧批次显示历史提示 |
| Issuer 租金 | 两处新上报/候选表单直接使用 USDT 收入和扣项，不再手工换算；旧原币资产阻止新换算上报 | 旧原币报告保留原金额及汇率记录 |
| V/M 与 Website | 价格、最低认购、订单、持仓、退款及资金页面的金额文案统一标注 USDT；V/M 公共金额格式化器显示 USDT | 历史原币披露仍按原币显示，不改变付款或交付状态 |

## 变更文件

- 代码：`apps/issuer/src/App.tsx`、`assetMoney.ts`、`data.ts`、`equityDividend.ts`、`issuerModule04.ts`；`apps/investor-portal/src/domain.ts`、相关页面；`apps/website/src/issuerPortfolioV1.ts`、相关 Issuer Workspace 页面。
- 金额口径补齐：`apps/issuer/src/v11AssetTemplates.ts`、`directEquity.ts`，`apps/investor-portal/src/data.ts`，`apps/website/src/offeringDomain.ts`、`issuerSharedWorkV1.ts`。债权 Token 映射的持久化历史字符串仍保留 `U`，页面预览以 USDT 展示；直接修改规范化字符串会破坏已有债权快照安全校验。
- 测试：`assetMoney.test.mjs`、`equityDividend.test.mjs`、`issuerModule04.test.mjs`、`s06cSafety.test.mjs`、`issuerPage.fixture.mjs`、`issuerPage.test.mjs`；新增 `.github/workflows/frontend-v11.yml`，将 V/M 与 Website 纳入 PR 门禁。
- 文档：正式 `V1.1-PRD-DELTA.md`、S08 Issuer/V/M 使用手册、S08 数据字典、本报告和夜间总报告。

## 实际验证

| 检查 | 结果 |
|---|---|
| Issuer 金额、股息、租金及资金安全相关 Node 测试 | 53/53 PASS |
| V/M 投资者端 Node 测试 | 80/80 PASS |
| 完整 Issuer Node 测试 | 156 PASS、2 NOT VERIFIED；本地缺 `jsdom`，两项页面测试未启动 |
| `git diff --check` | PASS |
| Issuer CI | [Run 20](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48658381949)：158/158 tests、TypeScript、Build PASS；后续金额文案补丁需再次复验 |
| V/M 与 Website CI | [Run 2](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48658382152)：V/M 测试、TypeScript、Build；Website Lint、Build 均 PASS；后续金额文案补丁需再次复验 |
| 浏览器业务流程、Console、截图 | NOT VERIFIED；尚无可运行本地预览 |
| 产品负责人验收 | 待人工完成，不关闭台账 |

## 交付与后续

- 本地 Commit `28525c4b`、`d36c4d58`、`db437d3c`；对应 GitHub API 提交 `2b7d1f21d4d54cb9c1334ab008385c05136ca781`、`2c8882a01fb7bd8a4dd8fe99e038726b7cd78487`、`67a12a078fd5778f6dad907dc7480c115a7ca548`。Draft PR [#42](https://github.com/mirrorshang/rwa-saas-platform/pull/42)。最新文案补丁提交待补录。
- 初次 Issuer CI [Run 18](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48657664545) 因页面测试仍断言旧 CNY Mock 数值失败；已修正，Run 20 复验通过。首次失败不作为通过证据。
- 金额文案补丁 [Run 21](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48658980922) 因直接改动债权 Token 映射持久化字符串导致历史债权安全校验失败；已恢复该内部字符串，48 项债权/分配安全测试在本地复验 PASS，完整 CI 待重新运行。Run 21 不作为通过证据。
- 当前状态：PARTIAL。需通过完整 CI，并补浏览器截图、Console 和人工核对。Batch 04 与本批金额实现有共享页面，待自动门禁通过后再叠加。
