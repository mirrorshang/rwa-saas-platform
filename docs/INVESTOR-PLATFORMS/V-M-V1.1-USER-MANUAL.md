# V/M 投资者端 V1.1 PC 使用手册（前端候选）

版本：2026-11-30。适用入口：企业专属投资者端 `/v/{issuerSlug}` 和统一投资者端 `/m`。两端共用页面，品牌、项目可见范围、账户和本人记录分别隔离。本手册描述**可运行前端与本地联测**，不构成真实开户、法律签署、交易或收益支付说明。页面顶部的产品预览环境提示适用于整段流程。

## 1. 使用前先分清入口

| 入口 | 可查看内容 | 进入条件 |
| --- | --- | --- |
| 企业端 V | 本发行企业获准公开的项目及待开放资产类型 | 浏览公开信息无需登录；本人业务记录需当前 V 渠道账户 |
| 统一端 M | 已通过独立上架审批、当前展示有效的跨企业项目 | Issuer 发布不自动进入 M；未上架项目及企业直接链接也不可访问 |
| `/demo` 与本地 `/test-console` | 测试人员设置外部结果、异常和场景 | 仅供隔离本机验收；普通导航没有入口，不能当作业务办理页 |

本地同源联合验收使用 `http://127.0.0.1:8765/test-console`，由此进入 `/issuer`、`/v/{issuerSlug}`、`/m`。该路径只服务显式开启的 loopback 会话；在此模式下 V/M 只列当前 Issuer 发布的联测项目，M 还必须有独立有效上架决定，历史静态演示项目不混入。普通前端单独启动时没有 Issuer→V/M 实时联动；它展示已导入的公开快照或原有预览资料。两种模式均不调用真实金融服务。

## 2. 发现项目：首页、列表、企业和详情

| 页面与入口 | 核对字段 | 可用操作与下一步 |
| --- | --- | --- |
| 首页 `{base}` | 项目名称、资产类型、投资者权益、最低认购额、回报机制、期限或分配周期、认购状态；M 另看发行企业 | “浏览项目”、资产分类、项目卡片进入列表或详情。无公开项目时按空态返回列表。图片只是场景示意。 |
| 投资机会 `{base}/opportunities` | 搜索、资产大类/子类、权益类型、地区、状态、排序；M 另有发行企业筛选。结果数仅计当前渠道可见项目 | 搜索/筛选后点“查看项目详情”；无结果点“清空筛选”。每页最多 20 条。 |
| 企业资料 `{base}/issuers/{issuerSlug}` | 企业名称、公开业务资料、可见项目、资料披露状态 | 从项目详情进入，核对发行主体，再返回来源页或进入该企业的项目。企业认证不等于资产安全或收益担保。 |
| 项目详情 `{base}/opportunities/{id}` | 底层资产与版本、权益结构与法律主体、合同利率或收益来源、发行价格/最低额/容量/时间、文件版本及风险 | 先读“资产概览→投资者权益与收益安排→发行与认购→法律文件与风险”。右栏仅在认购中、容量足够、当前渠道有权时进入认购。禁用时看同栏原因；待开放资产类型没有有效报价。 |

**住宅**查看合同月租金与净租金时，金额必须带原币（例如 AED），核对期间与日期单列；缺失净租金显示未提供，不把合同租金当净额。**债权**分清底层借款债务人、投资者债权偿付主体、投资者合同固定利率与发行方预期回报；预期值不参与实际付息。本金按有效债权计划及持有人快照核对，不按认购价或底层原合同金额推断。已有 SPV 可有多个获准角色，主体关系与公开证明从披露版本读取。

## 3. 账户、身份和钱包

1. 点右上角“登录”，输入邮箱并点“获取验证码”；首次进入需阅读账户与隐私说明。联测验证码 `246810` 仅在独立测试控制台显示，不发送真实邮件；正式邮箱服务未接入。若从认购跳来，登录后应返回同一渠道的原页面。V 与 M 使用同一邮箱时仍是两个独立账户。
2. 在“我的账户”查看邮箱、身份认证、平台钱包和默认钱包。`/account/profile` 查看基础资料；`/account/security` 查看会话并退出当前渠道账户。
3. 在 `/account/kyc` 查看“未开始/认证中/待补件/已通过/未通过/过期/待核实”。点“提交身份认证申请”后仅记录待审核；本地联测由独立测试控制台返回审核通过、未通过或结果未知。未通过或待核实不能创建待付款订单，先查询原申请或进入支持页。
4. 在 `/account/wallets` 分开核对平台 MPC 钱包和自有钱包。联合测试中的钱包服务结果仅由独立控制台注入，正常账户页不提供“钱包就绪”等结果按钮。付款钱包与 Token 接收地址在认购第 3 步仍需分别选择和确认。不要在本地候选输入真实私钥或助记词。

