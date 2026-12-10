# API 与数据契约

## 1. 契约级别

普通股服务端候选契约（尚未实现）：`POST /equity-capital-versions` 提交带证明版本的外部股本更新；`GET /equity-register?assetId&asOf` 返回 T/R/E 与平台授权明细；`POST /equity-offerings/{id}/close` 以幂等键结束认购并释放未售容量；`POST /equity-dividend-decisions` 与 `POST /equity-dividend-batches` 固定决议、登记日全体股份分母及平台快照；`POST /equity-dividend-batches/{id}/fund` 核对平台净额；`POST /equity-dividend-claims` 只处理原请求；`POST /equity-announcements` 与 `POST /equity-announcements/{id}/publish` 固定版本和受众。所有写操作必须核对企业、渠道、版本、原请求键与审计时间。接口路径仅为工程讨论候选，不能被前端当成现有服务调用。

字段语义见 [V1.1 字段字典](DATA-DICTIONARY.md)，批准范围见正式普通股 PRD，实际测试状态见 [交付核对记录](../../EQUITY/EQUITY-01-FINAL-DELIVERY-REPORT.md)。

| 级别 | 含义 |
|---|---|
| V1.0 OpenAPI | 既有原型契约基线，文件为 `docs/V1.0/openapi.yaml` |
| V1.1 候选 OpenAPI | `docs/V1.1/V1.1-OPENAPI.yaml`，由 `generate-openapi.mjs` 生成 |
| 前端 Sandbox | localStorage、测试宿主、控制台和模块函数，仅供本机联测 |
| `PROPOSED — NOT IMPLEMENTED` | 服务端尚未确认或实现的候选接口 |

真实后端路径、数据库、权限和 Provider 状态必须由工程师核对后定稿。

## 2. V1.1 兼容策略

- V1.0 原有 75 条路径保留。
- V1.1 新增字段均为版本化可选扩展。
- 旧客户端可读取旧数据，但不得把缺失值解释为零、无 SPV、公开或已支付。
- 已发布快照只读；草稿修改通过新版本和版本冲突检查。
- V/M 读取公开披露白名单，不读取完整 Asset、KYB 或内部文件。

## 3. 现有/候选接口

| 方法与路径 | 状态 | 说明 |
|---|---|---|
| `POST /api/v1/assets` | V1.0 + V1.1 可选扩展 | 增加 `public_fields_v1_1` |
| `PATCH/GET /api/v1/assets/{id}` | V1.0 + V1.1 可选扩展 | 资产版本、金额和授权 |
| `POST /api/v1/assets/{id}/instruments` | V1.0 + V1.1 可选扩展 | 三类权益、SPV、映射 |
| `PATCH/GET /api/v1/instruments/{id}` | V1.0 + V1.1 可选扩展 | 版本冲突和 Ready 校验 |
| `POST /api/v1/offerings` | V1.0 + V1.1 可选扩展 | 回报和风险披露 |
| `PATCH/GET /api/v1/offerings/{id}` | V1.0 + V1.1 可选扩展 | 确认快照和价格重核 |
| `GET /api/v1/files/{id}` | V1.0 + V1.1 可选扩展 | 文件版本和可见性授权 |
| `GET /api/v1/public-disclosures/{publicationId}?channel=V\|M` | `PROPOSED — NOT IMPLEMENTED` | 固定 `PublishedOfferingDisclosure 1.1.0` |
| `GET /api/v1/public-disclosures/{publicationId}/files/{fileId}?version=n&channel=V\|M` | `PROPOSED — NOT IMPLEMENTED` | 受控文件引用，不等于签署 |
| `POST /api/v1/listing-applications` | `PROPOSED — NOT IMPLEMENTED` | Issuer 向 M 申请上架 |
| `GET /api/v1/listings` | `PROPOSED — NOT IMPLEMENTED` | M 读取批准上架 |
| `POST /api/v1/orders` | V1.0 原型语义；生产待核 | 报价、文件确认和幂等 |
| `POST /api/v1/payment-intents` | V1.0 原型语义；生产待核 | 外部支付意图 |
| `POST /api/v1/claims` | V1.0 原型语义；生产待核 | 批次、持仓和幂等 |

## 4. 关键 DTO 约束

公开披露至少包含：

- `schemaVersion: "1.1.0"`。
- 来源发布 ID、Offering ID、Asset ID、Instrument ID 和版本。
- 发行企业、资产公开事实、权益类型、法律主体和结构化期限。
- 公开文件 ID、版本、名称、类别和授权状态。
- 价格、最低额、风险和发行方预期回报披露。

不得包含内部 KYB、未授权资产字段、内部文件地址、私钥、Cookie、Token 或 Provider Secret。

## 5. 错误和幂等

普通股服务端接入候选字段：股息草稿需保留事项唯一键及编辑版本，确认时依据登记日有效股本和历史持有人重新计算；订单分别传认购份额、实际配售份额、已付金额、应退差额及退款原状态。退款确认应使用原请求幂等键，不改变已经有效登记的实配股份。以上为 DTO 与状态约束，不预设具体 API 路径。


- `400`：格式或参数错误。
- `401/403`：未登录、渠道不匹配或文件未授权。
- `404`：对象、版本或 Listing 不存在。
- `409`：版本冲突、重复请求或状态不允许。
- `422`：业务校验失败。
- `503`：Provider 或外部服务不可用，原请求仍可查询。

