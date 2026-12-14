# Issuer V1.1 投后管理专项最终交付（V11-074＋075）

状态：**专项开发完成，待产品负责人人工复测。** 本报告不代表人工验收通过，不关闭原问题。

## 1. 版本、授权及独立交付

日期：2026-12-14（Asia/Shanghai）。产品基线0a44dbf027da0af0fa4836bb806c010a3fc63a3a；唯一目标为专项PRD §1～11。当前任务附件正式授权V11-074/075及适用069～072，不以文档旧授权措辞阻断本次实施。已读取专项、项目中心化、原投后、最终优化、PRD Delta、永久台账及资金DEC；原资金/历史/权限门禁继续有效。

业务源码：18df43cbcefcef745c19922c23d2c9aa6a217eea；前序源码cbd47d752c18d6021f125f04ed1aafaaa70540fe。独立CI配置提交：272e6a6f4c67fec4a44ae35bb98ec412a827a198；最终业务源码18df43cb的独立CI已完成SUCCESS。文档提交为本报告所在分支最新docs提交（提交后可通过 git log -1 -- docs/V1.1/FRONTEND-REMEDIATION/ISSUER-POST-INVESTMENT-FINAL-OPTIMIZATION-DELIVERY.md 查询）；最终文档完整SHA另列于PR56交付索引。

