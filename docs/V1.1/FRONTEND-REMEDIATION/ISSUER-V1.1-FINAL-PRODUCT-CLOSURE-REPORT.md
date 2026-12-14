> 2026-12-14正式收口补记：负责人现已对最终候选6d757044暂定人工验收通过，授权G01～G08发布。本文是前一轮实施/验证历史，旧“待最终验收/不合并”按当时任务保留；最新[正式PRD](../../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)、[台账](../../BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md)及[发布索引](../../ENGINEERING-HANDOVER/ISSUER-V1.1.0-RELEASE.md)为当前依据。

# Issuer V1.1 最终功能与产品体验收口报告

2026-12-14 · F01–F09 · V11-076 / 069 / 070 / 071 / 071-S1 / 072及两项资金一致性。
当前为前端及Mock产品原型交付，负责人最终人工验收尚未进行。最终源码及首轮文档已普通快进推送PR55，三条适用CI全部SUCCESS；本报告后续回执为仅文档提交，源码树保持一致。

## 1. 阶段与完成证据

| 阶段 | 实际工作 | 结果 |
| --- | --- | --- |
| F01 | 基线/脏工作树保护；钱包范围与多付款定向复现/修复 | PASS：资金7项回归及浏览器钱包实查 |
| F02 | 最终工作台/报表UI-Ready字段、公式、范围、图表、空态、导出规格 | PASS：[专项PRD](../../PRODUCT/V1.1-ISSUER-DASHBOARD-REPORTS-FINAL-PRD.md) |
| F03 | 工作台4指标、原待办、真实趋势、快捷入口、项目表、动态 | PASS：同源投影及三桌面尺寸 |
| F04 | 四区报表、筛选、漏斗、各Token表、收益分类及CSV | PASS：实际浏览器下载/编码/金额核验 |
| F05 | 按现行导航及表单/详情建立逐页字段审查 | PASS（本轮合理覆盖）：[清单](ISSUER-FINAL-PAGE-FIELD-REVIEW.md) |
| F06 | UI/导航/关联范围/返回刷新/表单路由 | PASS：实际点击与真实UI集成测试 |
| F07 | 状态分域中文、正式显示、UTC+8及原精度保留 | PASS：Issuer及必要适配；跨端未覆盖保留 |
| F08 | 完整正常/异常/空数据；实际浏览器与关键截图 | PASS：54组三尺寸基础巡查、最终受影响页再验及深层交互 |
| F09 | 288全量、58受影响VM、双端TS/Build、文档与原业务保护 | PASS：普通推送、三条CI及保护引用已核对 |

PASS指代理实际验证的前端范围；不等于负责人最终人工验收，不代表所有低频/历史/跨端组合或生产验证。

## 2. 实际基线及源码

- 累计基线：91ba8d9972f7baad1f8290882630e958831a7787；原集成业务源码a09572493b7d1bd63383e3eafff54bb649a3080c。
- 本轮实现提交：a05b00d870a76da2eabf8d417baaf811050b74e9。
- 最终源码提交：dc8173a46ae6f7bf9e7a6828a17ecf9fc47ccc89（包含报表列宽及配额兼容）。
- 独立工作树：C:/Users/82623/.codex/worktrees/v11-final-product-closure/rwa-saas-platform；开发分支codex/v11-final-product-closure，归入原PR55累计分支。
- 原D盘项目脏修改未覆盖；本轮源码改动文件及证据文件由[文件清单](ISSUER-FINAL-CLOSURE-EVIDENCE/changed-files.txt)与manifest列明。后续文档提交不改变apps源码树。

## 3. V11-076产品方案

工作台帮助管理员开展日常工作；报表支持查询分析。复用issuerAnalytics→reportProjection/fundsSummary/fulfillmentTasks/tokenContractInventory，CSV消费同一投影。未新增账本、履约状态机、BI菜单或业务支付流程。设计采用原橙色主要操作、浅灰底和白卡片，蓝色关联链接。

## 4. 工作台最终布局

首屏为发行及运营项目、累计募集实际到账、有效持有人、当前企业待办四卡。正常预置为19项目、299700USDT到账、33人、16项待办。待办最多六条，明确事项、原项目、合同日期、当前状态与下一步，准确回原项目履约TAB或Distribution ID。

后续为近期真实到账/支付趋势、六个快捷入口、重点发行表（已交付/计划Token、累计到账/目标、有效截止、原档案/运营入口）、业务提醒与原动态。无虚构增长率；已开放但未领取不计企业任务。未创建企业仍保留原入驻引导。

## 5. 报表统计、图表与导出

