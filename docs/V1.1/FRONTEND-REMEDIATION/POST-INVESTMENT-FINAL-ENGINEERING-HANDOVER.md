# 投后专项工程交接

## 2026-12-14 V11-073／074／075 集成现行说明

本节记录 2026-12-14 总控明确授权的 V11-073／074／075 集成，优先于下文对应专项“待实施／待复测／待授权”及旧三合约分区描述；历史原文、第一次 Token 人工验收未通过及原证据保留。产品负责人对两个原候选的结论为“暂定人工验收通过”，不等同于生产验证或所有历史组合通过。原候选：V11-073 源码 `0e3b54a1a20a3b2f1c0262fa43b0d67056d8c750`、文档 HEAD `9db309e1282bd81eb5d12c2cd5396acb880f4cc2`；V11-074／075 源码 `18df43cbcefcef745c19922c23d2c9aa6a217eea`、文档 HEAD `7217add1d6c3e2b5a208f77f8cc384f934e37cd6`。

前文“PR56冲突待授权”是原独立交付历史。现已明确授权集成，App.tsx 逐处解决，双方源提交保留为父系；Token Query／证据原样承接。统一主机仅显式 piScenario 启动投后演示；全部自动同步走 rwa-pi-final-v2:<mode>: 前缀，Token 仍使用当前会话内存夹具。

全局 V11-069～072／V11-071-S1、实收钱包筛选统计、同交易多资金事件、原安全及历史缺源问题继续开放。真实 KYC/KYB、权属登记、合约部署、RPC／Signer／监听、USDT、Claim、共享合约资金隔离、后台调度／通知及下架审批闭环均 NOT VERIFIED。

集成验证、受保护引用与最终交付状态见[集成报告](ISSUER-V11-073-075-INTEGRATION-REPORT.md)。

---


本次仅前端原型。唯一目标规格为V1.1-ISSUER-PROJECT-OPERATIONS-OPTIMIZATION-PRD.md §1～11；当前任务明确授权实施。旧“待实施授权”保留历史。

固定合同字段保存在Instrument.terms，随原确认/发布快照冻结：fulfillmentSchema、firstPeriodFrom/To、firstPaymentDate、paymentDateRule（月末/固定日）、paymentDay、recordDateRule、allowFinalSettlement；普通股reviewReminder/reviewFrequency/firstReviewDate仅管理提醒。历史缺源不回退最新权益计算日程。债权仍由原createDebtSchedule创建月息/Actual365/到期还本事件。

contractPlan负责日期预览；prepareFulfillment仅幂等准备原债权计划；fulfillmentTasks从固定合同、合法权益、原报告/决议/批次和支付派生待办。唯一键沿用原Offering/利息事件/本金/物业期间/股息决议；发布、进入、刷新、业务日期及源状态变化重算，不另建财务状态机。提醒默认收益7日、本金30日，逾期独立于业务状态。

batchOperationView为项目、批次、首页及消息共用企业操作投影。actual paid来自原DistributionPayment且按batch+holder去重/冲突校验；金额异常/Unknown不计成功。历史债权在清偿名册和处置过程中使用仅内存的付款前冻结来源验证视图，重新校验原源资料；从不回写或解除支付门禁。本金最终完成仍引用原DebtCompletion。

Distribution.claimProvision是本地测试原备付/开放证据（source、scope、fundedMicro、openedAt、eligibleHolderIds），不能当生产托管证明。原三参fundClaimBatch仍兼容旧调用并保存原已开放含义；新UI明确传open=false，再经openClaimBatch开放。部分备付在同批次supplementClaimFunding续办。原recordClaimRequest与jointClaimEvents对有新证据的批次同时要求合法开放、足额及收款权限；旧未升级批次不伪补备付证据，企业状态显示待核实，但原已存在领取/付款结果继续保留。

RentReport保留实际收入、费用、明确期间和共享sourceReportId。非月度只接受匹配固定合同期间，不将已分月度再次汇总。零净收益须真实证据、原合法名册和企业确认，noPayable挂回同一报告，不新建0额批次。负净收益沿用原拒绝规则；新增亏损结转等未经批准算法未建设。

生产依赖：后台事件/定时补扫、权益历史Provider、受控旧合同资料补充、真实备付凭证/权限与共享资金隔离、Signer/支付回执/重放保护、真实投资者Claim、消息通知送达。所有生产Gate均NOT VERIFIED。下架原闭环缺失，需后续经批准的服务；本次不以按钮或本地状态伪造完成下架。上架展示只读取原M平台申请/审批源，原demo-host自动审批行为未改。

集成：PR55于本轮期间独立推进至9db309e1，两个专项共同修改App.tsx，PR56目前冲突，不能强制覆盖/合入未验收代码。原Token模块、Query/Event及其证据未修改；本专项通过tokenContractInventory取得旧路由ID，最终联合核对新Token详情关系。data.ts、v11Instrument、v11PublishedDisclosure、OfferingReview*、RentForms、jointTestState为其他公共潜在集成文件。两专项独立验收后由总控授权解决App增量，再执行258项、Token第二轮、投后17项、跨端Claim与导航联合回归。

GitHub PR merge冲突导致常规pull_request CI不触发；专用issuer-post-investment-candidate.yml仅在本专项分支push触发，权限contents:read，执行原Issuer相同测试/类型/构建；不修改原issuer-v1或全局工作流，不借合并触发测试。
