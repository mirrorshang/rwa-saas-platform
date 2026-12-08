# S04-A-VERIFY-02 最终浏览器补验报告

日期：2026-12-03（Asia/Shanghai）
结论：**BLOCKED**。本轮恢复了 S03 隔离测试宿主，但文件选择器自动化无法把 Sandbox PDF 交给正式文件控件，住宅发行闭环未完成；不得判为 PASS。

## 1. 基线

- 分支：`codex/s04a-issuer-fix`。
- 本轮开始 HEAD：`2acc319a313ce90e8521483a6c40d835e12bfca3`，其父提交为修复基线 `de07069376eedfdf7b7f51fcfd028ea2ff0dead9`。
- `2acc319` 仅新增 `docs/V1.1/S04-A-VERIFY-FINAL-BROWSER-REPORT.md`，不含业务源码。
- S03 宿主 `docs/V1.1/s03-test-host.mjs`、控制台 `docs/V1.1/joint-test-console.html`、桥接 `docs/V1.1/s03-console-bridge.ts` 均由当前分支追踪。
- 开始时仅有两份未跟踪的本轮宿主包装脚本；无已修改的业务源码。

## 2. 环境恢复与实际路由

原 `61752/61753` 未监听，故没有继续使用。当前 S04-A 构建产物为 `apps/issuer/dist/index.html`（相对 `./assets` 路径）。用现有 S03 控制台及本轮包装脚本启动仅监听 `127.0.0.1` 的隔离宿主；随机端口为住宅 `60663`、债权 `60664`、运营 `60665`、异常 `60666`。`/test-console` 与 `/issuer` 在住宅同源可正常渲染。宿主使用一次性会话 cookie、只读 HTTP 方法和独立场景存储；没有接入生产服务。

本轮启动还曾在 `60322` 启动一个包装脚本，但 `/issuer` 返回 `Invalid path`，随即停止该实例。`60663` 修正了该路径问题。没有改动 S03 工作树或业务源码。

## 3. 本轮浏览器操作（IAB；真实桌面 Chrome 未完成）

| 步骤 | 路由 / 操作 | 实际结果 |
| --- | --- | --- |
| 1 | `60663/test-console` 启用联合测试并点“准备住宅关联资料” | 创建虚构 Dubai Property A LLC 企业及资产草稿；KYB 仍为草稿、Free、无钱包。 |
| 2 | `60663/issuer` 正式页面 | 首页真实渲染，显示 1 项资产、0 项 Ready、Free 门控。 |
| 3 | 正式页面“企业管理 → 企业资料与 KYB” | 五步 KYB 表单显示预置的虚构企业资料。 |
| 4 | 在正式表单点击三次“保存并继续” | 企业基本信息、业务信息、关联人员步骤均完成，进入第 4 步“证明材料”。 |
| 5 | 正式 `input[type=file]` | 浏览器可触发 `filechooser` 事件，确认支持多文件与 `.pdf/.png/.jpg/.jpeg`。对 Sandbox 文件 `C:\common_attachment\s04a-fictional-registration.pdf` 执行选择时，浏览器会话长时间挂起后过期；回查正式页面仍在第 4 步，未显示文件已选。 |
| 6 | Console Error | 本轮正式页面标签读取到 `[]`，即 0 条 error 级记录。 |

本轮可操作的是 Codex IAB 浏览器；桌面 Chrome 因 Windows 锁屏无法激活，因此不满足用户要求的真实桌面 Chrome 证据。浏览器自动化工具未返回可落盘的本轮页面截图；没有把工具界面的预览图或历史 PNG 冒充本轮证据。文件选择失败后没有提交 KYB，也没有通过控制台直接写入通过状态。

## 4. 验收项状态

| 验收项 | 状态 | 原因 |
| --- | --- | --- |
| S03 测试控制台与正式页面同源启动 | PASS | `60663/test-console`、`60663/issuer` 均真实渲染并共享住宅场景。 |
| 住宅资产 Ready、权益 Ready、Offering 草稿 | BLOCKED | 当前虚构企业 KYB 文件未能由正式文件控件选入，无法合法通过前置门控。 |
| 未授权阻断 → 草稿修正 → 公开文件上传/扫描 → 重检 → 确认 → 快照 | BLOCKED | 未到达该流程；不可沿用上一轮截图或用测试函数代替。 |
| 历史版本、确认保护及防重复发行 | NOT VERIFIED | 未生成本轮发行确认。 |
| 日期四类正式表单输入 | NOT VERIFIED | 本轮未到权益正式表单。 |
| 非债权模板文案正式页面检查 | NOT VERIFIED | 本轮未进入各资产详情。 |
| 定向自动化、TypeScript、Build | 本轮未重跑 | 上一轮 `28/28`、TypeScript、Build PASS 仅作历史基线；不能替代本轮浏览器闭环。 |

## 5. 阻断与后续条件

阻断已从旧端口不可用缩小到当前浏览器文件选择器对本机文件的传递。正式控件和 `filechooser` 事件可见，但 `setFiles` 未完成；桌面 Chrome 所在 Windows 会话显示锁屏，无法接管系统文件对话框。恢复条件是可操作的桌面会话或稳定的真实 Chrome 文件选择器，然后继续从正式 KYB 第 4 步选择虚构 PDF。无需改业务代码，也不能绕过文件授权、KYB 或发行确认。

生产法律文件、真实 KYB/KYC、钱包签名、资金、法定登记、链上部署和真实 Provider 均 **NOT VERIFIED**。未推送 GitHub，未修改 PR #22/#23、V/M、S04、S05、V1.0 Frozen 或产品规则；未进入 S06。