## 4. 四步认购与进度

仅从当前渠道可见且认购中的项目进入 `{base}/subscribe/{id}/quote`。页面右侧始终核对本期权益、单价、份数及总额；每一步有“上一步/返回项目”入口。

| 步骤 | 必看/必填 | 按钮和结果 | 不能继续时 |
| --- | --- | --- | --- |
| 1 金额 `/quote` | 正整数份数、每份价格、最低份数、可售容量和总金额 | 输入数量后“核对法律文件”。报价只供核对，创建订单时重新检查剩余容量 | 数量无效、低于最低额、超上限或容量不足时修正份数；不要据此推断已占用容量 |
| 2 文件 `/documents` | 逐份展开文件正文并核对名称、版本，逐份标记已读；确认当前账户 KYC | “确认已读文件并创建待付款订单”生成原订单请求，随后到付款页 | 未登录、KYC 未通过、文件未读、项目版本或容量变化时回到相应页面；阅读标记不等于有效法律签署 |
| 3 付款 `/payment` | OP Mainnet、USDT、应付额、收款目标；分别选择付款钱包和接收地址 | “记录 USDT 付款请求”保存本地请求，再进入进度页 | 钱包未就绪、地址未分别确认或原付款请求已存在时不能发起；按钮点击不表示实收 |
| 4 进度 `/progress` | 付款、配售、法定登记、Token 交付四项独立状态及原交易引用 | 查看订单、有效持仓或联系支持。联测中外部结果由测试控制台提供，业务阶段仍从页面核对 | 失败、Unknown、回滚或未开始均不能视为完成；查询原请求，不重复付款 |

浏览第 4 步本身不会补齐前三步。M 上架被暂停或认购窗口结束时，不能创建新订单；已存在订单应保留原快照和进度供核查。同一 Offering 的 V/M 本地联合会话共用可售容量。

## 5. 我的投资：订单、持仓、收益和本金

| 页面 | 关键字段与操作 | 空态/异常处理 |
| --- | --- | --- |
| `?tab=orders` | 本人订单的项目、发行企业、创建时间、份数、金额、当前状态；点击“查看订单详情” | 无订单返回投资机会。仅当前账户及渠道可访问。 |
| `/investments/orders/{id}` | 固定订单价格、份数、金额、文件版本、付款/配售/登记/交付、异常及退款状态。可“针对本订单提交工单” | 付款失败、Unknown、回滚、退款待审核和已到账分开；工单关闭不改变这些状态。不提供投资者主动取消或手动退款。 |
| `?tab=holdings` | 只列法定登记已确认的本人来源订单；核对权益、登记份额与凭证交付 | 付款已匹配但未登记不生成持仓。异常或退款状态仍保留历史供查询，当前权益资格待核实。 |
| `/investments/holdings/{id}` | 脱敏持有人、登记时间、权益条款、凭证交付、余额、限制和来源订单 | Token 数量不能代替法定权益；余额或对账无权威依据时显示待核实。通过订单、披露、客服入口继续查证。 |
| `?tab=returns` | 顶部“已支付收益”和“已偿本金”分列，下面分别列收益事件与债权本金事件 | 没有已确认分配时显示待核实或空态；预计收益、应付、可领取、已支付分别判断。 |
| `/investments/returns/{id}` | 类型、期间、Record Date、毛额、扣项、净应付、备付、可领取、已支付、未付及支付方式 | 仅当前本人事件可见。可领取且原持仓有效时点“领取收益”；处理中或 Unknown 查询原申请，不能重复发起。失败先核对原记录并联系客服。 |

债权到期本金不进入“已支付收益”。联合测试中 Issuer 的已付利息和本金经原发布、订单、账户、债权计划、固定持有人快照与付款流水关联后回显；本金摘要显示快照本金、已偿、剩余和核对时点。页面不会把认购金额当法律本金。

## 6. 消息、披露、客服与法律页面

- `/messages` 和详情：查看订单、客服、分配及公开资料更新；“标为已读”只改变阅读状态，点“查看关联业务”回原页面核查。阅读不构成法律送达。
- `/disclosures`：分开查看项目公告、法律及风险文件；打开详情核对项目、来源和版本。仅当前渠道公开资料或本人历史订单有权资料可看。查看/下载不构成法律签署；候选正文不等于正式文件原件。
- `/support`、`/account/tickets` 与详情：选择问题类别、可选本人订单、写描述；交易哈希和截图文件名可选。提交后在本人列表跟踪、补充回复或返回关联订单。工单只记录沟通，不修改付款、登记、退款或 Token 状态。
- `/terms`、`/privacy`：当前候选为占位页面，不可替代获批正式协议与隐私告知。

