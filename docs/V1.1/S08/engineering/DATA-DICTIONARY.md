## Issuer 1.1.0 最终字段补充与权威入口

现行业务定义以[正式PRD](../../../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)为准；本字典继续是唯一详细工程字段字典，下方旧日期记录保留。

| 源字段/投影 | 现行语义与校验 |
| --- | --- |
| Offering.confirmationSnapshot.walletAddress / wallet网络与类型 | 固定企业到账目标，按地址忽略大小写筛选；当前默认钱包不可追改 |
| Payment.escrowEvidence / deliveryEvidence / refundEvidence | 各笔付款独立，链+Hash+Log唯一；托管、同交易Mint/Transfer、退款原付款授权分别核验 |
| reportProjection / issuerAnalytics / fundsSummary | 同源对象范围/期间/asOf，当前余额不按期间回推；未知与0分开 |
| tokenContractInventory | 兼容权益归一，Token/各轮认购关系，Mint/current/disposed按Token分列，禁止跨Token总份数 |
| fulfillmentTasks / batchOperationView | 固定合同派生计划/当前任务，future不当应付；企业操作状态不替代逐人实付和本金清偿 |
| fundedMicro / openedAt / eligibleHolderIds / source / scope | 升级分配批次备付/开放/资格/来源隔离门禁，旧批次按原兼容校验 |
| issuerStatus(domain,value) / issuerDate | 按域中文状态；UTC+8原精度，原值/毫秒/事件身份保留；细表见[显示规范](../../../PRODUCT/V1.1-ISSUER-FINAL-DISPLAY-SPEC.md) |

所有接口候选均PROPOSED — NOT IMPLEMENTED；生产租户权限、真实资金与事件不可由浏览器本地值授信。

---

# V1.1 字段字典

## 2026-12-13 人工验收第一轮字段实施

- Asset.details.monthlyRentAmount：合同月均租金，选填；netRentAmount：整个物业的参考月净租金，Ready必填且0有效，不直接用于实际分配；netRentPeriod：必填YYYY-MM参考月份，旧netRentCheckedAt仅保留历史读取，不在新表单录入。
- Asset.details.frequency：租金收取周期（按月/按季度/按半年/按年），与Instrument.terms.frequency独立，不自动覆盖后者。Asset.images至少一张有效图才可Ready或用于新发行；新上传实际解码，多图顺序及首图封面保留。
- Offering复核：Draft读取拟引用版本，版本缺失明确阻断、不静默换新；确认后读取固定确认/发布快照。责任声明绑定确认资料指纹，资料变化即失效。
- rwa-v11-issuer-sites：本地受控公开网站映射，schemaVersion=1、issuerId（企业登记标识）、slug、name、logo（图片dataURL）、publications（已发布公开DTO+当前phase/paused/effectiveEnd/capacity/businessDate）、issues。不包含用户账户、投资者身份及内部账本，不构成生产租户隔离方案。
- 已保存slug可为固定发布身份提供当前网站别名，不改写原发布快照；旧文字Logo只作缺图兼容，不冒充已上传图片。正式域名与生产存储另行交接。

见[本轮报告](../../FRONTEND-REMEDIATION/ISSUER-FINAL-MANUAL-ROUND1-FIX-REPORT.md)，历史定义及冻结原文保留。

## 2026-12-13 Issuer 投后字段补充（当前实现）

| 字段 / 投影 | 定义与约束 |
|---|---|
| RentReport.amountBasis | 新记录固定 property-net-v1，缺失的旧未确认报告须重新核实，不直接套新公式 |
| assetId / sourceReportId | 物业身份 / 同物业同期间共用源报告；不同期次引用同源，不复制全额池 |
| periodFrom / periodTo / recordDate | 收益期间起止 / 固定有效登记日期，彼此独立 |
| sourceAmount / deductionsU / netU | 整物业收入USDT / 扣项 / 净收益；新记录无FX录入，最多6位小数 |
| propertyRentAllocation | 固定合同及登记映射→绝对参与比例；净收益×比例，不把已售比例归一；BigInt微USDT，最大余数、同余按holderId |
| debtPrincipalView | authorized参考上限 / registered原有效登记 / paid有效最终本金支付 / outstanding实际未偿；缺源undefined而不是0 |
| DistributionBatch.createdAt / confirmedAt | 本次实际创建 / 待复核→已确认提交时间；旧历史不回填，不以Record Date代替确认时间 |
| Activity.sourceRef / actor / version / reason / offeringId | 原意图或源对象 / 最小脱敏操作者 / 权益版本（有来源时）/ 原因 / 期次关联 |
| reportProjection.query / asOf | type、assetId、offeringId、from、to统一scope；UTC+8日期；asOf为当前投影时间，非历史期末余额 |
| Token证据投影 | 原任务、业务对象、登记、钱包、hash、独立Log/区块/最终性；缺钱包、合约身份或Mint区块不得判最终一致 |