写操作必须接受服务端幂等键，并返回原请求引用。Unknown 不能自动转换为失败或成功。


## 6. 认购资金托管与自动 Mint/Release 契约（PROPOSED — NOT IMPLEMENTED）

本节依据 [DEC-V1.1-FUNDS-20261211](../../../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md)。路径/字段是服务端候选，不代表已部署 API。

### 6.1 外部与内部职责

| 操作/对象 | 调用方 | 规则 |
|---|---|---|
| 创建 PaymentIntent | V/M 认购服务 | 绑定 Order、Offering 快照、OP Mainnet USDT、付款地址、应付金额和支付合约；不得把企业钱包作为投资者付款目标。 |
| 观察 PaymentEscrowed | ChainAdapter/事件监听器 | 验证 Chain ID、合约地址、订单引用、金额、付款地址及最终性；幂等写入原始事件。 |
| 完成 Allocation/Registration | 订单/登记服务 | 有效配售及登记先于 Mint/Release；登记引用和类型必须可追溯。 |
| 创建 DeliveryReleaseIntent | 内部授权交付服务 | 仅登记有效后调用；固定 Token 接收地址、数量、释放金额和企业钱包快照；Issuer 前端无此写入口。 |
| 执行 `mintAndRelease` | 受授权 ChainAdapter/Signer | 同一链上交易调用 Token Mint 并从托管合约转 USDT 至企业钱包；任一失败整笔回滚。 |
| 同步交付事件 | ChainAdapter/定时核验 | 读取同一 TX 的 Mint 与实际 USDT Transfer Log；若合约 ABI 另有 FundsReleased 业务事件则一并关联。核验 Transfer 的 Token、`from`（Offering 专属支付/托管合约地址）、`to`（OfferingWalletSnapshot 固定企业收款钱包地址）、金额和最终性后更新 Order、Token 和 WalletTransaction。 |
| 查看付款/到账 | Issuer 只读 API | 返回托管金额、企业实际到账金额、原交易和最后同步时间；不得提供领取、划拨或确认到账操作。 |
| 查看退款 | Issuer 只读 API | 返回平台授权退款结果；Issuer 不发起、不批准、不修改、不重试。 |

### 6.2 关键候选数据与状态

- Payment：`payment_status`、`escrow_status`、`payment_tx_hash`、`escrow_contract`、`escrowed_amount_minor`。
- Registration：`registration_status`、`registration_id`、`registration_type`、`effective_at`。
- Delivery/Release：`delivery_release_status`、`delivery_release_intent_id`、`mint_tx_hash`、`release_tx_hash`（同一交易时 Hash 相同）、`mint_log_index`、`token_transfer_log_index`、`funds_released_event_log_index`（仅当合约 ABI 存在独立业务事件时提供）。
- WalletTransaction：`subscription_proceeds_auto_receipt`，必须关联实际 USDT Transfer Log、原 Order、Payment、Offering 及企业收款钱包；FundsReleased 业务事件（若存在）只作额外关联证据。
- RefundIntent：`refund_intent_id`、`original_payment_id`、`order_id`、`recipient`、`amount_minor`、`authorization_ref`、`idempotency_key`、`status`。
- RefundObservation：`refund_observation_id`、`refund_intent_id`、`attempt_number`、`transaction_hash`、`transfer_log_index`（观察到实际 Transfer 前可空）、`token_address`、`from_address`、`to_address`、`amount_minor`、`observed_block`、`confirmations`、`finality`、`status`、`observed_at`、`confirmed_at`。
- Reconciliation：`last_scanned_block`、`last_synced_at`、`sync_status`、`last_error`。

### 6.3 退款与幂等

- 退款只由平台授权退款服务发起，默认退回原付款地址，并引用原 PaymentIntent/PaymentObservation；Issuer 无发起、审批、修改或重试权限。
- RefundIntent 表示一笔业务退款；每次链上提交尝试均建立独立 RefundObservation，使用 `attemptNumber` 顺序关联。同一 RefundIntent 可有多条尝试记录，但只有前一次明确 Reverted/Failed 且平台授权服务重新授权后才可创建下一次尝试。
- RefundObservation 的退款成功必须同时核对实际 USDT Transfer：Token 合约正确、`from_address` 为授权退款来源、`to_address` 为原付款地址、金额与授权金额一致并达到最终性。若合约另发独立退款业务事件则单独留证，不替代 Transfer；无 Transfer Log 的失败/回滚尝试不得累计退款金额。
- 未形成有效登记且满足取消条件时，可按授权规则从托管合约退款；登记已生效但 Mint/Release 失败时先保留登记和托管资金并恢复交付，除非登记已依法/按授权撤销。
- 部分配售的未配售差额不转入企业钱包，按授权退款路径单独处理。
- 事件唯一键：`chainId + txHash + logIndex`；DeliveryReleaseIntent、RefundIntent 和每次退款尝试均须有唯一幂等键/尝试序号及原请求引用。
- Unknown 查询原交易/原尝试，不得盲目新建 Mint、Release、RefundIntent 或退款交易。

### 6.4 旧结算接口兼容

V1.0 历史契约及文件保持原样。V1.1 不再使用企业可结算余额/申请募集款划拨流程；历史 PAY-06/PAY-07 不得作为 V1.1 活跃用户路径。对外 OpenAPI 不增加企业领取/划拨/确认到账接口；链上 `mintAndRelease` 是受授权合约操作，不是 Issuer 用户可调用的 REST API。
