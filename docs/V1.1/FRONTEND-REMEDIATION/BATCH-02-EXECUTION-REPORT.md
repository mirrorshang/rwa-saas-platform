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
| `issuerPage.test.mjs` | NOT VERIFIED：本地缺少 `jsdom`，测试在依赖加载阶段失败 |
| TypeScript、Lint、Build、页面截图、Console Error、浏览器交互与回归 | NOT VERIFIED：独立 worktree 尚无依赖和可运行预览；不得视为 PASS |
| `git diff --check` | PASS |
| 产品负责人页面验收 | 待第二天人工验收，不提前关闭台账 |

## 交付状态

- Git Commit SHA：待提交。
- Draft PR：待创建。
- 当前批次：PARTIAL；缺浏览器与构建验证。后续批次须以前一批可确认的前端分支为基线，不能将上述 NOT VERIFIED 改写为 PASS。
