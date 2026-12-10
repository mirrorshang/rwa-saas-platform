# V/M 投资者端 V1.1 PC 使用手册（前端候选）

## 普通股增量操作（本机 Mock/Sandbox）

V 仅查看当前企业的已发布 Offering；M 还须该项目获得独立上架批准并处于有效 Listing。项目详情应显示新股增发或单一股东老股转让、每份对应普通股股数、权益文件与普通股风险，不显示固定利息或到期还本；认购资金先进入支付合约托管，登记有效后 Mint 与企业钱包自动收款在同一笔链上交易中完成。

投资者使用当前渠道的独立账户登录并完成 Mock KYC，依次核对份数与金额、两份演示文件版本、付款钱包与凭证接收地址，再查看付款、配售、登记、交付四阶段。有效登记后的“我的投资”显示本人普通股股数、当前企业持股比例和凭证份数；比例以有依据的企业总股本为分母。M 下架停止新认购，不删除已登记股东对其通知和历史股息的访问。

股息仅在企业确认决议、登记日快照、备付和支付日门槛满足后出现 Claim；重复点击查询原请求，不得产生第二笔支付。公告分公开和已登记股东受众，附件以已发布版本为准。当前老股、股息及公告真实页面闭环仍未验收，逐项状态见 [交付核对记录](../V1.1/EQUITY/EQUITY-01-FINAL-DELIVERY-REPORT.md)。

版本：2026-11-30。适用入口：企业专属投资者端 `/v/{issuerSlug}` 和统一投资者端 `/m`。两端共用页面，品牌、项目可见范围、账户和本人记录分别隔离。本手册描述**可运行前端与本地联测**，不构成真实开户、法律签署、交易或收益支付说明。页面顶部的产品预览环境提示适用于整段流程。

## 1. 使用前先分清入口

| 入口 | 可查看内容 | 进入条件 |
| --- | --- | --- |
| 企业端 V | 本发行企业获准公开的项目及待开放资产类型 | 浏览公开信息无需登录；本人业务记录需当前 V 渠道账户 |
| 统一端 M | 已通过独立上架审批、当前展示有效的跨企业项目 | Issuer 发布不自动进入 M；未上架项目及企业直接链接也不可访问 |
| `/demo` 与本地 `/test-console` | 测试人员设置外部结果、异常和场景 | 仅在 `localhost` 或 `127.0.0.1` 可用；普通导航没有入口，不能当作业务办理页 |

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

以下账户与认购操作仅用于**已从本机独立控制台启用的联合联测**。普通单独预览的登录页显示服务暂不可用，认购页只说明四步流程；工程师不能将其当作可提交的正式交易入口。旧 `?demo=1` 仅在本机独立历史演示有效。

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
| 3 付款 `/payment` | OP Mainnet、USDT、应付额、Offering 支付合约目标；分别选择付款钱包和 Token 接收地址 | “记录 USDT 付款请求”保存本地请求，再进入进度页 | 钱包未就绪、地址未分别确认或原付款请求已存在时不能发起；按钮点击不表示实收 |
| 4 进度 `/progress` | 付款/合约托管、配售、登记、Token 交付四项独立状态及原交易引用；登记有效后 Mint 与企业资金释放同一交易完成 | 查看订单、有效持仓或联系支持。联测中外部结果由测试控制台提供，业务阶段仍从页面核对 | 失败、Unknown、回滚或未开始均不能视为完成；查询原请求，不重复付款 |

浏览第 4 步本身不会补齐前三步。M 上架被暂停或认购窗口结束时，不能创建新订单；已存在订单应保留原快照和进度供核查。同一 Offering 的 V/M 本地联合会话共用可售容量。

## 5. 我的投资：订单、持仓、收益和本金

| 页面 | 关键字段与操作 | 空态/异常处理 |
| --- | --- | --- |
| `?tab=orders` | 本人订单的项目、发行企业、创建时间、份数、金额、当前状态；点击“查看订单详情” | 无订单返回投资机会。仅当前账户及渠道可访问。 |
| `/investments/orders/{id}` | 固定订单价格、份数、金额、文件版本、付款/配售/登记/交付、异常及退款状态。可“针对本订单提交工单” | 付款失败、余额不足、Unknown、合约托管中、登记待核实、交付异常、退款处理中和已退款分开；企业到账不作为投资者付款成功的同义词；余额不足作为本机外部失败原因显示，不代表真实钱包余额已核实。工单关闭不改变这些状态。不提供投资者主动取消或手动退款。 |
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

