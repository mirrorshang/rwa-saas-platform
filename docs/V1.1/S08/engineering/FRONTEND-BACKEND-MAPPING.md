# 前后端业务对象映射

## 1. 端到端对象链路

```text
Tenant → KYB → Asset/AssetVersion → Instrument/InstrumentVersion
       → Offering/OfferingSnapshot → IssuanceTask → PublicationSnapshot
       → Listing → InvestorAccount/KYC/Wallet → Order/Payment
       → Allocation/Registration/TokenDelivery → HoldingSnapshot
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
| 支付 | `MockPayment` | PaymentIntent、PaymentObservation、Reconciliation | 外部引用、金额和状态 |
| 配售/登记 | `allocation` 等 | Allocation、Registration、TokenDelivery | 事务一致性和顺序 |
| 持仓 | `Holding` | Holding、HoldingSnapshot | 当前持仓与历史快照分离 |
| 收益/本金 | `MockDistribution` | IncomeBatch、PrincipalBatch、Entitlement | Record Date、备付和金额 |
| Claim | `joint claim events` | ClaimRequest、ClaimAttempt、ClaimResult | 原批次、原订单和幂等 |
| 消息/客服 | `messages`、`tickets` | Message、Ticket、TicketMessage | 账户/渠道权限 |

## 3. Sandbox 与生产边界

前端当前使用 localStorage、sessionStorage、测试宿主、Fixture 和本机控制台。服务端实现时必须重新定义鉴权、事务、权限、持久化、事件、重试和审计，不能直接把前端键名当数据库设计。
