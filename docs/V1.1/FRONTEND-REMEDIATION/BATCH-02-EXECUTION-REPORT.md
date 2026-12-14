# Batch 02 前端整改执行记录（2026-12-11）

## 基线与范围

- 基线：`main` c4ba267babda5744ff4ad04df517579e78252291；规划 PR #40 的 HEAD ab0aa0c4de6d16d95cd6485a58c83ca522e6d2eb（Draft/Open/Unmerged）。
- 问题：V11-010、015、016、021、034、037。Batch 01 已合并事项、金额/资金计算、发行 Gate 和生产服务不在本批改动范围。

## 实施

| 问题 | 页面与变更 | 当前验收口径 |
|---|---|---|
| V11-010 | Issuer 住宅详情合并为「房产信息」，先房产事实、后租赁与收益；去掉住宅的重复公开字段预览 | 核对字段值与原资产记录一致，文件权限不变 |
| V11-015 | Token 映射确认移至计算结果后、核心协议上传前，勾选与说明同行 | 数量或核心文件变更后原确认失效，未确认不能 Ready |
| V11-016 | SPV 未选择占位改为「请选择」 | 只保留两种正式选项，必选和条件字段不变 |
| V11-021 | 列表删除无目标的发行准备入口；详情入口仅作用于当前 Offering | V11-038 的同页整合仍属 Batch 07 |
| V11-034 | 详情采用业务名称及状态对应的版本标签；认购日期标注 UTC+8 | Draft、Confirmed、Published 三态核对 |
| V11-037 | 详情整理为四个主要内容区，普通说明不再使用警告式卡片，操作集中于末尾区 | 桌面与窄屏检查卡片、长文、文件和操作 |

## 文件

- `apps/issuer/src/App.tsx`、`apps/issuer/src/index.css`：页面与样式。
- `docs/PRODUCT/V1.1-PRD-DELTA.md`：本批界面口径。
- `docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md`、`ISSUER-V1.1-OPERATION-GUIDE.md`：操作说明。
- `docs/BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md`：实施跟踪；问题保持人工验收待确认。

## 验证状态

| 检查 | 结果 |
|---|---|
| `issuerModule01`、`issuerModule02`、`assetMoney`、`v11Instrument`、`v11Disclosure` 单元测试 | 48 PASS |
| 完整 Issuer CI | [Run 16](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48652333899)：157/157 tests PASS；TypeScript PASS；Build PASS |
| `issuerPage.test.mjs` 本地 | NOT VERIFIED：本地缺少 `jsdom`；同项在 CI 中 PASS |
| Lint | NOT VERIFIED：`apps/issuer/package.json` 未配置 lint 脚本 |
| 页面截图、Console Error、浏览器交互与视觉回归 | NOT VERIFIED：独立 worktree 尚无可运行的本地预览；不能以 CI 测试替代 |
| `git diff --check` | PASS |
| 产品负责人页面验收 | 待第二天人工验收，不提前关闭台账 |

## 交付状态

- Git Commit SHA：`880e9cd79db3a919195929794fac1188482ccde9`（实现）；`7b60077f43146a257cb27fdedee647c0f993f512`（页面回归测试）。
- Draft PR：[Batch 02 #41](https://github.com/mirrorshang/rwa-saas-platform/pull/41)，Open/Unmerged。
- 当前批次：PARTIAL；自动门禁通过，但页面截图、浏览器 Console 与人工验收未完成。Batch 03 的金额规则不依赖本批的视觉布局，可在保留该限制的情况下继续叠加；不得将本批记作产品验收 PASS。