## 8. 工程师逐页操作卡

本节与下方截图索引配合使用。`{base}` 指当前 `/v/{issuerSlug}` 或 `/m`；所有本人页面须用**创建原订单的同一渠道账户**进入。正常用户页只显示业务查询编号，内部原 ID 在联测日志和控制台核对。

| 页面 | 前置条件、主要操作与成功后下一步 | 无权、空态和失败时的处理 | 跨端核对 |
| --- | --- | --- | --- |
| 首页 `{base}` | 无需登录；先核对品牌和可见项目，再点“浏览项目”或项目卡片。 | 无公开项目时显示空态，前往投资机会列表；不根据空态推断 Issuer 没有发布。 | V 只看当前企业；M 须有该发布版本的独立有效 Listing。 |
| 列表 `/opportunities` | 使用搜索、资产/权益/地区/状态筛选与排序，清空筛选可恢复当前渠道全部可见项目；点卡片进入详情。 | 无结果先清空筛选；项目暂停、结束或 M 下架后不得凭旧直链继续新认购。 | 同一 Offering 的 V/M 动态可售量应一致，公开披露版本不随库存改变。 |
| 企业 `/issuers/{issuerSlug}` | 从详情进入，核对发行主体、公开资料与该渠道项目，按返回入口回原详情。 | 未授权企业直链给受控空态；企业认证字样不代表项目安全或收益保证。 | M 的企业入口跟随 Listing 可见范围；V 不能跨企业查看。 |
| 详情 `/opportunities/{id}` | 先读资产事实、权益与主体、价格/容量/期限、文件版本和风险；符合资格时点“了解认购流程”。 | 待开放模板无正式报价；暂停、结束、容量不足及无权项目不能建立新订单，页面须说明原因并允许返回。 | 住宅 AED 租金与 U 认购价分列；债权合同 12% 与发行方预期 8%～10% 分列。 |
| 账户概览 `/account` | 登录后核对邮箱、KYC、平台钱包、默认钱包；进入资料、认证、钱包或安全页。 | 未登录或非本机联测显示账户服务未开放并可返回项目；不能以本机记录证明正式资格。 | V/M 同邮箱仍为独立账户与订单范围。 |
| 资料 `/account/profile` | 查看当前邮箱、渠道、创建时间和资料状态；返回账户概览。 | 个人/机构资料服务未开放，不输入真实证件或机构材料。 | 资料不会自动复制到另一渠道。 |
| KYC `/account/kyc` | 本机联合联测中提交原申请，状态先到认证中；由控制台注入通过、未通过或未知，再刷新查看。 | 处理中/未知应查询原申请；未通过、过期或待补件不能创建订单；无服务时显示等待开放。 | 审核结果只影响当前渠道账户。 |
| 钱包 `/account/wallets` | 分别看 MPC 分配状态、自有钱包记录和默认钱包；付款页仍需单独选付款钱包与凭证接收地址。 | 创建失败、未知或未核验不能当作可付款钱包；页面不收真实私钥。 | 控制台只注入当前账户的外部钱包结果。 |
| 安全 `/account/security` | 查看本机记录说明，点“退出当前渠道账户”后回登录或原入口。 | 退出不删除其他渠道账户和既有业务记录；浏览器本地状态不等于正式会话。 | 分别核对 V、M 登录范围。 |
| 认购 1 `/subscribe/{id}/quote` | 输入正整数份数，核对单价、最低额、容量和总额，点“核对法律文件”。 | 数量无效、低于最低额或超出可售量时先修正；报价不锁库存。 | V/M 创建订单时再次检查同一容量。 |
| 认购 2 `/documents` | 逐份展开并标记已读，确认项目与文件版本，点“确认已读文件并创建待付款订单”。 | 未登录/KYC 未过/未读全文件/版本过期时阻断；回到账户、文件或项目页面修正，不把阅读视为法律签署。 | 原订单绑定 Issuer 发布快照 ID，后续披露更新不覆盖历史文件版本。 |
| 认购 3 `/payment` | 核对 OP Mainnet、USDT、应付额及 Offering 支付合约目标；分别选付款钱包及 Token 接收地址，记录原付款请求。付款成功后资金进入合约托管，不直接转入企业钱包。 | 余额不足、钱包不可用、地址未确认或请求已存在时不得伪报实收；失败/Unknown 查询原请求。 | 付款是否匹配由控制台模拟外部结果，Issuer 收到同一订单。 |
| 认购 4 `/progress` | 分别查看付款/合约托管、配售、登记、Token 交付；登记有效后 Mint 与企业自动收款同一链上交易执行，最终确认后进入完成状态。 | 任一阶段待核实、失败或回滚均不能显示全流程完成；保留查询和支持入口。 | Issuer 的持有人与 Token 数须对应原订单。 |
| 我的订单 `?tab=orders` 与详情 | 查看本人项目、份数、固定金额及四阶段状态；详情核对原文件版本、交易引用、异常/退款，并可提交关联工单。 | 无订单返回项目；付款失败、合约托管中、退款处理中和已退款分别显示；工单关闭不改变金融状态。投资者端不以企业钱包到账代替退款状态。 | Issuer 订单与付款托管、登记、Mint/Release 事件须关联同一原订单，M/V 不能读另一渠道订单。 |
| 我的持仓 `?tab=holdings` 与详情 | 仅登记确认后进入；核对法定权益、Token 交付、限制、来源订单，沿入口看披露和收益。 | 未登记不生成持仓；Token 未交付、对账异常或余额待核实不得推断可领取资格。 | Issuer 固定快照与当前持仓须分开查看，快照不被后续状态改写。 |
| 收益与本金 `?tab=returns` 与详情 | 收益、债权本金分列；详情核对期间、Record Date、净额、备付、可领取、已付及方式。只有**该批次经 Issuer 确认、备付且确实可领取**时可点“领取收益”。 | 直接支付只看收款状态；处理中/Unknown 不得连点，失败核对原请求并联系客服，异常持仓禁止领取。住宅与债权的同源 Claim 已在本机 Chrome 联测，生产支付服务仍待工程接入。 | 住宅金额来自已核净租金与明确换算；债权本金不计入收益，Claim 结果回 Issuer 原批次并投影到本人原订单。 |
| 消息 `/messages` 与详情 | 查看消息并标为已读，点关联业务回订单、披露或客服记录。 | 无消息显示空态；已读不代表业务成功或法律送达。 | 只看当前账户与渠道消息。 |
| 披露 `/disclosures`、文件与公告详情 | 核对项目、来源、版本和风险；从详情或历史订单进入对应文件。 | 无权或版本缺失时返回项目；候选正文和下载不构成正式文件原件或签署。 | 历史订单继续引用当时公开版本。 |
| 支持 `/support`、工单列表与详情 | 选类别及本人订单，填写描述后提交；在详情补充回复并回原业务页。 | 无订单仍可提交一般问题；不要在描述中输入真实敏感资料；工单状态不改付款或登记。 | 工单仅属于当前账户和渠道。 |
| 条款 `/terms`、隐私 `/privacy` | 阅读当前占位说明并返回来源页。 | 正式协议未批准，不能用占位内容替代有效法律签署或隐私告知。 | V/M 的真实法律文件须由工程和法务另行接入。 |

