# Batch 08 Issuer 资金页面实施记录

依据：`V1.1-FUNDS-AND-SETTLEMENT-UI-READY-PRD.md`、`DEC-V1.1-FUNDS-20261211` 和问题台账 V11-039、V11-043～045。按用户最新最高要求，本批只修改独立 Issuer 应用；Website Issuer Workspace 留待其人工验收时整改。历史数据、截图和旧文档不回写。

## 改动与验收口径

| 问题 | 本批 Issuer 实现 | 人工验收重点 |
|---|---|---|
| V11-039 | 钱包总览、收款地址、网络、USDT、选中钱包交易记录；可信余额源缺失时显示待核实；普通转出保留受控入口但不模拟提交。 | 复制地址、历史 Offering 固定钱包；真实余额、二维码、转出 Provider 仍需接入与生产验证。 |
| V11-043 | 移除募集款结算菜单及活跃页面；旧 `/funds?tab=募集款结算` 跳转收款页并提示取消。 | 旧 URL、不再出现可结算余额、领取、划拨申请。 |
| V11-044 | 收款页区分付款、合约托管、配售、登记、Mint、实际 Transfer、企业到账与同步；缺证据显示待核实。 | 同交易、合约、固定钱包、USDT Token、金额、Chain ID、最终性及 Log 去重。 |
| V11-045 | 退款与异常只读；原付款和订单、退款意图、授权、交易状态分别展示；Unknown 查询原任务。 | 无企业发起、批准、重试、手工确认退款按钮。 |

`Payment.status=最终匹配` 只表达旧 Mock 付款匹配，不证明托管或企业到账。`fundsView.ts` 仅在可追溯证据齐全时投影成功；旧 Mock 记录不生成链上交易 Hash、余额或退款成功。`FundsReleased` 若存在仅作辅助事件，不代替 ERC-20 Transfer。

## 验证与限制

- 本地 `node --test src/fundsView.test.mjs`：证据、缺项、Unknown、重复 Transfer Log 等定向测试通过。
- 全量页面测试、TypeScript 和 Build 以本批 Draft PR 的远端 CI 结果为准；人工浏览器验收未执行。
- 真实钱包余额、MPC/Signer、链上事件、支付托管、退款服务和定时同步均未接入，保持 `NOT VERIFIED`。无可信余额时不展示虚构余额或总估值；普通转出不能提交。Website 与 V/M 未整改。
