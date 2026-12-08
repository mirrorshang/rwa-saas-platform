# 生产就绪边界

本分支是 V1.1 前端工程交付和服务端开发交接。页面、Sandbox、Mock、localStorage、浏览器截图、候选 API 或测试控制台结果，不能单独证明生产能力。

## 当前可引用的能力

- Issuer、V 和 M 的前端页面与本机 Mock 流程。
- S06/S07 已记录的前端安全守卫、异常状态和历史展示。
- S08 的字段、状态机、API/Data Contract 和服务端待办。
- S10 的版本边界、决策追溯和 V1.5/V2.0 候选路线。

## `NOT VERIFIED` 能力

以下能力必须由后端、法务、合规、安全和运维证据重新验收：

- 真实 KYC/KYB Provider、人工复核、过期和 Unknown 回写。
- 电子签署、文件原件存储、病毒扫描、授权下载和撤权审计。
- 真实钱包创建、钱包绑定、Signer/托管和交易签名。
- OP Mainnet USDT 合约支付、链上最终性、余额不足、重复支付和对账。
- 配售、法定登记、持有人名册和真实 Token 发行/交付。
- 生产 Claim、收益账、本金账、Record Date 快照和跨进程幂等。
- P 审核、M 独立 Listing 决议和生产运营权限。
- 数据库迁移、备份、灾备、密钥管理、告警、Provider 重试和人工核查。

## 工程约束

- 账户、租户、Issuer、V、M 和 P 的权限边界必须由服务端权威判断。
- 金额、币种、单位、时区和汇率依据必须显式建模；不能从页面文案推断。
- Draft、Ready、Published、Listing、Payment、Allocation、Registration、Token、Claim 和 Unknown 必须保持可审计状态转移。
- 订单、支付、Provider、发行和 Claim 必须有幂等键、审计记录、失败/Unknown 处理和恢复路径。
- 未完成真实验证前，交付报告和 PRD 继续使用 `NOT VERIFIED`，不得写成“已上线”或“生产完成”。