## 9. 页面截图与证据版本

下表“本次联测”图片来自 Issuer PR #22 的同源真实 Chrome 操作，使用 V/M PR #23 的 `9c7f898f201ea3797fc31bdde26c5a95f0d3e8eb` 构建；后续 PR HEAD `69dfa0cc590a4956a6c79cd83bb1f2832598a9c4` 只收紧旧演示入口的本机门控，已做类型、构建与门控检查，**未重拍这些业务页截图**。V/M 共用页面结构，本次以 V 端逐页核对，另拍 M 端首页、列表、账户、订单、持仓、消息和客服；各渠道的数据范围仍分别检查。“历史结构参考”仅用于尚无当前联测截图的状态，不能代替当前版本视觉验收。

| 页面/状态 | 本次联测截图 | 历史结构参考 |
| --- | --- | --- |
| V/M 首页和投资机会列表 | [V 首页](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/38-v-home.png)、[V 列表](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/39-v-opportunities.png)、[M 首页](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/55-m-home.png)、[M 列表](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/56-m-opportunities.png) | — |
| V 住宅详情、M 上架后详情 | [V 详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/15-v-same-source-before-listing.png)、[M 详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/18-m-same-source-listed.png) | [M 首页](../V1.1/evidence/vm-final/08-m-home-1440.png) |
| M 未申请、审批上架、暂停 | [未申请直达阻断](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/16-m-blocked-before-application.png)、[审批前首页空态](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/16-m-home-before-listing.png)、[审批后首页](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/18-m-home-after-listing.png)、[暂停直达阻断](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/19-m-paused-blocked.png) | — |
| V 债权详情与 M 上架 | [债权条款](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/20-v-debt-contract-and-return.png)、[M 债权](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/22-m-debt-after-listing.png) | — |
| 企业资料、登录服务不可用 | — | [企业资料](audits/productization/07-issuer-company-1440.png)、[登录服务不可用](audits/productization/13-login-service-closed-1440.png)；尚无当前同源截图 |
| 账户概览、资料、KYC、钱包、安全 | [V 概览](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/40-v-account.png)、[资料](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/41-v-profile.png)、[KYC](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/42-v-kyc.png)、[钱包](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/43-v-wallets.png)、[安全](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/44-v-security.png)、[M 概览](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/57-m-account.png) | — |
| 认购金额、付款请求、进度 | [金额](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/24-m-shared-capacity.png)、[付款](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/22-v-order-created.png)、[进度](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/23-v-order-fulfilled.png) | — |
| 订单列表/详情、持仓列表/详情 | [V 订单](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/45-v-orders.png)、[订单详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/46-v-order-detail.png)、[V 持仓](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/47-v-holdings.png)、[持仓详情](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/48-v-holding-detail.png)、[M 订单](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/58-m-orders.png)、[M 持仓](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/59-m-holdings.png) | — |
| 住宅收益、债权本息 | [V 住宅收益](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/36-v-issuer-paid-income.png)、[M 住宅收益](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/37-m-issuer-paid-income.png)、[V 债权本息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/37-v-debt-principal-and-interest.png)、[M 债权本息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-20261130/38-m-debt-principal-and-interest.png) | [利息详情](audits/productization/32-distribution-interest-1440.png)、[本金详情](audits/productization/33-distribution-principal-1440.png)、[领取处理中](audits/productization/62-claim-processing-1440.png)、[结果待核实](audits/productization/72-distribution-unknown-detail-1440.png) |
| 同源 Claim 住宅与债权 | [住宅 V 可领取](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-claim-residential-20261201/36-v-claimable.png)、[V Unknown](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-claim-residential-20261201/37-v-claim-unknown.png)、[V 已付](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-claim-residential-20261201/38-v-claim-paid.png)、[M 失败](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-claim-residential-20261201/40-m-claim-failed.png)、[债权 V 利息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-claim-20261201/31-v-interest-claimable.png)、[M 本金已付](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-claim-20261201/39-m-principal-paid.png) | [住宅关联日志](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-claim-residential-20261201/claim-summary.json)、[债权关联日志](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-debt-claim-20261201/claim-summary.json) |
| 消息、披露、客服、工单与法律占位页 | [V 消息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/49-v-messages.png)、[披露](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/50-v-disclosures.png)、[客服](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/51-v-support.png)、[工单](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/52-v-tickets.png)、[条款](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/53-v-terms.png)、[隐私](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/54-v-privacy.png)、[M 消息](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/60-m-messages.png)、[M 客服](https://github.com/mirrorshang/rwa-saas-platform/blob/feat/v1.1-issuer-investment-disclosure-and-spv/docs/V1.1/evidence/joint-dubai-20261130/61-m-support.png) | [消息详情](audits/productization/35-message-detail-1440.png)、[披露文件详情](audits/productization/37-disclosure-document-1440.png)、[公告详情](audits/productization/38-announcement-1440.png)、[工单详情](audits/productization/40-ticket-detail-1440.png) |

原直接支付浏览器日志覆盖住宅 65 页、债权 29 页；新增同源 Claim 定向运行覆盖住宅 44 个页面状态、债权 30 个页面状态，重点保存 V/M 可领取、Unknown、成功、失败及本金详情。两次 Claim 运行均无 Console Error 或横向溢出。新证据对应隔离本机联测，不代表生产支付与法律凭证；全站详情和异常态仍须逐页签收。