保留业务报表/操作记录两导航。报表四区：资产与发行、认购与资金、Token与持有人、投后履约与收益。资产类型→资产→期次联动；查询提交生效、导出当前有效范围，刷新保留。当前余额/持仓/未付/本金不假装历史余额。

图表含类别条形、实际资金柱图、同一订单队列漏斗及期次目标/到账表；Token逐项列示，不跨单位合计。收益租金/利息/股息分列，本金35000未偿/20000已偿独立；正常已确认收益1503.767123、实际已付1303.767123、当前未付200USDT。实际履约事项27，不含未来计划；企业操作完成9批不等于实际付完。

实际CSV含UTF-8 BOM、中文、当前范围、期间、截至时间、来源口径、同源图表/Token明细。全部范围到账299700、当前托管9000；PFA-MONTH筛选1资产2期到账27500、托管27500、当前0。公式注入在csvText对危险前缀加单引号，数字计算精度不改。导出须企业认证通过；邮箱/个人地址在操作日志脱敏，公开权限不放宽。空对象范围禁用导出；已知0与未知空值区别保留。

## 6. 两项资金核验、复现与修复

**固定收款钱包**：原列表过滤wallet但顶部fundsSummary未接收范围，造成列表与卡片不一致。现在共同以confirmationSnapshot.walletAddress约束，忽略大小写，不从当前默认钱包推断历史；期间发生额与当前余额独立。

浏览器222钱包仅两笔各11000，共22000到账/22000托管/0当前；111为277700到账/288700托管/9000当前。111开始日期2030-01-01使期间到账/托管0，当前仍9000。PAY-3035详情刷新保留对象，返回恢复222筛选。

**同订单多付款**：原订单首笔视图复用到其他付款、多个付款一概冲突、重复托管观察退款信息不参与比较。现在每行本payment证据，订单聚合有效原事件；同Hash不同Log保留；相同托管冲突不取首条；退款绑定原payment；两个独立全额释放不可超过固定配售。额外定向复现同Hash大小写变体使订单双记到账，比较统一大小写后均隔离而非计两次。

七项必要回归均PASS，含真实红测后修复。保留固定钱包、登记资格、同交易Mint/USDT Transfer、平台退款授权、最终性、配售金额等原门禁。没有新增分次交付业务、资金账或生产支付。

## 7. 全局逐页UI与字段

18核心正式页面各1280/1440/1920实际打开并截图，另覆盖登录、新企业五步KYB、资产/权益新版本、发行表单刷新、固定档案、订单/付款/持有人、钱包绑定/详情、Token合约/交易、项目四TAB/上报弹窗、分配结果、日志详情、门户实际V端及空异常场景。

字段保留业务名称、状态、必要金额/单位/日期和下一步；重复标题/关闭/期次说明、重复卡片和无意义空原因清理；内部请求/版本/Hash/Log/名册原文下沉，历史证据不删。钱包交易按实际时间排序且完整来源按需展开。报表并排金额列曾被遮挡，已调整并在1280/1440实查。完整决策与实际范围见[逐页审查](ISSUER-FINAL-PAGE-FIELD-REVIEW.md)。

## 8. 导航及关联跳转

详情按业务对象归属点亮左侧导航，顶部定位模块/子页/对象。资产→准确权益详情→该权益发行范围，可清除范围；原订单/付款/登记/Token/分配双向追溯。表单URL包含record/id、新版本意图和returnOffering，刷新不落到其他默认对象。返回沿原来源，不额外close与go竞争。直接未知对象显示无法加载，不打开首条。

实际PFO-MONTH四TAB、原固定发行档案、DST-1011部分领取、Token100/11000→ORD-3025→HOL-3014均查验；表单住宅/债权创建确认仍由真实React UI集成测试保护。

## 9. 文案与状态映射

[完整按域映射](../../PRODUCT/V1.1-ISSUER-FINAL-DISPLAY-SPEC.md)。资产Ready=资料就绪、权益Ready=可用于发行、发行Ready=待确认；发行Active=认购中，权益Active=使用中，Claim Active=领取已开放。Draft/Published/Unknown统一草稿/已发布/待核实。原批次企业完成、实际支付、本金清偿不混用。

列表、详情、标签、筛选、工作台、报表及用户可见导出复用显示函数；内部枚举/持久化/状态机未全局替换。统一测试环境和真实服务边界保留。原文件名、可编辑历史事实及技术证据原文可仍带历史测试字样，用于追溯，不冒充正式生产资料。未重设计V/M全平台文案。

## 10. 实际事件时间

issuerPresentation/Token事件复用UTC+8 YYYY-MM-DD HH:mm:ss；保留原字符串和更高精度。原日期/分钟分别标仅日期/仅分钟，缺失/无效不造秒。纯合同起止、收益期间、到期和登记日仍用日期。创建、付款、托管、登记、交付、到账、退款、部署、实付及Claim分别用原对应时间。排序按实际epoch，去重仍按身份而非显示时间。

