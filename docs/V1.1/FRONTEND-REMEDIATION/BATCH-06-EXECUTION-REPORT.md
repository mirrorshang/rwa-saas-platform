# Batch 06 前端整改执行记录（2026-12-11，进行中）

## 范围与基线

- 台账 §6.8：V11-012、V11-017、V11-018、V11-019、V11-020。
- 独立分支 `codex/v11-batch-06-frontend` 从 Batch 03 已通过的检查点建立。Batch 04 的 V11-009 已由用户授权并在独立 PR #43 实施，本分支仍不包含 Batch 04 变更；后续累计集成须处理该分叉。

## 当前实现

| 问题 | 状态与证据 |
|---|---|
| V11-012 | 部分实现：资产资料检查仅在 Draft 显示；Ready 且无权益结构时引导配置；权益 Draft 时引导继续完善且不显示新建 Offering；权益 Ready 且资产 Ready 时显示新建 Offering；真实 Offering 存在时才显示关联发行。新建权益结构的资产列表仅包含 Ready Asset，保留已有草稿编辑。尚待浏览器状态流转验收。 |
| V11-017 | 部分实现：Issuer 新草稿从股份数量、投资者 USDT 本金或收益参与比例派生权益总量，移除重复输入；新版收益参与比例采用最多 8 位小数的精确映射，原 `mappingSchemaVersion: 2` 快照语义不改；披露 DTO 输出百分比映射与每 Token 比例。Website Issuer Workspace、V/M 页面实测与历史发布回归尚未完成。 |
| V11-018 | 前端 Mock 已实施：Issuer 住宅多图上传、拖动及按钮排序、首图封面、移除、详情回显；图片与法律文件分开。确认发行时由原有 `structuredClone(asset)` 固定图片及顺序，发布 DTO 只从确认快照导出；V/M 列表取首图、详情展示图集，非法数据 URL 拒绝。Issuer 8/8、V/M 13/13 针对性测试及跨端 CI PASS；浏览器与人工验收待核对。 |
| V11-019 | 未实施。当前 Issuer Mock Asset 仅有 Draft/Ready 和版本号，保存时可替换当前记录，确认发行引用后直接禁止编辑；尚不满足批准的新 AssetVersion、Preparing 与删除保护全流程。不得把当前版本号视为完整版本历史。 |
| V11-020 | 部分实现：权益详情从真实 Offering、配售与有效预留计算逐期权益容量和百分比，Draft 不占用，释放未售容量只扣一次；对缺快照、容量不一致提示核对。历史发行与版本记录按真实引用展示，完成权益检查仅在 Draft 显示。共享容量账本、完整操作布局及 Active 后续发行尚未实现。 |

## 变更文件

- `apps/issuer/src/App.tsx`、`index.css`、`data.ts`、`v11Instrument.ts`、`issuerModule01.ts`、`v11PublishedDisclosure.ts`、`instrumentCapacityView.ts`：阶段入口、类型专属映射、住宅图片、披露、逐期容量、版本记录与检查按钮。
- `issuerPage.fixture.mjs`、`issuerPage.test.mjs`、`v11Instrument.test.mjs`、`v11Disclosure.test.mjs`、`instrumentCapacityView.test.mjs`、`apps/investor-portal/src/publishedDisclosure.test.mjs`：页面、映射、容量与图片披露回归。
- `apps/investor-portal/src/{domain.ts,publishedDisclosure.ts,redesign.tsx,redesign.css}`：V/M 首图、图集及图片来源校验。
- `docs/PRODUCT/V1.1-PRD-DELTA.md`、`docs/V1.1/S08/engineering/DATA-DICTIONARY.md`、本报告及夜间汇总。

## 验证与风险

- `git diff --check` PASS；容量改动后相关权益、披露、发行及容量模块 Node 测试 26/26 PASS。
- 首次 [Issuer Run 27](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48691578731) 157/158，失败为页面流程测试仍查找旧按钮文案；已更新测试中的两处资产入口和两处 Offering 入口，并新增 Ready 后不显示资料检查的断言，待复验。首次失败不作为通过证据。
- [Issuer Run 28](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48691925159) 对入口与版本提示检查通过：自动测试、TypeScript、Build PASS；该结果早于权益映射修改，不能作为映射提交的最终门禁。
- [Issuer Run 29](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48693056783) 158/159，页面流程测试在切换债权草稿到股权模板后仍按旧通用总量保存，未填写股数导致草稿未保存；测试已改为填写股权自身的股份数量，待复验。该失败不计为通过。
- [Issuer Run 30](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48693366809) 对 V11-017 映射提交自动测试、TypeScript、Build PASS。
- 本轮 V11-018 图片提交： [Issuer CI](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48697215791) 163/163、TypeScript、Build PASS；[跨端 CI](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48697215795) V/M 81/81、Build，以及 Website Lint/Build PASS。浏览器流程、Console、截图、页面实际视觉效果与人工验收 NOT VERIFIED；独立工作树未安装依赖，截图路径：无。
- 本批状态 PARTIAL。V11-017/018/019/020 尚不满足完整验收，不得作为 Batch 07 的已通过依赖；台账保持待统一整改。
