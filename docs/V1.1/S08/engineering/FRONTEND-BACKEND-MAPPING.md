# 前后端业务对象映射

## 1. 端到端对象链路

```text
Tenant → KYB → Asset/AssetVersion → Instrument/InstrumentVersion
       → Offering/OfferingSnapshot → IssuanceTask → PublicationSnapshot
       → Listing → InvestorAccount/KYC/Wallet → Order/PaymentIntent/EscrowObservation
       → Allocation/Registration → DeliveryReleaseIntent(Mint + USDT Transfer；可选 FundsReleased 业务事件)
       → WalletTransaction/Reconciliation → HoldingSnapshot
       → IncomeBatch/PrincipalBatch → Claim → Message/Ticket
```

## 2. 页面到服务端对象

| 页面/模块 | 前端对象 | 服务端对象 | 主要权威 |
|---|---|---|---|
| 企业资料/KYB | `KybStatus`、企业资料 | Tenant、KYBCase、KYBDocument | 服务端审核状态和审计 |
| 资产 | `Asset`、`BusinessFile` | Asset、AssetVersion、FileObject、FileGrant | 事实版本、授权和文件版本 |
| 权益 | `Instrument`、`ExistingSpv` | Instrument、InstrumentVersion、LegalParty、SPVRelation | 法律条款、主体和映射确认 |
| Offering | `Offering`、`OfferingSnapshot` | Offering、OfferingVersion、PublicationSnapshot | 确认时冻结的版本快照 |
| 发行准备 | `ReadinessReport` | ReadinessCheck、IssuanceTask | 当前版本指纹和任务幂等 |
| 发布 | `PublicationSnapshot` | Publication、PublicDisclosure | 渠道白名单和不可变公开版本 |
| M 上架 | `localListing` | ListingApplication、ListingReview、Listing | P 审批和 M 展示 |
| 账户/KYC | `AccountRecord` | InvestorAccount、KYCApplication、KYCResult | 渠道/统一账户隔离 |
| 钱包 | `MpcStatus`、钱包选择 | Wallet、WalletVerification、WalletBinding | 钱包归属、验证和权限 |
| 认购 | `MockOrder` | Order、Quote、DocumentAcknowledgement | 价格版本、文件版本和幂等 |
| 支付/托管 | `MockPayment` | PaymentIntent、PaymentObservation、EscrowRecord、ChainEvent | 付款进入支付合约托管、订单匹配及链上最终性 |
| 配售/登记 | `allocation` 等 | Allocation、Registration | 有效配售与登记先于 Mint；登记类型/权威来源可追溯 |
| Mint/资金释放 | `TokenDelivery`、`MockPayment` | DeliveryReleaseIntent、MintEvent、USDT Transfer Log、可选 FundsReleasedEvent | 同一链上交易原子 Mint + USDT Transfer；企业到账核验 Token、from、to、金额及最终性；FundsReleased 若存在仅作关联证据 |
| 企业钱包收款 | 钱包交易记录 | WalletTransaction、ChainEvent、ReconciliationCheckpoint | 只依据企业钱包实际 Transfer 事件确认到账；定时核验补同步 |
| 退款 | `refund` 状态 | RefundIntent、RefundObservation | 平台授权服务处理，Issuer 只读查看，默认退回原付款地址 |
| 持仓 | `Holding` | Holding、HoldingSnapshot | 当前持仓与历史快照分离 |
| 收益/本金 | `MockDistribution` | IncomeBatch、PrincipalBatch、Entitlement | Record Date、备付和金额 |
| Claim | `joint claim events` | ClaimRequest、ClaimAttempt、ClaimResult | 原批次、原订单和幂等 |
| 消息/客服 | `messages`、`tickets` | Message、Ticket、TicketMessage | 账户/渠道权限 |

## 3. Sandbox 与生产边界

前端当前使用 localStorage、sessionStorage、测试宿主、Fixture 和本机控制台。服务端实现时必须重新定义鉴权、事务、权限、持久化、事件、重试和审计，不能直接把前端键名当数据库设计。