覆盖跨午夜、offset转换、毫秒顺序、历史精度、无效日期和导航归属等公共回归；确认时间遗漏已从原ISO改为一致显示。资金记录更新时间在列表/详情同源，不冒充退款实付时间。未覆盖V/M全平台时间继续开放。

## 11. 完整演示进入与隔离

统一候选http://127.0.0.1:5195/issuer；正常/异常/空数据为/issuer?closureDemo=normal|exception|empty。顶部明确测试环境、切换和退出。复用原业务模型，含三类资产、多轮、原钱包、不同认购阶段、退款异常、多期收益、部分领取/全付、零额、企业待办、合法本金和操作历史。

私有状态sessionStorage，前缀rwa-closure-final-v6:<mode>:；仅原issuer-sites公开投影在同前缀localStorage供V预览。显式V入口仅读对应前缀，首页/项目/企业及返回保留场景，不回退原注册表。正常各期认购合约按期统一且各轮独立，原合约冲突查询门禁不弱化。异常与正常分开，当前场景刷新保留，切换恢复对应预置。

原Token和piScenario入口均在最终5195复验。测试中实际触发过存储配额保护，截图保留；只释放本任务可重建closure缓存，原账号及pi持久化原文保留。原pi写入空间不足时当前修改会话降级，刷新可读；关闭会话后回原持久化，若会话也不足仍保护。不得视为长期生产存储。

## 12. 实际测试结果