权益单位按房地产合同参与%、债权USDT名义本金、普通股股数展示，Token份数独立。字段可选不等于可推断：旧事实缺源须明确待核实。详见[最终交付报告](../../FRONTEND-REMEDIATION/ISSUER-POST-INVESTMENT-FINAL-DELIVERY-REPORT.md)。

## 2026-12-12 当前Issuer增量（已授权同步）

| 字段/投影 | 当前定义 |
|---|---|
| Offering.phase / effectiveOfferingPhase | 七主状态；旧记录兼容计算，列表/筛选/详情/操作共用。 |
| Offering.pause | issuer/system、原因、时间和解除时间；Active叠加，不释放容量。 |
| Offering.effectiveEnd / lifecycleHistory | 当前截止及变更原因、前后值、操作人、时间；不覆盖原end及快照。 |
| ReadinessGroup.result | PASS/PENDING/BLOCKED/UNKNOWN；passed仅兼容旧记录。 |
| confirmationSnapshot.walletStatus | 新快照固定验证状态；钱包类型、地址、网络、版本同样固定，历史缺值不回填。 |
| equity.recipient / collectionBasis | 可选历史字段，当前不录入、不作必填guard；新股/老股均企业钱包。 |
| fundsSummary | 原账去重的只读投影；UTC+8各事件时点，当前托管快照不回推历史。 |
| holderExportRows | 当前筛选内脱敏引用、权益版本/独立单位、Token、历史/来源，不含姓名邮箱证件。 |
| SandboxWalletLedger.authorizations | 原授权请求及响应；失败/Unknown不扣款，Unknown阻断新转出并查询原请求。 |

完整语义见[同步附录](../../FRONTEND-REMEDIATION/ISSUER-FINAL-CLOSURE-PRODUCT-ADDENDUM.md)，不是已部署数据库结构；下方历史字段记录保留。

## 普通股增量字段（2026-12-10，候选）

| 对象 | 字段 | 语义与约束 |
|---|---|---|
| Asset.details | `equityMode`, `investee`, `issuedShares`, `shareRegisterDate` | 只支持发行企业直接普通股；总股本须为正整数，核对日不得晚于业务日，主体与当前企业一致。完整外部股东名册保持内部文件权限。 |
| Asset.capitalVersions[] | `issuedShares`, `checkedAt`, `evidence`, `registrationIds`, `registeredSharesAtVersion` | 企业外部股本证明版本；历史版本不可覆盖，更新时核对已捕获的平台登记 ID 和股份总额。 |
| Instrument | `totalRights`, `tokenCap`, `used` | 每份对应股份为 `totalRights/tokenCap`，须为正整数；`used` 为未释放的确认容量，不等于已登记股数。 |
| Offering.equity | `transaction`, `authorizedShares`, `capitalVersion`, `recipient`, `collectionBasis`, `seller` | 交易方式仅 `new_issue` 或 `existing_share_transfer`；老股 `seller` 只记录本次出售方身份依据、已核持股、可转让授权、核对日及来源。 |
| Offering | `releasedCapacity` | 到期后一次性释放的未售 Token 份数。出现该字段时须是已结束普通股确认发行、0 至本期容量的整数，且已登记及待核实订单容量不得被释放。 |
| Holder | `effectiveAt`, `rights`, `registration` | 有效登记日决定股本和股息资格；审计更新时间另存。登记前不得增加 T/R/E 或股息。 |
| Distribution.equityDividend | 决议、登记日、支付日、全体合资格股份、平台快照、外部汇总、USDT 批准总额 | 股息唯一金额单位为 USDT；已批准总额按全体合资格股份分配；只计算平台个人明细，外部仅汇总。六位小数和尾差确定性冻结，不提供外币或汇率换算。 |
| EquityAnnouncement | 草稿版本、受众、附件、发布版本 | 公开受众随 Listing；已登记股东受众保留历史权益访问；发布版本不可覆盖。 |

