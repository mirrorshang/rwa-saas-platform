# Batch 04 前端整改执行记录（2026-12-11）

## 范围与基线

- V11-007、V11-009、V11-014；从 Batch 03 自动门禁通过的累计分支建立 `codex/v11-batch-04-frontend`。
- 正式依据为问题台账、V1.1 PRD Delta 与现有资产模板/公开 DTO。

## 实施与阻断

| 问题 | 结果 |
|---|---|
| V11-007 | 资产列表合并为「资产价值」列；住宅显示第三方评估及日期，债权显示未偿本金及核对时点，零值保真；其他模板缺估值时显示未提供。详情资产约定价格不变。 |
| V11-014 | 收益参与权分配频率加入每季度、每半年、每年，与原每月并列；债权付息选项不变。 |
| V11-009 | BLOCKED。拟移除逐项公开字段选择并在公开 DTO 默认包含已填写模板字段时，自动审批连续两次拒绝，理由为可能扩大敏感字段暴露、现有测试按旧白名单断言。已核对台账授权和 `authorizedPublicFile` 独立文件权限；仍需用户确认后才能处理，不绕过拒绝。现有逐项授权行为未更改。 |

## 变更文件

- `apps/issuer/src/App.tsx`、`assetValue.ts`、`assetValue.test.mjs`。
- `docs/PRODUCT/V1.1-PRD-DELTA.md`、本报告与夜间汇总。

## 验证与交付

- 本地资产价值、权益频率/规则与披露回归 Node 测试 18/18 PASS；`git diff --check` PASS。
- [Issuer CI Run 24](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48660895390) 自动测试、TypeScript、Production Build 均 PASS；本地工作树未安装依赖，未在本地完成这三项。
- 浏览器流程、Console、截图及产品负责人验收 NOT VERIFIED；截图路径：无。
- 代码提交：本地 `d145445e`；同 Git tree 远端 `38daf3666639f8a4cad299a70570c13a115e51ea`。Draft [PR #43](https://github.com/mirrorshang/rwa-saas-platform/pull/43)（Open/Unmerged）。
- 本批状态 PARTIAL/BLOCKED；V11-009 未实施，不能作为 Batch 05 的完整通过依赖。V11-007/014 的已改状态仍待人工验收，不关闭台账。
