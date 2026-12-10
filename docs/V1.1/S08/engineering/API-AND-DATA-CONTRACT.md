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