以上是前端原型与服务端候选字段，不是已部署数据库结构。批准产品范围及实际验收状态分别见正式普通股 PRD 与 [交付核对记录](../../EQUITY/EQUITY-01-FINAL-DELIVERY-REPORT.md)。

类型为“候选服务端”时，表示服务端实施需要确认，不表示当前已有数据库字段。

## 1. 核心对象

| 对象/字段 | 含义 | 类型/单位 | 必填与校验 | 可编辑 | 来源 |
|---|---|---|---|---|---|
| `assetSchemaVersion` | 资产结构版本 | 整数 | 新建 V1.1 为 `2` | 否，版本化 | Asset |
| `Asset.images[]` | 住宅展示图片，数组顺序即展示顺序，首图为封面 | `{id,name,dataUrl}[]`（仅前端 Mock） | 仅 JPG/PNG/WebP；与法律文件分开，确认时随 Asset 固定快照 | 草稿可排序/移除 | Issuer 住宅资产表单 |
| `PublishedOfferingDisclosure.asset.images[]` | 已确认住宅图片公开快照 | `{src}[]` | 只取确认时的 Asset 顺序；非住宅为空 | 否 | Publication 固定 DTO |
| `publicFields` | 历史逐字段授权记录，V11-009 后不参与 V1.1 公开字段筛选 | 字符串数组 | 旧值保留，不回填 | 否 | 新规则按六模板白名单与已填写值导出；文件权限独立 |
| `assetVersion` | 资产事实版本 | 整数 | 发布时固定 | 草稿可编辑 | AssetVersion |
| `moneySchemaVersion` | USDT 金额结构版本 | 整数 | V1.1 新金额为 `1`；金额单位统一 USDT | 否 | 资产模板 |
| `agreedPrice` | 住宅约定价金额（USDT） | 十进制字符串 | USDT 正金额；不得由估值推断 | 是，草稿 | 资产事实 |
| `appraisal` | 住宅估值金额（USDT） | 十进制字符串 | USDT 金额 | 是，草稿 | 估值资料 |
| `monthlyRent` | 月租金额（USDT） | 十进制字符串 | USDT 金额 | 是，草稿 | 合同/资料 |
| `netRent` | 月净租金额（USDT） | 十进制字符串 | 允许显式 `0`；无依据留空；单位 USDT | 是，草稿 | 核验记录 |
| `netRentPeriod` | 净租核验期间 | 字符串 | 有净租时应有期间 | 是，草稿 | 核验记录 |
| `netRentCheckedAt` | 净租核验时间 | ISO 时间 | 有净租时应记录 | 否 | 服务端审计 |
| `termsSchemaVersion` | 权益结构版本 | 整数 | V1.1 新结构为 `2` | 否 | Instrument |
| `type` | 权益类型 | `股权/债权/收益参与权` | 只能三选一 | 草稿可变 | 企业选择 |
| `totalRights` | 当前权益映射总量 | 股权为股份数、债权为 USDT 名义本金、收益参与权新版为百分比数值 | 新 Issuer 草稿从 `shareCount`、`principal` 或 `participationRate` 派生，不再独立录入；旧映射版本保留原义 | 修改需重核 | 权益文件与类型专属字段 |
| `tokenCap` | Token 总量 | 正整数 | 股权、债权与权益量精确整除；新版收益参与比例按小数精度精确映射 | 修改需重核 | 发行结构 |
| `mappingSchemaVersion` | Token 映射口径版本 | `2` 或 `3` | 历史 `2` 保持原单位；新版收益参与比例使用 `3`，不得静默重写已确认快照 | 否 | Issuer Mock 映射 |
| `legalUnitsPerToken` | 每 Token 法律权益 | 股权为股数、债权为 USDT 本金、收益参与权新版为百分比 | 必须与总量及 Token 数精确对应；新版收益参与比例最多 8 位小数，合计不得因舍入失真 | 否 | 数值映射 |
| `mappingBasisFileId` | 映射依据文件 ID | 字符串 | 必须是可引用核心协议 | 否 | 文件快照 |
| `mappingBasisFileVersion` | 映射依据版本 | 正整数 | 必须匹配当前文件版本 | 否 | 文件快照 |
| `mappingConfirmedAt` | 映射确认时间 | ISO 时间 | 企业确认后生成 | 否 | 审计 |
| `spvMode` | SPV 模式 | `不涉及/已有SPV` | V1.1 新记录必选 | 草稿可选 | 企业确认 |
| `spv.roles` | SPV 角色 | 枚举数组 | 至少一项，不重复 | 草稿可变 | 法律主体资料 |
| `visibility` | 文件可见性 | `内部/公开/授权投资者` | 公开必须可引用且有版本 | 草稿可变 | 文件授权 |

