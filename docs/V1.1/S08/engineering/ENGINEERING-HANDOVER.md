## Issuer 1.1 最终前端交接（1.1.0，2026-12-14）

唯一规格为[正式PRD](../../../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)，实际发布/分支/测试见[发布索引](../../../ENGINEERING-HANDOVER/ISSUER-V1.1.0-RELEASE.md)。绑定已验收候选6d757044、业务源码dc8173a4，本轮无业务规则变更。下文旧版本/实施状态按日期保留；真实API均为需求契约而非已接入服务。

实施阅读顺序：PRD→使用手册→[字段字典](DATA-DICTIONARY.md)→[状态机](BUSINESS-STATE-MACHINES.md)→[API与数据契约](API-AND-DATA-CONTRACT.md)→[后端待办](BACKEND-IMPLEMENTATION-BACKLOG.md)。Object ID/tenantId及版本是权威边界；固定确认/发布/登记日/逐人分配快照不可被当前资料覆盖。

服务端接入必须分别实现身份/KYB与文件、资产权益版本/容量、发行任务与公开白名单、订单/托管核验、配售/登记、原子Mint+USDT释放、授权退款、计划/报告/决议/唯一批次、备付/Claim/实付、本金清偿、审计与报表投影。请求携带租户、主体权限、expectedVersion和幂等业务键；回执分submitted/processing/final/failed/reverted/unknown，不接受前端成功标签直接入账。

原始链上事件先存证，chainId+规范化Hash+logIndex唯一；监听与定时游标补扫共同恢复，Unknown先核原意图/receipt；已链上成功只补投影，不再Mint/转账。登记先于同交易Mint与固定钱包Transfer，部分实配差额按原付款授权退款，企业无退款权限。租息股息/本金逐人应付冻结，跨期同决议唯一批次、shared合约按tenant/source/scope/batch隔离，服务端验证合约余额/权限/重放/重入及最终性，生产安全未验证不可直接上线。

验收至少保留：历史快照不变、并发容量、重复/冲突Hash和不同Log、多付款不超配售、错误钱包/未登记/未知不计到账、退款原付款关联、租金绝对比例与尾差、多期同源、Actual/365与实际本金、股息完整分母、未到登记日、重复提交/领取、部分领取企业完成但未付、本金未实付不得清偿、跨租户与公开白名单、时区精度、CSV脱敏/公式注入。接口路径和Provider能力由工程师另行定稿，不实施本Goal之外的真实接入和部署。

---

# 工程师总交接指南

> 最终演示存储补充：切换原投后专项时清理的仅为本轮closure命名空间（私有预置与公开投影均可重建），原账号及原pi专项持久化原文保留。原pi数据写入遇QuotaExceededError时，当前修改降级保存到同一pi前缀的sessionStorage，读取优先本会话，退出浏览器后重新读取原持久化；不删除或覆盖原文，不把存储失败算成功。若会话也不足则仍进入原保护页。完整场景切换会恢复对应预置，勿把演示会话当长期数据保存。

## 2026-12-14 最终产品收口工程接续

基线91ba8d9972f7baad1f8290882630e958831a7787，开发独立分支codex/v11-final-product-closure，最终正常快进推送PR55累计分支，禁止force/main合并/改PR53或PR54。最终源码SHA、CI与运行对齐以[最终报告](../../FRONTEND-REMEDIATION/ISSUER-V1.1-FINAL-PRODUCT-CLOSURE-REPORT.md)实际回执为准。

新只读issuerAnalytics复用reportProjection/fundsSummary/fulfillmentTasks/tokenContractInventory，页面和analyticsCsvRows共用结果。fundsSummary按快照钱包筛选；receiptView与订单汇总针对本payment，事件键保留chain/hash/log；退款按原payment。不得替换为UI累计或新增业务账本。

issuerStatus按域显示且不改枚举；issuerPresentation统一UTC+8、原精度、csvText BOM与公式防护；issuerNavigation/useRouteFilter提供详情归属、表单深链和查询保留。finalProduct.css只覆盖最终展示。完整演示finalProductDemo复用原模型，独立前缀v6；仅公开issuer-sites投影跨到V，issuerPublicScope在显式参数下禁止回退原存储。

后端接口仍须提供租户权限、稳定业务对象/事件ID、chain/hash/log/最终性、原任务幂等、固定版本与钱包、各类实际事件时间及精度、当前余额asOf、批次逐人应付/可信备付/开放资格/最终支付。图表不补造缺失历史；返回未知值并标口径。部署只允许本地前端候选，不推断生产服务可用。

