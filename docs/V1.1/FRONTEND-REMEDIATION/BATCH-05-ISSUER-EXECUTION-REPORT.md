# Batch 05 Issuer 发行表单整改记录（2026-12-11）

## 范围与基线

- 范围：V11-026～032 的 Issuer 前端与 Mock 确认/披露数据；产品负责人已要求后续各 Batch 只做 Issuer。V/M、Website 留到各端人工验收时整改；Batch 02～04 已交付内容不回改。
- 基线：Batch 04 累计分支、问题台账已确认 A01～A08、正式 V1.1 PRD/DEC；不修改收益计算、资金或生产服务。

## 实施

| 问题 | Issuer 结果 |
|---|---|
| V11-026/027 | 预期年化回报单入口，未提供/单值/区间三模式；按资本增值口径显示收益率或总回报率，非股权拒绝资本增值；有依据的 0、负值有效，空值、非有限数及倒置区间拒绝。债权合同固定利率仍独立展示。 |
| V11-028 | 一份收益测算说明和依据文件引用；测算价格由当前发行价经主动核对记录，改价后确认受阻。旧分字段草稿可编辑，旧快照不迁改。 |
| V11-029 | 风险摘要只录一次；发行风险 PDF 须公开、可引用、有版本方能确认。新测算和公开投影取同一摘要，旧快照原有风险字段保留。 |
| V11-030/031 | 新建数量、USDT 单价、最低额、起止日期为空；演示填充独立。最低额按分计算，须为单价正整数倍且不超过本期目标；保存和确认双重校验。 |
| V11-032 | 单页四区；关联权益结构展示资产、名称及剩余 Token；默认选择已验证企业钱包，保存复核有效性；草稿与确认快照提示改为通俗文案。 |

## 变更文件

- Issuer：`apps/issuer/src/{App.tsx,index.css,data.ts,issuerModule01.ts,offeringAmount.ts,offeringAmount.test.mjs,v11Disclosure.ts,v11Disclosure.test.mjs,v11PublishedDisclosure.ts}`。
- 文档：`docs/PRODUCT/{V1.1-PRD-DELTA,V1.1-JOINT-BUSINESS-FLOW}.md`、`docs/ENGINEERING/V1.1-DATA-SCHEMA-DIFF.md`、`docs/V1.1/{ISSUER-V1.1-ENGINEERING-HANDOFF,V1.1-PUBLIC-FIELD-MAPPING}.md`、`docs/V1.1/S08/engineering/DATA-DICTIONARY.md`、本报告。

## 验证与验收边界

- 针对性 Node 测试 10/10 PASS；本地 Issuer 全套 162/164 PASS。另两项页面测试因工作树缺少 `jsdom` 在加载阶段失败，不能记为代码失败或测试通过。本地未安装依赖。
- `git diff --check` PASS。[Issuer CI Run 40](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48700858685)：164/164 测试、TypeScript、Production Build PASS。首次 CI 因页面测试仍使用旧字段名失败；已更新测试并复验通过。
- Issuer 浏览器流程、Console、截图、产品负责人手工验收：NOT VERIFIED。截图路径：无。
- V/M、Website 页面适配与人工验收：按用户最新范围延后；不能将本批 Issuer 检查解释为跨端通过。PR 保持 Draft/Open/Unmerged，不关闭问题台账。
- 独立提交 `385fa910`、`1d941a73`；Draft [PR #45](https://github.com/mirrorshang/rwa-saas-platform/pull/45)，Base 为 Batch 04 最新分支。