## 2. 权益类型字段

| 类型 | 字段 | 说明 |
|---|---|---|
| 股权 | `shareIssuer`、`shareClass`、`shareCount` | 股份主体、类别、数量；`shareCount` 应等于 `totalRights` |
| 股权 | `votingRights`、`dividendRights`、`liquidationRights` | 表决、股息、清算安排 |
| 股权 | `exitArrangement`、`termArrangement`、`maturityDate` | 退出安排和固定/无固定期限 |
| 债权 | `debtor`、`principal`、`annualRate` | 债务人、投资者名义本金、合同固定年利率 |
| 债权 | `interestMethod`、`frequency`、`repayment` | `Actual/365 Fixed`、每月付息、到期一次还本金 |
| 收益参与权 | `revenueSource`、`distributableBasis`、`participationRate` | 收益来源、可分配口径、参与比例；新版 `participationRate` 是 Token 映射总比例的唯一输入来源，旧版本保持原单位解释 |

## 3. Offering 与投后字段

| 字段 | 含义 | 关键规则 |
|---|---|---|
| `price` | 每 Token 发行价格，单位 U | 数量×价格形成报价；改价后重核回报 |
| `minimum` | 最低认购额，单位 U | 可为空；不得在消费端代填 |
| `returnDisclosure` | 发行方预期回报披露 | 可为“未提供”；不得进入实际收益账 |
| `contractFixedAnnualRatePercent` | 债权合同固定利率 | 来自 Ready 债权版本，不等于预期回报 |
| `Record Date` | 持有人快照日期 | 固定批次依据，不等于当前持仓 |
| `currentHolding` | 当前登记持仓 | 动态数据，不替代历史快照 |
| `principal` | 债权本金 | 独立本金批次；不计入收益 |
| `claimStatus` | Claim 状态 | `可领取/处理中/已付/失败/Unknown/不可领取` |
| `network`、`asset` | 付款网络和币种 | 当前展示 `OP Mainnet`/`USDT`，生产能力未验证 |

## 4. 缺失值规则

### 普通股前端补充字段（2026-12-10）

| 对象 | 字段 | 含义与约束 |
|---|---|---|
| `EquityDividendDraft` | `id`, `assetId`, `eventKey`, `title`, `period`, `resolutionDate`, `recordDate`, `paymentDate`, `eligibleShares`, `approvedAmountU`, `resolutionFile`, `updatedAt` | 未确认事项可编辑、删除。登记日前不生成历史持有人快照；登记日到达后重新核对股本并生成正式分配批次。股息金额仅使用有依据支持的 USDT 批准总额；不保存外币金额、人工汇率或平台换算字段。 |
| 投资者 `MockOrder` | `units`, `allocatedUnits`, `priceCents`, `amountCents`, `refundDueCents`, `refund` | 认购数与实配数分开；`0 < allocatedUnits ≤ units`，`refundDueCents = (units - allocatedUnits) × priceCents`。差额待核实或原退款结果不可自动标记到账。旧订单缺少实配字段时按认购数解释。 |
| Issuer `Order` / `Allocation` | `requested`, `confirmed`, `quantity`, `rights` | `confirmed` 与 `quantity` 为实配份额；登记股数按实配数量和固定权益映射计算，不能用原认购数。 |


缺失、空字符串、`null` 和显式零值必须区分。旧字段缺失不能推断为公开、无 SPV、零本金、零净租或已支付。所有服务端 DTO 应明确 nullable、来源版本和审计时间。


## 5. 认购资金托管与自动释放（DEC-V1.1-FUNDS-20261211，候选服务端字段）

