# V1.1 Batch 01 Issuer 整改验收记录

- 验收基线：`origin/main` `49cdbb6d79b8e1fec83a991982200008d77ca479`。
- 隔离环境：独立 Worktree；Issuer 构建产物仅在本机 `127.0.0.1:8768` 预览。演示助手验证时只在未跟踪的 `dist/index.html` 临时开启演示标记，正式源码和测试环境均未修改。
- 日期：2026-12-10。截图使用预置的虚构杉衡资本演示数据。

## 逐项验收

| 问题 | 结果与证据 |
| --- | --- |
| V11-004 | 套餐当前卡片至方案区 24px，方案区至历史区 24px，Free/Standard 顶部及高度对齐；[套餐订阅](03-subscription.jpg)。 |
| V11-005 | 顶栏右侧帮助、消息、身份、退出依次排列；身份菜单显示当前企业与演示账号并可退出，消息弹层与帮助提示仍可用。退出后返回演示登录页；演示助手桌面位于侧栏外，窄屏成为页面末尾工具而不覆盖业务卡片；[工作台](01-global-shell.jpg)、[身份菜单](02-account-menu.jpg)、[桌面演示助手](09-demo-assistant.jpg)、[窄屏全页](10-mobile-shell.jpg)、[退出结果](08-logout.jpg)。 |
| V11-006 | 资产列表顶部仅显示全部资产 6、Ready 6；「债权规模」已移除；[资产列表](04-asset-list.jpg)。 |
| V11-011 | 住宅文件末项与资料检查操作区相距 20px；检查按钮仍在原区块；[住宅详情](05-residential-detail.jpg)。 |
| V11-013 | 新建资产保持单页 55 个输入/选择控件，无 `.form-progress`；分区标题保留且「资产基础信息」已强化；[新建资产](06-asset-create.jpg)。 |
| V11-022 | 发行管理 7 个业务表头与批准名称逐一一致，无整页水平溢出；[发行列表](07-offering-list.jpg)。 |
| V11-023 | 列表标题为「已匹配金额 / 剩余目标」；示例首期 500 × 100 U = 50,000 U，最终匹配 1,000 U，剩余 49,000 U。源码中的最终匹配付款筛选与剩余目标公式未改；[发行列表](07-offering-list.jpg)。 |
| V11-024 | 首期示例第二行显示实际 `instrumentId` 对应「深圳安居住宅租金收益首期权益 · 收益参与权 · v1」，其余期次同样按 ID 关联；缺失关联时显示明确缺失提示；[发行列表](07-offering-list.jpg)。 |

## 工程检查

| 检查 | 实际结果 |
| --- | --- |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit`：通过。 |
| Issuer 单元测试 | `node --test src/*.test.mjs`：128/128 通过。 |
| Issuer 构建 | `node node_modules/vite/bin/vite.js build`：通过；现有构建仍提示单个 JS 包大于 500 kB。 |
| Lint | 项目 `package.json` 未配置 Lint 脚本，未执行。 |
| 差异检查 | `git diff --check`：通过。代码修改仅在 Issuer 的 `App.tsx` 和 `index.css`，未修改 V/M、公共数据结构、接口、付款筛选、金额公式或状态转移。 |

## 验收边界

本地浏览器截图和现有自动化证明当前演示数据及页面行为；真实生产后端、其他浏览器与产品负责人独立复测尚未验证。Batch 01 保持待产品负责人复核，以上记录不表示人工验收已关闭。