## 7. 本地联测的可复现路径和限制

住宅：Issuer 企业 A 发布 AED 住宅收益参与项目→V 可见→M 经单独申请及上架后可见→两端分别注册/KYC、认购、付款结果、登记与交付→Issuer 按固定快照处理 AED 净租金及两笔付款→两位投资者各看本人收益。债权：企业 B 发布固定 12% 合同利率债权→同样经 V/M 独立展示与双订单→Issuer 12 期付息、到期本金、清偿登记与 Token 处置→两端各看 12 期利息和独立本金。操作及证据见 Issuer 分支 `docs/V1.1/evidence/joint-dubai-20261130/`、`joint-debt-20261130/`。

以上是前端产品流程验收。真实邮件/KYC、钱包、签署、付款、登记、文件原件和生产分配服务均未接入；测试控制台的外部结果不能作为真实交易凭证。若页面与本手册不符，以当前 PR 源码和执行日志记录差异，不能把未实现动作写成已完成。

## 8. 页面截图与证据版本

下表“本次联测”图片来自 Issuer PR #22 的同源真实 Chrome 操作，使用 V/M PR #23 当前构建。V/M 共用页面结构，本次以 V 端逐页核对，另拍 M 端首页、列表、账户、订单、持仓、消息和客服；各渠道的数据范围仍分别检查。“历史结构参考”仅用于尚无当前联测截图的状态，不能代替当前版本视觉验收。

| 页面/状态 | 本次联测截图 | 历史结构参考 |
| --- | --- | --- |
| V/M 首页和投资机会列表 | [V 首页](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/38-v-home.png)、[V 列表](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/39-v-opportunities.png)、[M 首页](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/55-m-home.png)、[M 列表](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/56-m-opportunities.png) | — |
| V 住宅详情、M 上架后详情 | [V 详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/15-v-same-source-before-listing.png)、[M 详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/18-m-same-source-listed.png) | [M 首页](../V1.1/evidence/vm-final/08-m-home-1440.png) |
| M 未申请、审批上架、暂停 | [未申请直达阻断](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/16-m-blocked-before-application.png)、[审批前首页空态](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/16-m-home-before-listing.png)、[审批后首页](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/18-m-home-after-listing.png)、[暂停直达阻断](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/19-m-paused-blocked.png) | — |
| V 债权详情与 M 上架 | [债权条款](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/20-v-debt-contract-and-return.png)、[M 债权](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/22-m-debt-after-listing.png) | — |
| 账户概览、资料、KYC、钱包、安全 | [V 概览](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/40-v-account.png)、[资料](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/41-v-profile.png)、[KYC](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/42-v-kyc.png)、[钱包](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/43-v-wallets.png)、[安全](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/44-v-security.png)、[M 概览](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/57-m-account.png) | — |
| 认购金额、付款请求、进度 | [金额](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/24-m-shared-capacity.png)、[付款](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/22-v-order-created.png)、[进度](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/23-v-order-fulfilled.png) | — |
| 订单列表/详情、持仓列表/详情 | [V 订单](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/45-v-orders.png)、[订单详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/46-v-order-detail.png)、[V 持仓](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/47-v-holdings.png)、[持仓详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/48-v-holding-detail.png)、[M 订单](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/58-m-orders.png)、[M 持仓](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/59-m-holdings.png) | — |
| 住宅收益、债权本息 | [V 住宅收益](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/36-v-issuer-paid-income.png)、[M 住宅收益](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/37-m-issuer-paid-income.png)、[V 债权本息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/37-v-debt-principal-and-interest.png)、[M 债权本息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/38-m-debt-principal-and-interest.png) | [领取处理中](audits/productization/62-claim-processing-1440.png) |
| 消息、披露、客服、工单与法律占位页 | [V 消息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/49-v-messages.png)、[披露](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/50-v-disclosures.png)、[客服](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/51-v-support.png)、[工单](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/52-v-tickets.png)、[条款](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/53-v-terms.png)、[隐私](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/54-v-privacy.png)、[M 消息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/60-m-messages.png)、[M 客服](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/61-m-support.png) | [领取处理中](audits/productization/62-claim-processing-1440.png) |

本次真实浏览器日志分别覆盖住宅 65 页、债权 29 页，记录每页 URL、可见文字、Console Error 和横向溢出；两次结果均为 0 Error、0 溢出。新增账户等截图通过页面可访问检查，覆盖正常有数据或空态；单据详情、通知详情、披露详情与领取异常态仍须按各自场景逐项验收。截图中的本地联测数据不是正式文件或真实交易记录。