最终验证命令：Issuer node --test src/*.test.mjs，tsc --noEmit -p tsconfig.json，vite build；V/M受影响postInvestment/postInvestmentSafety/publishedDisclosure/issuerSites/issuerPublicScope测试、tsc及build。新测试已纳入默认测试命令，实际结果以证据日志及GitHub CI为准。真实KYC/KYB、法定权益登记、生产合约部署、RPC/Signer、真实链上监听、生产USDT支付、生产Claim、实际共享合约资金隔离、后台调度、真实通知及尚未建设的下架审批闭环均为 **NOT VERIFIED**。

---

## 2026-12-14 V11-073／074／075 集成现行说明

本节记录 2026-12-14 总控明确授权的 V11-073／074／075 集成，优先于下文对应专项“待实施／待复测／待授权”及旧三合约分区描述；历史原文、第一次 Token 人工验收未通过及原证据保留。产品负责人对两个原候选的结论为“暂定人工验收通过”，不等同于生产验证或所有历史组合通过。原候选：V11-073 源码 `0e3b54a1a20a3b2f1c0262fa43b0d67056d8c750`、文档 HEAD `9db309e1282bd81eb5d12c2cd5396acb880f4cc2`；V11-074／075 源码 `18df43cbcefcef745c19922c23d2c9aa6a217eea`、文档 HEAD `7217add1d6c3e2b5a208f77f8cc384f934e37cd6`。

集成冲突仅 App.tsx 四处：合并两组导入；显式模式初始化及作用域存储；Token 不持久化、投后仅前缀持久化；两入口授权显示。投后默认自动启用改为显式 piScenario，显式 Token 入口优先；投后进入清理 Token 会话模式，站内路由保留 piScenario。投后日期、Issuer／联测／站点自动同步均使用同一隔离存储，防止污染原账户。

新 DistributionBatchDetail 补回对 tokenTransactions 既有源引用的按钮；Token 原详情保持按原 payment／batch ID 反查，未重写 Query 或事件算法。集成脚本支持独立地址及证据目录；verify-specialist-integration-browser.mjs 专门覆盖双向关联与同会话隔离。

本地实际结果：Issuer 262/262，V/M 受影响模块 55/55；TypeScript／Build PASS。Token 自动浏览器 15/15，投后选定 16/16，联合 8/8，浏览器错误为 0。构建仍有原体积提示。生产接入及 CI／发布回执以集成报告为准。

全局 V11-069～072／V11-071-S1、实收钱包筛选统计、同交易多资金事件、原安全及历史缺源问题继续开放。真实 KYC/KYB、权属登记、合约部署、RPC／Signer／监听、USDT、Claim、共享合约资金隔离、后台调度／通知及下架审批闭环均 NOT VERIFIED。

集成验证、受保护引用与最终交付状态见[集成报告](../../FRONTEND-REMEDIATION/ISSUER-V11-073-075-INTEGRATION-REPORT.md)。

---


## 2026-12-14 V11-073 R2 现行实现

第二轮整改完成，待产品负责人人工复测。V11-073不关闭，第一轮自动化通过但人工复测未通过的结论保留；全局V11-069～072不关闭，V11-047及生产未验证项不关闭。V11-074～075保持已批准、待实施。

本轮仅依据批准版本0a44dbf0的最终优化PRD §9，优先于旧§4～6及第一轮三区域说明。保留单一权益列表及合约管理/交易记录两导航；详情仅Token合约、各轮认购合约两个同级全宽区，不独立展示平台分配合约，底层共享关系及分配交易/证据/隔离保留。交易详情为概况、实际结果、关联业务，历史/技术及更多关联默认折叠；一个标题/返回入口，1920/1440/1280均实测并保存截图。

实际新窗口演示入口：Token管理列表“体验完整演示”，或 http://127.0.0.1:5195/token?tab=合约管理&tokenDemo=normal 。独立sessionStorage选择正常/异常场景，不读写原业务localStorage、不执行账户或网站同步；正常三类权益、同权益3轮发行/3独立认购合约、90已交付Token及原关联资金/分配可查；异常从顶部切换，退出演示或顶部退出均回原账户。正常与异常不混合，不补造原历史，不新建账本，测试地址无生产外链。

两项关注均实际复现并修复：未核验Token/Mint事件不计成功数量，USDT按独立事件证据；同Hash跨期130USDT筛选分别100/30，详情保留130及各Log，无法归属拆分的共同事件不冒充本期额。源码0e3b54a1a20a3b2f1c0262fa43b0d67056d8c750；原发布/订单/登记/支付函数与历史安全投影未改。实测Issuer252/252、TS/Build、Token浏览器15/15、必要保护12项通过；构建大chunk提示保留。真实部署/RPC/Signer/监听/支付与资金隔离NOT VERIFIED，完整生产及所有复杂边缘不代验收。

[第二轮报告、字段、截图及负责人复测清单](../../FRONTEND-REMEDIATION/ISSUER-TOKEN-MANAGEMENT-ROUND2-DELIVERY.md)。下文旧结构与旧状态按原轮次保留。

## 2026-12-14 V11-073 Token 专项交接

源码 ac4baa234eb7f50b30dde689a0e12f3c7d8adead，继续原分支 codex/v11-issuer-post-investment-remediation / Draft PR55；已修复待产品负责人复测，不合并。三类合约及交易页面依据[最终统一优化PRD §2～8](../../../PRODUCT/V1.1-ISSUER-FINAL-OPTIMIZATION-PRD.md)，其他全局优化及V11-074未实施。

tokenManagementQuery.ts 为只读查询：复用 tokenRecordView / receiptView / refundView / canonicalFundPayments / instrumentCapacityView；可选 tokenQueryEvidence 仅企业范围内稳定身份、兼容版本及source-linked链上观察，无金额/余额。没有生产适配器；现有缺身份期次独立待核实，原分配无Hash回执保留业务记录。fixture仅被测试脚本调用，不向真实用户状态自动注入。新工程师须落实三类真实网络/地址/版本、每期Mint额度与全局上限、真实原子回滚、退款、批次隔离/冻结权益/防重、监听最终性/重组及租户授权，不能将Sandbox地址或界面状态当可信外部依据。

Issuer全量248、类型与构建及Token/保护浏览器通过；末次无效旧Token ID补修已定向复验和类型检查。构建大chunk提示保留。自动化不能代替本金新批次完整支付、股息全部边缘组合及生产服务验证，原V11-047未关闭。保护函数与基线一致；未修改原资金/Token证据实现或其他模块源码。候选5195/5196原服务继续使用，不重置负责人Sandbox。[交付、命令、证据及缺源清单](../../FRONTEND-REMEDIATION/ISSUER-TOKEN-MANAGEMENT-FINAL-OPTIMIZATION-DELIVERY.md)。

## 2026-12-14 第二轮项目中心化已实施（待负责人复测）

源码191b614b11ab037891b68a17e9060d40095dd9c2。新增projectCentered只读投影及三个局部订单/资金/分配组件；复用IssuerLifecycleViews、原OfferingLifecycleActions和RentForms/本息/股息函数，不新增数据库、项目实体、支付或审批。原资产/权益/发行创建、KYB/钱包/门户/股本更新函数与第一轮源码一致。

项目深链接/revenue?offering=ID&section=overview|holders|history|materials；原/offerings/ID仍为发行档案。订单/付款/登记/Token/批次使用record和id准确定位，兼容旧中文tab/LIF引用，返回保留来源筛选。无权限/无效ID明确提示，不默认选其他项目。

本地242/242、TS/Build；第二轮14项与保护8项独立浏览器通过，实际V同步验证通过。沿用5195/5196及原启动脚本，无依赖变更；未读写用户Sandbox。生产服务和未覆盖组合见[报告](../../FRONTEND-REMEDIATION/ISSUER-ROUND2-PROJECT-CENTERED-DELIVERY-20261214.md)，禁止据前端Sandbox标生产PASS。


## 2026-12-14 第一轮已验收保护基线

产品负责人已确认第一轮九项及发行详情精简/字体补修全部人工验收通过。第二轮起点保护：累计最终源码f39a8bef96199dfbb46db2d4c295296d6e542242，已验收候选及文档收口前远端HEAD a03bf655168161ca684957f63959c733119a50da；两项CI成功。完整源码tree、CI链接、运行地址、保留分支及本次检查见[阶段收口记录](../../FRONTEND-REMEDIATION/ISSUER-ROUND1-STAGE-CLOSURE-20261214.md)。

OfferingReviewSummary及当前01～06、同页抽屉、05单份检查、06声明、标签10px/数值12px和紧凑缩略图均属于已验收成果，第二轮不得误回退至旧七区默认展开。本次只改文档，已有源码、用户本地Sandbox及启动方式保持；发现5195未运行后按原脚本恢复同一5195/5196环境，未操作浏览器存储。

第二轮项目中心化规格及原台账保持原样；第一轮验收前提已满足，仍须等待正式开发指令。此前“待人工复测”的第一轮描述为历史状态，其他范围及生产服务限制继续有效。

## 2026-12-13 人工验收第一轮交接

本轮只按最新台账第一至第三组实施，保留fc90f0dd及其6个负责人文档提交。三模块代码提交d48db118、192a4169、cfbbfbd6；详见[本轮报告](../../FRONTEND-REMEDIATION/ISSUER-FINAL-MANUAL-ROUND1-FIX-REPORT.md)。

residentialReference与既有金额读取共用新Ready/发行二次检查；imageUpload实际解码；offeringReview固定来源版本，OfferingReviewDetails不扩大文件权限；声明随readinessFingerprint失效。旧界面测试输入更新至新字段并加入必要图片，原业务断言保留。

start-post-investment-candidate同时启动Issuer5195与V内部5196（base/investor-app），5195将/v和/investor-app代理到现有V应用。共享仅rwa-v11-issuer-sites受控公开注册表；不是新API、服务器数据持久化或生产隔离方案。生产域名/DNS、租户唯一前缀全局校验与权限须后端工程实现。浏览器存储按origin隔离，本地测试入口须从同一5195站点打开；不要只复制一个缺少配置的跨端口URL。

V仅改品牌/公开站点读取、项目图片及状态展示；老股固定企业钱包口径通过仅限savedIssuerSite的读取选项承接，保留其他渠道原行为和测试。无M/Website业务重构，无资金/Token/收益/报表回改。235/235 Issuer及V相关24项、两端类型/构建通过；浏览器真实验证和剩余限制见报告。停止后等待人工复测。

## 2026-12-13 Issuer PI-01～04 累计候选交接

当前实现只涉及Issuer前端、Mock和文档；以[批准规格](../../../PRODUCT/V1.1-ISSUER-POST-INVESTMENT-UI-READY-PRD.md)及[最终交付报告](../../FRONTEND-REMEDIATION/ISSUER-POST-INVESTMENT-FINAL-DELIVERY-REPORT.md)为入口，历史报告保留。

- 复用 postInvestmentPresentation / tokenEvidence / postInvestmentLifecycle / rentEntitlements / postInvestmentReports 投影，禁止新增第二套资金、登记或容量账本。报表资金使用既有fundsSummary去重。
- recordBusinessChanges在App状态提交边界记录实际变化和新批次时间；初始数据不回填历史。拒绝记录与成功记录区分；幂等依赖业务对象及原请求。
- 新租金固定property-net-v1，来源/多期/重叠/比例/微USDT尾差由业务函数检查。旧确认历史保留独立事实；不批量迁移已付金额。
- Token证据旧数据仍缺可信接收钱包、合约身份及Mint独立区块。真实接入必须来自授权服务，不能从付款网络推断或用静态勾选补齐。
- 启动apps/issuer/scripts/start-post-investment-candidate.mjs，独立5195，动态注入Git HEAD meta；不要停旧服务。验收脚本verify-post-investment-browser.mjs使用已有Playwright和独立headless配置。
- 231/231、TypeScript及Build通过，构建仍有chunk>500kB提示；两CSV已真实下载，证据归档于报告同级ISSUER-POST-INVESTMENT-EVIDENCE。PNG留本机cache，因未安装Git LFS不提交二进制、不安装工具。

PR55保留Draft/Open/Unmerged，base为PR54分支；main、PR53、PR54不改。最终文档HEAD、CI和运行meta在PR及本机final-delivery-version.json核对，不将源码SHA当作文档最终HEAD。产品最终人工验收、生产服务和未覆盖角色/异常路径均未完成。

## 1. 先固定读取版本

优先核对：

1. 当前产品批准文档、V1.1 Delta 及 [认购资金托管与自动释放 DEC](../../../PRODUCT/DEC-V1.1-SUBSCRIPTION-ESCROW-REGISTRATION-MINT-RELEASE-20261211.md)。
2. `docs/V1.0/openapi.yaml`。
3. `docs/V1.1/V1.1-OPENAPI.yaml` 及 `V1.1-API-DIFF.md`。
4. S07 最终交接、页面矩阵和证据。
5. 本目录字段字典、状态机、前后端映射和后端待办。

GitHub PR、远端 HEAD 和生产服务状态不以本地文档推断；本地 S07 HEAD 仅用于追溯。

## 2. 当前工作树

- S08 文档分支：`codex/s08-engineering-handover`。
- 基线：Issuer S07 HEAD `955641f7ec8bbf30ebb51a53ae45da8f41351afd`。
- V/M 参照：`codex/s07-vm-ux-final` HEAD `f12bb057b47b71cb03be285036cdfc35141f1c9e`。
- 本轮只允许修改 `docs/V1.1/S08/`。

## 3. 推荐实施切片

1. 认证、Tenant、渠道和权限。
2. 文件、资产和版本。
3. 权益、SPV、映射和 Ready。
4. Offering、发布和 Listing。
5. 账户、KYC、钱包和认购。
6. 支付、配售、登记和 Token。
7. 持仓、收益、本金和 Claim。
8. 消息、客服、审计和运维。

每个切片都要先确定数据权威，再实现读模型和写模型。不要让前端 Sandbox 状态直接成为服务端状态。

## 4. 关键工程原则

- 金额用定点或字符串传输，明确 U、原币和汇率依据。
- 快照对象不可变；草稿修改生成新版本。
- 文件访问按账户、渠道、文件 ID、版本和权限逐次授权。
- 订单、支付、登记、Mint/Release、退款、Claim 和外部 Provider 调用都必须幂等。
- 认购款先进入 Offering 支付合约托管；登记有效后 Mint 与企业钱包自动收款必须同一笔链上交易完成。
- 实时监听与定时核验双机制恢复状态；Unknown 查询原交易，不能重复发送金融交易。
- V1.1 Issuer 不提供募集款领取/划拨/结算申请；退款由平台授权服务处理，Issuer 仅只读查看。
- Unknown 是需要查询的中间事实，不是成功或失败。
- 当前持仓和 Record Date 历史快照分开建模。
- 债权本金与利息分开建模，本金不进入收益账。
- V 和 M 的账户、订单、持仓、消息和客服数据隔离。

## 5. 未决事项

真实数据库 schema、RBAC 细节、Provider 选型、法域/地区、钱包托管、链上部署、法定登记、法律文件和生产资金账本尚未完成确认。遇到这些事项应标记为待产品、法务、安全或工程负责人确认，不能从 Mock 推断生产结论。

## Batch 08 Issuer 前端交接

`apps/issuer/src/fundsView.ts` 是本批只读证据投影。接入真实服务时须提供原始 Payment/Refund Intent、最终交易、Mint Log、USDT Transfer Log、Offering 固定钱包快照、配售和有效登记，不得直接写入「企业到账」布尔值。余额须由独立可信钱包余额服务提供；当前前端留空。退款和普通转出入口均未接入真实服务。Website Issuer Workspace 与 V/M 按用户最新要求延后，不以本批 Issuer CI 代表它们通过。

## Batch 09 Issuer 前端交接

独立投资者页已移除，底层 Investor/KYC 关系保留；旧深链跳转订单页。`Order.kycAtOrder` 为新 Mock 订单时点快照，生产应从权威准入快照读取。订单页仅引用已有付款、托管、配售、登记、Mint、退款与企业收款证据；持有人页仅引用有效权益、Token 操作和已冻结 Record Date 快照。历史 Mock 缺权威数据时显示未记录/待核实。V/M 页面 V11-046 延后至人工验收，不以 Issuer 通过代替跨端验收。

## Issuer 累计集成待接入

退款观察新增可选资格、异常来源、尝试序列及最后状态时间；前端只读。钱包外部收款二维码、真实余额、可用余额、手续费和受控转出授权都缺服务来源；转出表单禁用提交。生产接入必须由钱包所有者或准入 MPC/Signer 处理签名，不能把前端输入视为实际出款或退款。

## Issuer 独立收尾候选交接

钱包二维码在前端从已验证 OP Mainnet Sandbox 地址编码，不查询外部服务，也不表示真实生产收款配置已核验。上线前必须从权威钱包服务重新确认网络、Token、地址和归属。持有人逐笔权益历史由 `holderRightsHistory` 从原登记/转让/清偿来源只读重建；生产需提供同等可信且可审计的登记事件、更正记录及时间顺序。历史缺证据时展示待核实，不补造权益变动。