独立分支codex/v11-issuer-post-investment-final-optimization；工作树C:/Users/82623/.codex/worktrees/v11-issuer-post-investment-final-optimization/rwa-saas-platform。[Draft PR56](https://github.com/mirrorshang/rwa-saas-platform/pull/56)，仅目标codex/v11-issuer-post-investment-remediation。未修改原工作树、5195/5196、PR53/54或main；无force push或合并。

## 2. 实际实施内容

V11-074：项目运营按Offering展示紧凑卡片，全部项目/跨项目待办双视图；零订单已发布项目可见；认购与履约独立；申请/实配/交付、托管/到账/退款不混算；有效分母才绘进度。真实异常、逾期及待办优先，搜索/类型/范围/视图/状态可恢复。四标签及原holders/history深链兼容，跨页入口打开同一来源/批次。

| 标签 | 已实施字段及职责 |
|---|---|
| 运营概览 | 固定计划Token/单价/目标、有效期限、认购状态、有效持有人；实际申请/配售/交付、企业到账/托管/退款；原当前/历史/冻结名册、搜索、持有人详情和CSV |
| 项目履约 | 当前待处理、实际金额或待核算原因、合同日期、唯一主要动作；未来计划默认摘要/折叠；同源报告、决议、历史批次、零收益及分阶段本金清偿 |
| 发行进度与操作 | 原始/有效日期、原调整/暂停/恢复/结束/收尾操作及历史；读取原平台上架申请/审批结果；缺失下架闭环明确说明 |
| 关联资料 | 原固定资产/权益/钱包、发行档案、附件和Token原合约入口；不使用未验收Token新页面 |

V11-075：唯一有效批次一行，六核心列，项目/类型/状态/期间/关键词筛选；统计按筛选后唯一批次。统一四区详情：概况、企业处理进度、分类真实计算依据、折叠明细及凭证。确认前逐人核对，长名单20条分页、原CSV保留。移除等待投资者领取无效按钮。

必要关联：权益新增最小合同日程和可选审议字段，原发行摘要/确认/公开白名单承接；原首页待办和消息入口复用同一投影，按稳定事项ID去重；实际事件沿用UTC+8秒级格式，历史分钟/日期不补秒。没有整体重做首页、报表、钱包、资产或Token。

## 3. 自动计划、业务引导及安全

房地产从固定合同明确起止/首期/发放日/登记规则计算月、季、半年、年，处理短月、月末、闰年、跨年和首末短期、合同允许的到期后最后结算。只根据实际物业收入/费用和原绝对参与比例算法核算，季度等使用明确期间；同物业多轮同源、防重叠/重复分配，历史600等冻结金额不回算。真实零净收益经企业核对结束同一报告，不制造零交易。

债权成功发布后幂等准备原月息及本金计划，Actual/365 Fixed不扩展自由频率；实际本金及合法历史权益决定应付，授权本金只作参考。核对→系统准备合法登记日名册→逐人试算→唯一原批次→确认/支付→清偿名册→必要Token处置→原清偿确认。清偿中只读历史投影与原金融mutation门禁分开，原函数不放宽。

普通股可选周期审议，不是固定分红或逾期债务；有效决议沿用原全体合资格股份分母、平台/外部拆分和跨轮次唯一批次。实际浏览器已录入新基础股息决议并确认、备付、开放。

计划/待办为原合同与事件派生；仅债权计划按原函数自动补齐，不自动确认债务、建批次、提前冻结或扣款。刷新、日期变化、权益/批次变更重算稳定唯一键；旧计划、报告、决议和支付复用。默认7/30日仅提醒阈值，逾期为附加提示，无有效权益或仅个人未领取不造企业逾期。

## 4. 三种独立状态

企业处理、实际支付/领取、合同/本金最终清偿分别记录。足额可信备付、原权限范围、所有合资格收款权限、剩余覆盖及无真实异常全部满足且明确开放后，收益批次才“分配已开放/企业操作已完成”。只剩个人未领取时从企业待办和提醒移除，实际未付继续存在。仅确认、部分备付、足额但未开放不会完成；失败/Unknown或来源冲突恢复真实待办。直接支付依据原成功回执；Claim和直接支付不混用。新增开放门禁也同步至原投资者领取事件投影，不重做V/M页面。真实生产资金隔离未验证。

## 5. 可访问演示及人工复测

[正常场景](http://127.0.0.1:5197/revenue?tab=项目运营&piScenario=normal)；[异常场景](http://127.0.0.1:5197/revenue?tab=项目运营&piScenario=exception)；[批次列表](http://127.0.0.1:5197/revenue?tab=分配记录&piScenario=normal)。/issuer同样可进入。5196已被原PID8212服务占用，改用5197，专项PID25824。两个独立场景存储命名空间，不读取原负责人Sandbox；CLI浏览器使用临时上下文。

完整案例、金额和进入路径见[使用说明](POST-INVESTMENT-FINAL-USER-GUIDE.md)。重点人工复测：四周期实际租金及共源；零收益；开放80/已付40/未付40与待办消失；足额未开放；到期日调整后两期月息及3000本金实际支付、名册/Token/清偿；无决议审议和全体股份股息；原名册/冻结档案/CSV/返回筛选；失败和Unknown原证据；权益日期预览。请勿将测试结果视为真实资金支付。

## 6. 实测与视觉证据

| 验证 | 结果 | 证据 |
|---|---|---|
| Issuer现有全量及专项 | PASS 258/258 | POST-INVESTMENT-FINAL-EVIDENCE/issuer-tests.log |
| TypeScript | PASS | issuer-typecheck.txt |
| Build | PASS；原大chunk警告保留 | issuer-build.log |
| 实际Chrome浏览器 | PASS 17/17，无pageerror/console error | browser-verification.json |
| 受影响既有页面保护 | PASS：资产/权益/发行档案、订单、收款/退款、名册、钱包、Token；只读访问前后原业务对象一致 | 浏览器12/14项及全量 |
| 三尺寸视觉 | PASS：13页×1280/1440/1920，39张实际截图逐张实看 | image-manifest.json及原图 |
| 500人唯一批次 | PASS：原函数构建、主表一行、20条分页、实际领取金额独立 | 500-recipients-detail.jpg |
| GitHub CI | PASS：独立push CI tests/typecheck/build全部SUCCESS | [run 49206919076](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49206919076)，github-ci.json |
| 产品负责人人工验收 | NOT VERIFIED | 待负责人复测 |

截图覆盖项目列表、跨项目待办、概览、房地产/债权/股权履约、发行操作、关联资料、权益字段与预览、批次列表、待处理/已开放详情、清偿结果。原图位于[证据目录](POST-INVESTMENT-FINAL-EVIDENCE/)，13张并排复核图用于比较各尺寸。发现的1280按钮/日期挤压及大空态已修正并重新截图。历史失败尝试保留并单独标识，不冒充最终失败或PASS，见attempt-history.md。

![项目运营1440](POST-INVESTMENT-FINAL-EVIDENCE/01-projects-1440.jpg)
![已开放部分未领取1440](POST-INVESTMENT-FINAL-EVIDENCE/11-open-partial-1440.jpg)
![权益日期预览1440](POST-INVESTMENT-FINAL-EVIDENCE/13-rights-fields-1440.jpg)

## 7. 未完成、限制及工程依赖

PARTIAL：下架原型未具备受控申请及审批闭环，本次不新增服务或假状态；历史缺合同日期仅提示核对并阻断自动排程，未建设未经批准的历史补录流程。负净收益继续原拒绝/合同核对规则，未新增亏损结转算法。审议仅预览未来24次；实际生产需后台持续补扫。常规PR CI被App.tsx并行冲突阻断，独立分支CI验证本专项，不能替代合并后联合回归。

NOT VERIFIED：真实生产KYC/法定登记、数据库与后台定时任务、真实合约/Signer/支付/Claim、资金与共享合约隔离、通知可靠送达、生产上下架。未重复全平台浏览器历史审计；Website/V/M未重设计、其独立CI路径本次不触发。人工验收未代为宣布。

## 8. 文件、集成及总控回填

实际源码/CI变更共31项（30项应用/测试，1项独立CI）：

- .github/workflows/issuer-post-investment-candidate.yml
- apps/issuer/scripts/start-fulfillment-candidate.mjs
- apps/issuer/scripts/verify-final-fulfillment-browser.mjs
- apps/issuer/src/App.tsx
- apps/issuer/src/DistributionBatchDetail.tsx
- apps/issuer/src/FulfillmentTermsFields.tsx
- apps/issuer/src/IssuerDistributionRecords.tsx
- apps/issuer/src/IssuerLifecycleViews.tsx
- apps/issuer/src/OfferingReviewDetails.tsx
- apps/issuer/src/OfferingReviewSummary.tsx
- apps/issuer/src/ProjectHolders.tsx
- apps/issuer/src/ProjectOperationsViews.tsx
- apps/issuer/src/RentForms.tsx
- apps/issuer/src/data.ts
- apps/issuer/src/distributionOperations.test.mjs
- apps/issuer/src/distributionOperations.ts
- apps/issuer/src/finalFulfillmentScenarios.ts
- apps/issuer/src/fulfillmentTerms.test.mjs
- apps/issuer/src/fulfillmentTerms.ts
- apps/issuer/src/issuerModule04.ts
- apps/issuer/src/issuerPage.test.mjs
- apps/issuer/src/jointTestState.test.mjs
- apps/issuer/src/jointTestState.ts
- apps/issuer/src/platformListingSummary.ts
- apps/issuer/src/postInvestmentDemoStorage.ts
- apps/issuer/src/projectFulfillment.test.mjs
- apps/issuer/src/projectFulfillment.ts
- apps/issuer/src/projectOperations.css
- apps/issuer/src/rentEntitlements.ts
- apps/issuer/src/v11Instrument.ts
- apps/issuer/src/v11PublishedDisclosure.ts

文档：本报告、专项PRD实施追加、POST-INVESTMENT-FINAL-USER-GUIDE.md、POST-INVESTMENT-FINAL-ENGINEERING-HANDOVER.md、POST-INVESTMENT-IMPLEMENTATION-NOTES.md及专项证据目录（39原图/复核图/500人及股息截图/历史失败图/日志/清单）。以本分支最终git diff --name-only 0a44dbf0为完整文件清单，证据文件逐项见image-manifest.json。

PR55最新并行基线9db309e1282bd81eb5d12c2cd5396acb880f4cc2，较本任务基线新增4提交。本专项未合入。实际源码交集App.tsx；其他潜在公共文件为data.ts、v11Instrument/v11PublishedDisclosure、OfferingReview*、jointTestState、RentForms及名册接口。PR56当前mergeable=false，保留冲突供两专项验收后总控集成，不强制覆盖，不合并main/PR55。

总控后续回填：V11-074/075候选及069～072投后适用范围、独立复测结果、下架和旧合同工程缺口、Token联合入口/Claim投影回归。永久台账、全局PRD及73专项文档本分支未覆盖。main保护值c4ba267babda5744ff4ad04df517579e78252291；PR53 753da71a37aaec902f6be052638222c1f1bafc08，PR54 19931dd2021b00c791f2cc92adefd9f197b7c54b未改。完成独立交付后停止开发，等待审核及人工验收。
