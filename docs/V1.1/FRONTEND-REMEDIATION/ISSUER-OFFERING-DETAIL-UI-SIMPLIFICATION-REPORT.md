# Issuer 发行详情精简修复记录

> 2026-12-14 更新：本记录的精简及字体布局补修已由产品负责人人工验收全部通过，纳入[第一轮阶段收口保护基线](ISSUER-ROUND1-STAGE-CLOSURE-20261214.md)。下文保留各次实施及待复测的原始记录。

## 2026-12-13 字体与布局一致性补修

用户确认字段和交互无误后，授权仅统一视觉。沿用原页字体栈；摘要及抽屉字段标签10px、数值12px，与原详情字段实测一致，摘要标题12px/600、辅助说明10～11px。采用页面既有颜色变量、16px间距和标准secondary按钮。封面为104×76缩略图，两卡标题与字段对齐、字段两列、操作按钮底部对齐；钱包及公开预览同步视觉，不改变字段、快照、权限或门禁。

源码提交f39a8bef96199dfbb46db2d4c295296d6e542242，修改OfferingReviewSummary.tsx、index.css及verify-offering-review-ui.mjs。独立浏览器5项通过，新增实测字体族/字号与原页标签、数值及按钮相同的断言，并核对按钮基线、缩略图尺寸及1280/1440无横溢；两种宽度截图已实际查看。TypeScript、Build、diff check通过；保留原大chunk提示。无新增业务逻辑，不为纯视觉改动新增业务单测。此前11项回归为上一轮结果，本轮业务行为由上述5项定向浏览器复验，最终全量以PR最新CI为准。

用户现有Sandbox未访问或重置。保持已修复、待产品负责人复测，PR55 Draft/Open/Unmerged。[本次文本证据与截图摘要](ISSUER-OFFERING-DETAIL-TYPOGRAPHY-EVIDENCE.json)；最终HEAD及CI在PR描述与交付回复，本机版本记录为apps/issuer/.candidate-cache/offering-typography-final-version.json。

以下保留此前精简实施记录。

2026-12-13；基线742e333513ee10c62dfd70a92228716d542ea58f，沿用[Draft PR55](https://github.com/mirrorshang/rwa-saas-platform/pull/55)。用户已确认“关键发行摘要＋同页按需查完整资料＋明确阻断提示”的方案，本次替代上一轮默认铺开03/04及重复检查清单的呈现方式。

## 实际变更

- 01/02保留本期价格、份数、目标、最低认购、窗口、回报和风险等关键条款。
- 03改资产/权益摘要：房产只展示一张封面及图片数量，分类关键字段、本期对应法律权益、每Token映射、期限、分配/偿还安排及企业钱包直接可见。
- “查看本期引用的资产资料/权益条款”打开当前页抽屉；Draft拟引用版本、Confirmed/Published固定快照规则不改。关闭保留原页面、焦点及复核位置，支持Esc和键盘焦点约束。
- 04保留一个“查看投资者公开资料”入口，按需查看公开资产、图片、权益、发行及回报条款；内部文件不进入公开预览。文件记录紧凑展示版本/核验/权限，原件未接入说明仅显示一次。
- 05只显示一份检查结果：未通过项展开、重复原因去重、通过项及依据时间折叠。股本版本问题进入对应资产核对；活动发行问题进入按本权益筛选的发行列表；回报问题才进入回报测算字段。
- 最终操作区为06，仅提示未满足数量并定位05，不重复复制原因。草稿不再占用一整块平台服务状态；有任务时原执行、查询和生命周期能力保留。
- 新字段使用独立标签/数值布局、清晰字号及间距，修复文字粘连；全部样式限定在本页组件，无全局UI重构。完整资料中重复的映射/比例及公开SPV文件也作同源去重。
- 不改状态机、容量、声明指纹、最终确认、历史快照、文件公开权限或其他模块；用户现有Sandbox未读取或重置。

## 实际验证

| 检查 | 结果 |
|---|---|
| 相关自动化 | 11/11 PASS：Offering复核、条件四态、唯一确认、页面完整创建及生命周期保护 |
| TypeScript / Build | PASS；原大chunk提示保留 |
| diff check | PASS |
| 独立浏览器 | 5个case PASS：摘要及1280/1440、固定版本抽屉与公开权限、股本阻断具体入口、补正重算/声明失效、Console |
| 实际视觉 | 1280摘要、1440资产抽屉、1280最终操作、1440股本阻断截图均已查看；无根页面横溢，标签与数值分行 |
| CI / 最终HEAD | 推送后核对PR55最新提交的Issuer检查；结果及最终运行SHA归档本机offering-ui-final-version.json |

浏览器用全新独立headless配置和标准受控夹具，不占用日常Chrome、鼠标或键盘。实际查到股票草稿两个阻断原因各出现一次，对应“核对股本及引用版本”“查看关联发行”；不再误用回报按钮。资产/权益/公开抽屉与大图实际打开、关闭，公开预览未出现内部权属文件，历史发布抽屉标明已发布固定快照。缺回报测算的5/6场景仍不能发起，选择未提供并保存后6/6、声明清空，业务门禁保留。

首次相关回归只有旧标题文字断言不匹配（预期旧03/04名称），同步至本次批准的新标题后11/11通过，未删业务断言。未重复运行无变化的本地全量；最新HEAD由CI执行全量检查。

## 文件与复测

代码提交508990ed6ab9f77efdc69327b59fbe1dfc8787e2（原29f32ece8e1b1790922ed245fdc22ed24c18b14c，保留远端至a7d6eaf3的产品设计文档后rebase；apps/issuer源码完全相同，差异核对为空）。源码/测试8个文件：apps/issuer/src下App.tsx、OfferingReviewDetails.tsx、OfferingReviewSummary.tsx、index.css、offeringReview.ts、offeringReview.test.mjs、issuerPage.test.mjs，以及scripts/verify-offering-review-ui.mjs。

同步文档：PRD Delta、永久台账、Issuer使用手册及本记录；无新业务字段或状态，所以不改字段字典/状态机。前序历史记录保留。

复测：[5195 Issuer](http://127.0.0.1:5195/issuer)→发行管理→原Offering详情。核对主页面摘要、房产封面、完整资料抽屉、公开预览、具体缺项及补正按钮。无需重置场景。

原始浏览器结果与PNG在apps/issuer/.candidate-cache/offering-review-ui*；测试/构建日志为offering-review-ui-tests.log、offering-review-ui-build.log，未上传用户截图。已查看截图的SHA256和最新浏览器结果归档[文本证据](ISSUER-OFFERING-DETAIL-UI-EVIDENCE.json)。本记录自身最终文档SHA以PR实际HEAD及交付回复为准。

范围限制：没有穷举全部角色、全部历史SPV组合及所有发行状态/弹窗；后续第四/第五组订单、持有人建议未实施。保持“已修复，待产品负责人复测”，PR55 Draft/Open/Unmerged，不关闭台账、不合并main；保留main、PR53、PR54分支。