| 对象 | 字段 | 语义与约束 |
|---|---|---|
| `OfferingWalletSnapshot` | `walletId`, `address`, `networkId`, `walletType`, `confirmedAt`, `snapshotVersion` | Offering 确认时固定企业收款钱包；历史 Offering 不随企业默认钱包变化。 |
| `PaymentIntent` | `paymentIntentId`, `orderId`, `offeringId`, `payerAddress`, `escrowContractAddress`, `expectedAmountMinor`, `tokenAddress`, `chainId` | 付款目标是 Offering 支付/托管合约，不是企业钱包；当前仅 OP Mainnet USDT。 |
| `PaymentObservation` | `transactionHash`, `paymentLogIndex`, `observedBlock`, `confirmations`, `finality`, `escrowedAmountMinor`, `status` | 记录付款进入托管合约的原始链上证据；事件唯一键为 Chain ID + TX Hash + Log Index。 |
| `Registration` | `registrationId`, `orderId`, `allocationId`, `registrationType`, `authorityRef`, `effectiveAt`, `status` | 登记先于 Mint/Release；无真实法定登记 Provider 时必须标识为平台登记，不冒称法定登记。 |
| `DeliveryReleaseIntent` | `intentId`, `orderId`, `registrationId`, `tokenRecipient`, `tokenAmount`, `releaseAmountMinor`, `issuerWalletSnapshotId`, `idempotencyKey`, `status` | 登记有效后由授权服务创建；同一链上交易原子执行 Mint + USDT 自动转账；按订单唯一键防重。 |
| `DeliveryReleaseObservation` | `chainId`, `transactionHash`, `mintLogIndex`, `tokenTransferLogIndex`, `fundsReleasedEventLogIndex?`, `blockNumber`, `finality`, `status` | 分别记录 Mint 与实际 USDT Transfer；若合约 ABI 另发独立 FundsReleased 业务事件则单独记录，可选字段不替代 Transfer。 |
| `WalletTransaction` | `walletId`, `direction`, `type`, `amountMinor`, `tokenAddress`, `from`, `to`, `chainId`, `transactionHash`, `logIndex`, `orderId`, `paymentId`, `offeringId` | 认购款自动入账类型为 `subscription_proceeds_auto_receipt`；必须有真实 USDT Transfer 事件及企业钱包收款地址匹配。 |
| `RefundIntent` | `refundIntentId`, `originalPaymentId`, `orderId`, `recipient`, `amountMinor`, `authorizationRef`, `idempotencyKey`, `status` | 一笔平台授权的业务退款意图；不把单个 transactionHash 当成完整退款结果；不能由 Issuer 管理员发起或修改。 |
| `RefundObservation` | `refundObservationId`, `refundIntentId`, `attemptNumber`, `originalPaymentId`, `orderId`, `chainId`, `transactionHash`, `transferLogIndex?`, `tokenAddress`, `fromAddress`, `toAddress`, `amountMinor`, `observedBlock?`, `confirmations`, `finality`, `status`, `observedAt`, `confirmedAt?` | 每次退款链上提交尝试一条观察记录；同一 RefundIntent 可有多次明确失败/回滚后的尝试。只有核验成功 Transfer 并达到最终性才累计退款金额；失败尝试无 Transfer Log 时 transferLogIndex 为空。 |
| `ReconciliationCheckpoint` | `chainId`, `lastScannedBlock`, `lastSyncedAt`, `syncStatus`, `lastError` | 实时监听与定时补扫共用持久化游标；链上成功而数据库失败时只补投影，不重复金融操作。 |

事件证据约束：企业到账金额必须由实际 USDT ERC-20 `Transfer` Log 证明，核对 Token 合约、`from`（必须匹配该 PaymentIntent 的 Offering 专属支付/托管合约地址）、`to`（必须匹配 OfferingWalletSnapshot 固定企业收款钱包地址）、金额、Chain ID、TX Hash、Log Index 和最终性。`FundsReleased` 若是合约 ABI 中独立发出的业务事件，应另存其 Log Index；若 ABI 未定义该事件，不得虚构 Log Index，可将已核验 Transfer 投影为内部释放业务记录。Mint Log、Transfer Log、可选 FundsReleased Log 各自按 `chainId + transactionHash + logIndex` 去重；金额只从 Transfer 统计一次。

RefundIntent 是一笔业务退款，RefundObservation 按交易尝试一对多关联；只有明确 Reverted/Failed 且平台授权服务允许时才可新增下一次尝试。Unknown 查询原尝试，不创建第二次尝试。只有实际 USDT Transfer 退回原付款地址并达到最终性，才可将退款归约为成功。

以上均为 V1.1 候选服务端语义，不是已部署数据库字段。历史记录只有付款匹配而无企业钱包 USDT Transfer 证据时，企业到账必须为待核实/未记录，不得回填成功。

## Batch 03 前端 Mock 金额字段