| 检查 | 实际结果 |
| --- | --- |
| Issuer全量node --test src/*.test.mjs | 288/288 PASS，0skip |
| 受影响VM（postInvestment/postInvestmentSafety/publishedDisclosure/issuerSites/issuerPublicScope） | 58/58 PASS，0skip |
| Issuer TypeScript / Build | PASS |
| V/M TypeScript / Build | PASS |
| 资金定向 | 7/7 PASS |
| 场景与隔离/配额 | 9/9 PASS（6场景+3存储，已含全量） |
| 浏览器/视觉 | 54基础尺寸组+最终受影响页多尺寸复验+逐页代表流程；未将DOM存在等同人工验收 |
| 适用GitHub CI | 最终源码及文档HEAD 2e7ee786三条SUCCESS；后续仅文档回执沿用相同apps树 |

日志位于证据目录issuer-tests/vm-tests、issuer-typecheck/build、vm-typecheck/build。Issuer原大chunk提示保留；曾出现插件耗时提示，无构建失败。没有机械重跑073/074/075全部历史浏览器脚本。

## 13. 截图与证据

[全部证据目录](ISSUER-FINAL-CLOSURE-EVIDENCE/)；JSON记录实际URL/观察/尺寸。早期attempt与配额失败证据保留，最终结论引用recheck/release。

- [最终工作台1280](ISSUER-FINAL-CLOSURE-EVIDENCE/dashboard-release-1280.jpg)、[项目表1280](ISSUER-FINAL-CLOSURE-EVIDENCE/dashboard-projects-release-1280.jpg)。
- [报表对比1440](ISSUER-FINAL-CLOSURE-EVIDENCE/reports-comparison-release-1440.jpg)、[本金收益1440](ISSUER-FINAL-CLOSURE-EVIDENCE/reports-income-release-1440.jpg)、[趋势漏斗](ISSUER-FINAL-CLOSURE-EVIDENCE/reports-trend-funnel-release-1440.jpg)。
- [合约详情](ISSUER-FINAL-CLOSURE-EVIDENCE/token-contract-detail-final.jpg)、[交易详情](ISSUER-FINAL-CLOSURE-EVIDENCE/token-transaction-detail-final.jpg)、[固定档案](ISSUER-FINAL-CLOSURE-EVIDENCE/offering-archive-final.jpg)。
- [部分领取结果](ISSUER-FINAL-CLOSURE-EVIDENCE/open-partially-paid-detail-final.jpg)、[新企业KYB](ISSUER-FINAL-CLOSURE-EVIDENCE/kyb-preview-validation-final.jpg)、[登录](ISSUER-FINAL-CLOSURE-EVIDENCE/login-final.jpg)。
- [最终实际CSV](ISSUER-FINAL-CLOSURE-EVIDENCE/report-browser-release-all.csv)、[筛选CSV](ISSUER-FINAL-CLOSURE-EVIDENCE/report-browser-filtered.csv)。

CSV经用户同意归档本工作树；浏览器沿用了原D:/google下载，已移动本轮文件并核对一致，没有更改用户下载设置。所有图片为实际本机页面，非设计稿。

## 14. 文档同步与变更文件

已更新专项PRD、最终统一优化PRD、V1.1增量PRD、投后/项目中心化/项目运营现行补充、联合流程、公开字段映射、状态时间规范、Issuer手册、工程交接、永久台账、逐页清单及本报告；历史版本和原验收记录保留。全清单见changed-files.txt。

源码主要为App/IssuerDashboard/IssuerReports/issuerAnalytics、fundsSummary/fundsView/projectCentered、issuerPresentation/issuerStatus/issuerNavigation/useRouteFilter、隔离演示/原专项存储、必要V门户作用域及CI。没有数据库、生产合约、后端支付、通知或审批服务新增。

## 15. 历史功能、权限及数据保护

原资产/权益/固定快照、多轮共享Token、认购/登记/配售/Mint/释放、退款、股东名册、钱包、履约/唯一批次、Claim、本金实际支付/名册清偿/Token处置门禁由原全量及受影响VM回归保护。未以UI精简删除原证据，不补造缺源旧合同，不合并企业操作与实际支付。

独立工作树开发，原负责人D盘脏修改未触碰；完整演示不读原账号，不执行原账号重置。原投后既存持久化原文即便配额失败也保留。测试保留原KYC/套餐/租户权限检查，不提交密钥，凭据只用于现有Git内存认证。

## 16. 剩余与NOT VERIFIED

**待负责人最终人工验收**，不能自行写整个平台人工验收通过。未覆盖的V/M全平台文案/状态/时间及低频历史组合仍开放；原文件名/编辑历史事实保留原文。演示切换为预置恢复、原pi配额会话降级等已在手册说明。构建体积提示仍在，不扩大性能重构。

**NOT VERIFIED**：真实KYC/KYB、法定权益登记、生产合约部署、RPC及Signer、真实链上监听、生产USDT支付、生产Claim、实际共享合约资金隔离、后台调度、真实通知、尚未建设的下架审批闭环。前端Mock通过不能代替生产验证。

## 17. 最终GitHub与运行回执

PR55：https://github.com/mirrorshang/rwa-saas-platform/pull/55，保持Draft/Open/Unmerged，base沿原PR54分支，不改main。
保护基线main c4ba267babda5744ff4ad04df517579e78252291、PR53 753da71a37aaec902f6be052638222c1f1bafc08、PR54 19931dd2021b00c791f2cc92adefd9f197b7c54b；原状态见github-baseline.json。

本地最终5195/5196进程17344，启动根为本轮独立工作树；HTTP200与V代理marker已实际核对，页面issuer-candidate-sha来自当前HEAD。最终源码dc8173a4包含在已正常推送HEAD 2e7ee78634c85eb8c286a727f44fd9db731a3098，apps树一致。实际核对main、PR53/54 SHA及Draft/Open/Unmerged均与初始基线相同；PR55保持原base、Draft/Open/Unmerged。后续仅文档回执提交的最新HEAD以PR55当前HEAD及最终聊天交付摘要为准，避免在自身文件内制造自引用SHA。

已验证三条CI：[Issuer](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49232729666)、[跨前端](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49232729686)、[专项集成](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49232720763)，均SUCCESS。Git直连曾失败，沿用系统已启用代理后普通推送成功，未关闭TLS校验、强推或更改全局配置。

临时5200/5201及截图5202在最终清理回执中确认停止，保留最终5195/5196；本地累计分支工作树亦已仅快进对齐，不直接开发main。

## 18. 产品负责人最终人工验收清单

1. 打开最终统一正常场景，检查首屏四指标、待办优先级及项目Token/到账进度。
2. 点“补足备付”进入原DST-1009，不生成新批次。
3. 收款选222钱包核对22000/22000/0、两笔11000；选111空期间核对当前9000仍在。
4. 订单多付款、重复/冲突、原退款关联与原七步进度。
5. 报表资产PFA-MONTH两期27500、各Token独立、CSV同范围；本金收益和期间/当前独立。
6. PFO-OPEN/DST-1011企业完成但40未付仍在；不出现企业待办。
7. 资产→权益→发行范围；详情返回/刷新及新版本表单不换对象。
8. 检查中文状态、UTC+8、历史原精度、技术证据折叠、三桌面宽度及主次按钮。
9. 门户预览同企业/场景，正常、异常、空态与退出；原Token和投后入口继续可用。
10. 审阅生产NOT VERIFIED及原台账，确认最终候选后再另行决定生产接入；本次禁止合并main。

候选状态：**Issuer V1.1最终产品优化完成，待产品负责人最终人工验收。** 本轮结束后停止开发，不扩展业务，不合并main，不声明生产上线。
