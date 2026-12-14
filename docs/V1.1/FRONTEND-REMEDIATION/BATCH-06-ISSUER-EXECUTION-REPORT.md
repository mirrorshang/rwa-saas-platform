# Batch 06 Issuer 资产与权益结构整改记录（2026-12-11）

## 范围与基线

- 依据 Batch 05 Issuer 累计分支、已批准问题台账 V11-017～020 与 QA-RULE-002/004；本批只实施 Issuer，V/M、Website 延至各自人工验收；已完成批次不回改。
- 仅前端、Mock 状态与产品/工程文档；无真实服务端、合约、资金或发布部署。

## 实施

| 条目 | Issuer 结果 |
|---|---|
| V11-017 | 权益类型专属条款及精确 Token 映射；旧记录不自动改写。 |
| V11-018 | 住宅多图、排序、首图封面；确认时按图片顺序固定快照。 |
| V11-019 | Asset Draft/Preparing/Ready 编辑、旧版本保留、Ready 退回 Preparing、下游复核、草稿引用过期阻断确认、无引用删除；详情更多操作承载删除。 |
| V11-020 | 按真实 Offering 分期展示权益容量；权益版本、状态、历史引用和删除门禁；确认/发布快照保留；发布后 Active，剩余容量可新建下一期。 |

## 变更文件

- Issuer：`apps/issuer/src/{App.tsx,data.ts,index.css,issuerModule01.ts,issuerModule02.ts,assetLifecycle.ts,assetLifecycle.test.mjs,instrumentLifecycle.ts,instrumentLifecycle.test.mjs,instrumentCapacityView.ts,instrumentCapacityView.test.mjs,v11Instrument.ts,v11Instrument.test.mjs,v11PublishedDisclosure.ts,v11PublishedDisclosure.test.mjs}`。
- 文档：`docs/PRODUCT/{V1.1-PRD-DELTA,V1.1-JOINT-BUSINESS-FLOW}.md`、`docs/ENGINEERING/V1.1-DATA-SCHEMA-DIFF.md`、`docs/V1.1/{ISSUER-V1.1-ENGINEERING-HANDOFF,S08/engineering/DATA-DICTIONARY}.md`、本报告。

## 验证与验收边界

- 新增资产/权益生命周期定向 Node 测试 6/6 PASS；`issuerModule01` 回归 20/20 PASS。
- 本地全套 Node 测试 167/169 PASS；两项依赖 `jsdom` 的页面测试因独立工作树未安装依赖，在模块加载阶段失败，尚不能记为代码失败或通过。`git diff --check` PASS。
- TypeScript、Production Build、完整页面测试及浏览器人工验收：待 CI / 后续人工核验。PR 保持 Draft，不合并 main，不关闭台账。