| 对象 | 字段 | V1.1 口径 |
|---|---|---|
| `Asset`（住宅） | `moneySchemaVersion: 2`、`*Amount`、`*Currency` | 新金额的币种固定 `USDT`；版本 1 与历史 `*Cny` 字段只读保留原值，不执行隐式换算。 |
| `EquityDividendInput` | `approvedAmountU` | 新股息的有依据批准总额，实际币种固定 USDT，最多六位小数；历史 `originalAmount`、`rateUPerUnit` 等字段只为旧批次读取保留。 |
| `RentReport` | `sourceAmount`、`sourceCurrency`、`deductionsU`、`netU` | 新上报只接受 USDT，`exchangeRate=1` 为旧模型兼容值，不是人工汇率；旧原币报告保留原值与原汇率，不迁改。 |

上述为前端 Mock 字段口径，不代表服务端数据结构已落地。

## Batch 05 Issuer Offering 表单字段

| 字段 | 输入及校验 | 确认快照 / 公开投影 |
|---|---|---|
| `tokens`、`price`、`minimum` | 新建为空；数量正整数，USDT 金额最多两位小数；最低额为单价整数倍且不超过目标 | 确认再次校验；历史不迁改 |
| `returnDisclosure.kind`、`minPercent`、`maxPercent?` | 未提供 / 单值 / 区间；有依据的 0 与负数有效，空值与非有限数拒绝 | 延续 V1.1.0 DTO 枚举；Issuer 预览按口径标注总回报率 |
| `returnDisclosure.calculationNotes?` | 新单框合并假设、费用税费和测算依据说明；旧分字段可读取 | 随确认快照固定；导出兼容旧分字段消费者 |
| `returnDisclosure.evidence`、`priceAtCalculation` | 文件名称与版本可追溯；价格经主动核对记录，改价失效 | 与日期、期间、净/毛、资本增值口径一同固定 |
| `riskDisclosure`、`disclosureFiles[category=发行披露]` | 一份主要投资风险摘要；PDF 公开、可引用、版本有效方能确认 | 摘要及文件随确认快照固定，文件权限独立控制 |

## Batch 06 Issuer Asset / Instrument 版本补充

| 字段 | 当前值与操作 | 历史与确认 |
|---|---|---|
| `Asset.version`、`assetVersionHistory[]` | 保存递增版本；Ready 编辑后 Preparing；无引用方可删除 | 旧资产资料、文件和图片次序保留；确认快照独立固定 |
| `Instrument.version`、`instrumentVersionHistory[]` | `vN` 保存为 `vN+1`；Ready/Active 编辑须复核；`used` 容量延续 | 旧权益、映射、核心文件保留；旧 Offering 引用原版本 |
| `Instrument.status` | Draft/Preparing 检查后 Ready；发布成功 Active；暂停和终止状态不可新发行 | Ready/Active 的新期须满足当前 Asset、版本和剩余容量 |
| `Offering.assetVersion`、`instrumentVersion` | 草稿保存引用当前版本；旧版本或上游未 Ready 不得确认 | 确认快照固定当时 Asset/Instrument 和条款，不随新版本变化 |

## Batch 07 Issuer Offering 操作字段

| 字段 | Issuer 规则 |
|---|---|
| `Offering.status`、`subscriptionStatus` | 列表显示与筛选共用有效认购状态；`subscriptionStatus` 有值时优先，去除 Sandbox 展示前缀。 |
| `Offering.confirmed`、`confirmationSnapshot` | 草稿预检查不写入；最终一次操作通过后固定 Asset、Instrument、条款、钱包及文件，失败原状态不变。 |
| `Instrument.used`、`IssuanceTask` | 最终确认仅预留一次并创建唯一任务；任务受理不代表发布或企业到账。 |
| `ReadinessReport.groups` | 原七组实质校验继续在最终操作执行；详情将前六组整理为企业条件，执行环境单独显示。 |

## Batch 08 Issuer 前端证据投影字段

