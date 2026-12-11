# Batch 04 前端整改执行记录（2026-12-11）

## 范围与基线

- V11-007、V11-009、V11-014；从 Batch 03 自动门禁通过的累计分支建立 `codex/v11-batch-04-frontend`。
- 正式依据为问题台账、V1.1 PRD Delta 与现有资产模板/公开 DTO。

## 实施与阻断

| 问题 | 结果 |
|---|---|
| V11-007 | 资产列表合并为「资产价值」列；住宅显示第三方评估及日期，债权显示未偿本金及核对时点，零值保真；其他模板缺估值时显示未提供。详情资产约定价格不变。 |
| V11-014 | 收益参与权分配频率加入每季度、每半年、每年，与原每月并列；债权付息选项不变。 |
| V11-009 | 用户明确授权后已实施：移除资产表单逐项公开勾选，六模板已填写字段默认进入确认快照的公开 DTO，旧 `publicFields` 不再过滤；证明文件继续经 `authorizedPublicFile` 单独控制。原自动审批两次拒绝记录保留。 |

## 变更文件

- `apps/issuer/src/App.tsx`、`assetValue.ts`、`assetValue.test.mjs`、`v11PublishedDisclosure.ts`、`v11Disclosure.test.mjs`、`assetMoney.test.mjs`。
- `docs/PRODUCT/V1.1-PRD-DELTA.md`、`docs/ENGINEERING/V1.1-{API-DIFF,DATA-SCHEMA-DIFF}.md`、`docs/V1.1/{V1.1-PUBLIC-FIELD-MAPPING,V1.1-OPERATION-GUIDE,V1.1-UI-CHANGE-MATRIX,ISSUER-V1.1-ENGINEERING-HANDOFF}.md`、`docs/V1.1/S08/engineering/DATA-DICTIONARY.md`、本报告与夜间汇总。

## 验证与交付

- 原 V11-007/014 本地相关测试 18/18 PASS；本轮 V11-009 针对性 Node 测试 11/11 PASS；[Issuer CI Run 36](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48696610406) 161/161 测试、TypeScript、Production Build PASS；`git diff --check` PASS。
- V11-007/014 的 [Issuer CI Run 24](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48660895390) 自动测试、TypeScript、Production Build PASS；V11-009 新提交已在 [Issuer CI Run 36](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48696610406) 复验通过。本地全量 Node 测试 159/161 通过，另两项页面测试因工作树缺少 `jsdom` 无法加载，不能记为代码测试通过。本地未安装依赖。
- 浏览器流程、Console、截图及产品负责人验收 NOT VERIFIED；截图路径：无。
- 既有代码提交：本地 `d145445e`，同 Git tree 远端 `38daf3666639f8a4cad299a70570c13a115e51ea`；本轮 V11-009 远端代码提交 `fc6e11fd9d4398fb810aa6ae4e8888a9c5b1f6fa`。Draft [PR #43](https://github.com/mirrorshang/rwa-saas-platform/pull/43)（Open/Unmerged）。
- V11-007/009/014 已有本地实现；完整 CI 已通过；页面验收及产品负责人复核仍未完成，可作为 Batch 05 的自动门禁依赖，仍待人工验收，不关闭台账。
