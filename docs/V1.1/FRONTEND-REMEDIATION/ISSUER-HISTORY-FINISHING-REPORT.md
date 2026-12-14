# Issuer 独立收尾候选报告

基线：`codex/v11-issuer-integration`；本分支 `codex/v11-issuer-history-finishing`。已完成 Batch 02～09 与累计 PR #50 均保持原样。本次仅补 Issuer V11-039 钱包地址二维码和 V11-042 可追溯权益变动列表；未修改 V/M 或 Website。

## 变更文件与验收

| 文件 | 变更 | 验收重点 |
|---|---|---|
| `apps/issuer/src/issuerWalletQr.ts`、`App.tsx` | 本地编码钱包地址二维码；只在已验证的 OP Mainnet 钱包详情展示，标注 Sandbox。 | 用独立扫码器核对 42 字符完整地址；核对钱包状态、网络、USDT 合约。二维码不代表入账或生产收款。 |
| `apps/issuer/src/holderHistory.ts`、`App.tsx` | 从固定 Offering 权益版本、配售登记、已确认转让和已付本金清偿生成前后权益数量、时间、来源和状态。 | 来源缺失、顺序错误或最终余额不一致时显示待核实；Token 不替代权益登记；旧 Record Date 快照不改变。 |
| `issuerWalletQr.test.mjs`、`holderRightsHistory.test.mjs` | 地址编码回读、格式位和权益历史通过/拒绝场景。 | 测试不代替独立扫码和浏览器人工验收。 |
| 台账、PRD Delta、流程、S08 字典与交接、夜间总报告 | 记录实际候选实现及生产边界。 | 旧批次报告保持历史原样。 |

本地定向测试 `6/6`、`git diff --check` 通过。本地全量测试 `187/189` 通过；两个页面测试因本工作树缺少 `jsdom` 依赖而无法运行，不能计为通过。[Draft PR #51](https://github.com/mirrorshang/rwa-saas-platform/pull/51) 的代码提交 `d319ca6d03039644c82e900ae0ec97a83dea22e8` 在 [CI Run 53](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/48713023908) 完成 `190/190` 测试、TypeScript 和 Build。浏览器页面截图、Console、二维码独立扫码、产品负责人人工验收未执行，均 `NOT VERIFIED`。可信钱包余额、MPC/Signer、真实转出、链上和法定登记 Provider 仍未接入；历史数据缺证据时不伪造权益变动。