| 字段 | 口径 |
|---|---|
| `Payment.fundsEvidence` | 可选权威观察 DTO；旧付款记录无此字段时托管和企业到账均待核实。 |
| `paymentIntentId`、`escrowTxHash`、`escrowContract`、`escrowAmountMinor`、`escrowFinal` | 同一付款意图的最终托管证据；付款匹配状态不代替托管证明。 |
| `deliveryTxHash`、`mintTxHash`、`mintLogIndex`、`transferLogIndex` | Mint 与 USDT Transfer 必须在同一最终交易；Chain ID、Token、来源合约、固定企业钱包及金额一致。重复 Transfer Log 不计账。 |
| `releaseAmountMinor`、`transferAmountMinor` | Transfer 金额与交付意图释放金额一致，且不超过托管金额；单位为 USDT 最小单位。 |
| `Payment.refundEvidence` | 可选平台授权退款观察；`unknown` 不算成功；仅最终确认的原付款对应 Transfer 计入已退款。 |
| 钱包余额、交易记录 | 无可信余额来源显示待核实；认购款自动入账仅从已核实 Transfer 投影，不从 PaymentEscrowed 或旧结算记录推断。 |

## Batch 09 Issuer 订单与持有人显示字段

| 字段 | 口径 |
|---|---|
| `Order.kycAtOrder` | 新 Mock 订单创建时固定投资者 KYC 时点值；历史缺失显示未记录，不读取当前 KYC 伪装历史。 |
| `Order`、`Payment`、`Allocation`、`Holder`、`TokenRecord` | 订单页分别引用原业务记录；企业到账和退款继续复用 Batch 08 的证据投影，旧完成标签不作为权威结果。 |
| `Holder.rights`、`Instrument.type/unit/version` | 以 Offering 确认时 Instrument 版本确定股、USDT 本金、收益参与比例或权益单位；Token 数量独立。 |
| `HolderSnapshot.lines`、`Distribution.holderSnapshotId` | Record Date 历史快照按原 ID/日期/版本展示，分配批次反向引用同一快照；不从当前持仓重算。 |

## Issuer 累计集成退款展示补充

`Payment.refundEvidence.eligibility`、`exceptionSource`、`attempts[]`、`lastUpdatedAt` 是可选只读字段。资格、授权、尝试和资金最终结果分离；缺字段显示待核实/未记录。退款成功还需原付款引用、原付款人地址、原托管合约、USDT Token、Chain ID、金额及最终 Transfer 相符。单个 `RefundIntent` 可关联多次尝试，但不能因新尝试或 Unknown 重算退款成功金额。真实服务须提供可信原始证据。

## Issuer 独立收尾显示字段

`issuerWalletQr(address)` 仅接受 EVM 形状地址，UI 还须验证钱包状态与 OP Mainnet 网络；二维码只编码地址，标识 Sandbox，不携带私钥、签名或付款金额。`holderRightsHistory` 为只读投影，按 Offering 固定 Instrument 版本、Allocation、Holder、确认转让 Token 事件及已付债权本金清偿证据校验前后数量；缺证据返回待核实原因，不持久化第二套权益账。

## 2026-12-12 标准验收 Sandbox 字段（非生产契约替代）

| 字段 | 语义及边界 |
|---|---|
| `AppState.sandboxWalletLedger` | 可选，仅`environment=Sandbox`；`asOf`及独立transactions事实，不能从付款匹配推钱包余额。 |
| `transactions` | walletId、direction、type、amountMinor（USDT 10^-6整数）、from/to、txHash、logIndex、at、sourceRef、状态；类型为external_transfer / subscription_proceeds_auto_receipt / general_transfer。 |
| `AppState.sandboxEscrowBalances` | 可选，asOf+paymentId/amountMinor/sourceRef的明确托管状态快照；UI不现场拿托管付款减到账估余额。 |
| `OfferingSnapshot.walletType/networkId/walletSnapshotVersion` | 新确认可选字段，与原walletId/address、confirmedAt一起固定；旧快照缺字段显示未记录，不迁移伪造。 |
| `FundsEvidence.environment/paymentLogIndex/observedBlock/confirmations/syncStatus` | 可选观察元数据；Sandbox明确标记；缺源不推断生产确认。 |
| `FundsEvidence.deliveryConfirmedAt` | 原交付最终确认时点；后续名册清偿只能在有有效登记≤交付<清偿的时点依据时保留历史到账。 |
| `RefundEvidence.failureReason` | 可选平台失败原因；缺源展示待平台核查；不授权Issuer重试。 |

`receivedAmountMinor`还须等于实际配售Token数量×本期固定单价，且Mint和USDT Transfer同交易最终确认。标准数据为独立tenant `issuer-v11-acceptance`，不改旧tenant或冻结历史。生产事件幂等、余额服务、历史登记验证仍须独立工程Gate。
