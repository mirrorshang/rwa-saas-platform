# V1.1 前端整改夜间执行汇总（2026-12-11，持续更新）

## 基线与分支链

- 远端 `main`：`c4ba267babda5744ff4ad04df517579e78252291`。
- 规划 [PR #40](https://github.com/mirrorshang/rwa-saas-platform/pull/40)：Draft/Open/Unmerged，HEAD `ab0aa0c4de6d16d95cd6485a58c83ca522e6d2eb`；Batch 02 以该分支为 Base。
- 当前最高累计分支：`codex/v11-issuer-integration`（以 Batch 09 Issuer 通过的代码树为基础）；全部 Draft PR 保持 Open/Unmerged。自 Batch 05 起按用户最高要求仅整改 Issuer，V/M 和 Website 留待各端人工验收；已完成 Batch 不回改。

## 批次状态

| 批次 | 问题 | 分支 / Draft PR | 已知自动验证 | 未验证 / 人工复核 |
|---|---|---|---|---|
| 02 | V11-010/015/016/021/034/037 | `codex/v11-batch-02-frontend` / [#41](https://github.com/mirrorshang/rwa-saas-platform/pull/41) | [CI Run 16](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48652333899)：157/157 tests、TypeScript、Build PASS；本地相关域测试 48 PASS；`git diff --check` PASS | 浏览器截图、Console、视觉回归、产品负责人验收 NOT VERIFIED；状态 PARTIAL，详见 [Batch 02 报告](BATCH-02-EXECUTION-REPORT.md) |
| 03 | V11-008/052 | `codex/v11-batch-03-frontend` / [#42](https://github.com/mirrorshang/rwa-saas-platform/pull/42) | [Issuer Run 22](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48659460981)：158/158、TypeScript、Build PASS；[跨端 Run 4](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48659460813)：V/M 测试/TypeScript/Build、Website Lint/Build PASS | 浏览器截图、Console、视觉回归、产品负责人验收 NOT VERIFIED；状态 PARTIAL，详见 [Batch 03 报告](BATCH-03-EXECUTION-REPORT.md) |
| 04 | V11-007/009/014 | `codex/v11-batch-04-frontend` / [#43](https://github.com/mirrorshang/rwa-saas-platform/pull/43) | V11-007/014 本地相关 18/18 PASS；[Issuer Run 24](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48660895390) 自动测试、TypeScript、Build PASS | V11-009 用户授权后已实施，本地相关 11/11 PASS；[Issuer CI](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48696610406) 161/161 测试、TypeScript、Build PASS；浏览器、截图、Console、人工验收 NOT VERIFIED，详见 [Batch 04 报告](BATCH-04-EXECUTION-REPORT.md) |
| 05 | V11-026～032，Issuer | [#45](https://github.com/mirrorshang/rwa-saas-platform/pull/45)，`800f1cf01374f8489232f8c860c8ceaebbb37ee1` | Issuer 164/164、TypeScript、Build PASS | 浏览器截图、Console、人工验收 NOT VERIFIED；V/M/Website 延后 |
| 06 | V11-017～020，Issuer | [#46](https://github.com/mirrorshang/rwa-saas-platform/pull/46)，`ca241cb1d829b98e5be041f251612bf448b93689` | [CI Run 45](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48705499384)：175/175、TypeScript、Build PASS | 浏览器截图、Console、人工验收 NOT VERIFIED |
| 07 | V11-025/033/035/036/038，Issuer | [#47](https://github.com/mirrorshang/rwa-saas-platform/pull/47)，`c3dd4768f8355f0144e4b960f2c92cb33af8cfa8` | [CI Run 46](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48706606653)：测试、TypeScript、Build PASS | 浏览器截图、Console、人工验收 NOT VERIFIED |
| 08 | V11-039/043/044/045，Issuer | [#48](https://github.com/mirrorshang/rwa-saas-platform/pull/48)，`c47face8bea0e9be3cc808e8f03e0c799d554415` | [CI Run 47](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48708168314)：183/183、TypeScript、Build PASS | 余额、二维码、转出与生产证据源未接入；浏览器截图、Console、人工验收 NOT VERIFIED |
| 09 | V11-040/041/042，Issuer；V11-046 V/M 延后 | [#49](https://github.com/mirrorshang/rwa-saas-platform/pull/49)，`025510bb2bd0329639abc095c922df9d46af5643` | [CI Run 48](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48709452441)：183/183、TypeScript、Build PASS | 浏览器截图、Console、人工验收 NOT VERIFIED；历史 KYC/登记证据缺失显示待核实 |
| Issuer 集成补齐 | V11-039/044/045 页面筛选、退款尝试及转出预览 | `codex/v11-issuer-integration` / [#50](https://github.com/mirrorshang/rwa-saas-platform/pull/50)，HEAD `bb479a579aea531de84032019ea61de6a3149bf9` | [CI Run 52](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48711132455)：184/184、TypeScript、Build PASS | 真实钱包/签名、二维码、付款/退款/链上服务、人工验收 NOT VERIFIED |
| Issuer 独立收尾 | V11-039 地址二维码、V11-042 权益变动前后历史 | `codex/v11-issuer-history-finishing` / [Draft PR #51](https://github.com/mirrorshang/rwa-saas-platform/pull/51)，代码提交 `d319ca6d03039644c82e900ae0ec97a83dea22e8` | [CI Run 53](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48713023908)：190/190、TypeScript、Build PASS；本地定向 6/6，全量 187/189，另 2 个页面测试因缺少 `jsdom` 未运行 | 独立扫码、浏览器截图、Console、人工验收及生产服务 NOT VERIFIED |

## 未通过与风险

- Batch 02 首次 CI 因页面测试使用旧映射确认文案而失败；已更新测试并在 Run 16 复验通过。首次失败不计作成功证据。
- Batch 03 首次 Issuer CI 因页面测试仍断言旧 CNY 示例数值而失败；已修正。后续文案补丁曾修改债权 Token 映射的历史持久化字符串，导致 [Issuer Run 21](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48658980922) 失败；已恢复内部字符串并在页面预览转换为 USDT，最终 Run 22 复验通过。失败结果不计为通过。
- Batch 04 V11-009 先前因公开 DTO 边界被自动审批拒绝两次；用户现已明确授权按台账默认披露已填写模板字段，文件权限独立保留。改动已提交并通过新 CI；Batch 05 可引用本批自动门禁检查点，人工验收仍待产品负责人统一执行。
- 本地独立 worktree 尚无前端依赖和浏览器预览；产品页面视觉、Console 与截图不能由 CI 构建结果替代。
- 真实资金、托管、登记、Mint、退款、链上监听及生产 Gate 均不在本次前端实现范围，仍 NOT VERIFIED。
- 本机 `git push` 曾因连接重置失败；Batch 09 使用 GitHub 连接器提交，远端树与本地提交树 `59975e4cac2106d1f3a3f62a0b38135842cd37c4` 完全一致，提交 SHA 因父提交历史不同。Batch 08 已整理为相对 Batch 07 的 9 文件 PR，Batch 09 为相对 Batch 08 的 8 文件 PR。
- 截至累计 PR #50，Issuer 资金页面仍缺可信余额和二维码生成来源；普通转出只有受控预览表单，不能实际提交。独立收尾分支补 Sandbox 地址二维码，但生产地址归属与扫码仍需核验。真实链上和生产服务仍 NOT VERIFIED，不把自动化通过写成产品验收完成。

## 第二天人工验收顺序

1. 先查看最新累计分支和各 Draft PR，按 Batch 02→09 的相对 diff 与产品基线核对。
2. 对每批页面、字段、状态、异常与历史快照进行浏览器验收；补齐截图与 Console 证据，并复核台账状态。
3. 对资金显示逐项区分付款、托管、配售、登记、Mint、真实 Transfer、企业到账和退款；不得以 Mock 或 FundsReleased 代替实际到账。
4. 产品负责人批准后才考虑正式合并；本报告不代表 V1.1 全部交付完成。

## 本地启动与验证

最新累计工作树：`C:\Users\82623\.codex\worktrees\v11-issuer-integration\rwa-saas-platform`。在 `apps/issuer` 安装项目依赖后按 `package.json` 的 `dev` 脚本启动；本轮未在本机安装依赖或执行浏览器人工测试。已有远端 CI 执行依赖安装、自动测试、TypeScript 和 Build；项目未配置独立 Issuer Lint 脚本，Lint 标记 NOT VERIFIED。
