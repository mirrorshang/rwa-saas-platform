# Issuer V1.1 Token 管理第二轮交付（V11-073 R2）

日期：2026-12-14。**第二轮整改完成，待产品负责人人工复测。** 不关闭V11-073，不代负责人通过；全局069～072、V11-047未验证项不关闭；V11-074～075保持已批准、待实施。

## 1. 依据、版本及范围

唯一页面依据：批准提交0a44dbf027da0af0fa4836bb806c010a3fc63a3a的[最终优化PRD §9](../../PRODUCT/V1.1-ISSUER-FINAL-OPTIMIZATION-PRD.md)，优先于旧§4～6及第一轮页面组织。后续负责人f37abf53f9817e1f4c1ae3eea934ab106541a92c全局术语台账已快进保留，仅登记，不追加实施。

第一轮源码ac4baa234eb7f50b30dde689a0e12f3c7d8adead及其248项结果保留为历史，**第一轮人工复测未通过**。本轮源码主提交fd9298e4，证据同Hash时间/区块补修后的最终源码 **0e3b54a1a20a3b2f1c0262fa43b0d67056d8c750**。文档提交与最终PR55 HEAD生成后登记于[PR55顶部](https://github.com/mirrorshang/rwa-saas-platform/pull/55)，不在提交内容中虚构其自身哈希；可用git log --all --format=%H --grep='docs(issuer): deliver V11-073 round two'查文档提交。最终CI同样在PR顶部回填。

原worktree及codex/v11-issuer-post-investment-remediation，沿用5195/5196、原启动脚本。PR55继续Draft/Open/Unmerged及原base；不新建分支或PR、不reset/force、不合并main，不改PR53/54。没有真实后端/数据库/RPC/Signer/部署/监听/支付接入，也未实施投后、工作台/报表或全局优化。

## 2. 第一轮反馈及本轮结果

| 第一轮未通过原因 | 本轮对应整改 |
|---|---|
| 右对齐外壳大标题、重复标题和返回/关闭；内容偏窄 | Token专属外壳隐藏旧重复头尾；一个左对齐标题/面包屑/返回入口，与标准列表一致的宽度上限；1920/1440/1280实看 |
| Token卡片与认购表格视觉权重不一 | 两个全宽、同级标题/背景/边框/间距的业务区；不强行等高。取消平台分配合约独立区，底层关系和交易保留 |
| 正常人工页面满屏缺源，完整夹具仅测试内可用 | 实际列表新窗口入口，独立正常演示及异常切换；正常六项权益、三类资产、同权益三轮完整关联，原用户数据不迁移 |
| 交易状态、字段及关联按钮像审计工具 | 八列查询，主要状态已确认/处理中/失败/待核实；真实异常短说明；详情突出资产结果和最相关入口，其余折叠 |
| 技术证据占主屏、所有数字同权重 | 大数字显示核心Token/USDT，Mint和实际Transfer两行独立；历史、区块、Log、意图及更多业务关联按需展开 |
| 原两个一致性关注只做静态提示 | 已实际红灯复现并修复，见§5；不是凭文案掩盖失败/Unknown或缺源 |

没有采用已否决的三类合约TAB。列表仍按稳定兼容权益身份组织，不凭名称强行合并；原历史无身份按原期次独立保留并具体提示地址尚未记录。

## 3. 当前页面结构与字段

| 页面 | 当前默认展示 | 折叠/保留 |
|---|---|---|
| 合约管理七列 | 资产/权益与Symbol、Token地址、累计发行、当前有效Token、轮次、部署状态、详情 | 去掉每行内部ID、长解释及重复关联交易按钮。关键词/权益类型/部署状态、更多轮次筛选及分页 |
| 权益详情·Token合约 | 名称、Symbol、状态、授权上限/累计有效发行/有效处置/当前量四指标、地址、网络、标准及部署时间；相关Token交易 | 容量/固定版本/原任务/同步默认折叠。Token交易包含Mint及存续变动，不漏原子交付 |
| 权益详情·认购合约 | 每轮独立地址、价格、实际已交付/计划、认购状态、部署状态、交易入口 | 单期“合约信息”展开网络/时间/来源/原任务及发行档案/项目运营。不新建冗余页面 |
| 平台分配合约 | 不设独立区/TAB/卡片/列表/详情 | 所有适用分配交易在“查看全部关联交易”，原批次及交易必要地址可查，企业/项目/批次隔离不变 |
| 交易八列 | 时间、项目/轮次、类型、Token、USDT、Hash、状态、详情；默认时间倒序 | 无Hash请求在“未取得链上记录”，不是企业待办；更多筛选含轮次/日期，条件/分页/滚动沿用兼容 |
| 交易详情三块 | 交易概况（大数字/时间/Hash/地址/状态）、实际资产结果、关联业务 | 认购付款仅订单；交付订单/收款；退款原付款退款详情；分配原批次；部署对应权益。更多关联、历史及技术默认折叠 |

Token/USDT分开计量。认购付款明确“认购合约托管”，不算企业收入；同Hash原子交付一行、Mint和真实USDT Transfer不同Log独立结果。FundsReleased不能替代实际转账。

本轮局部CSS、Token专用引用展示复用现有字体/按钮/颜色体系，长地址/Hash缩略、复制及完整值；未改共享PiRef或全局CSS。所有原有时间按UTC+8到原有秒，历史分钟/日期注明精度；仅新建演示事件明确赋予测试秒级时间，不补造原历史。

## 4. 人工可达演示与原数据保护

候选入口：**http://127.0.0.1:5195/issuer** → Token管理 → 合约管理/交易记录 → **体验完整演示**（新窗口）。

直接正常演示：[打开完整演示](http://127.0.0.1:5195/token?tab=合约管理&tokenDemo=normal)。顶部“查看异常案例 / 返回正常场景”切换；“退出演示”、右上“退出”及账号退出均返回原账户。关闭演示窗口也不会覆盖原账户。刷新仍保持当前独立会话；演示内容通过确定性源模型重新生成，不要求保存到原账户。

演示通过现有acceptanceSandbox及tokenManagementFixture的独立副本，调用原发行确认/发布、投资者KYC、下单、付款、配售、登记、交付、Claim/直接支付函数构建；原模块业务实现未改。新增tokenDemoData.ts不是账本，只是独立场景工厂，金额来自原模型及支付明细，链上测试引用归属原来源记录。测试地址及Hash为虚构，不提供生产链浏览器外链。

| 正常场景 | 可核对事实 |
|---|---|
| 六项权益 | 普通股、两项住宅收益参与权、三项债权；正常合约名称/Symbol/地址/OP网络/状态/部署时间完整 |
| 出租住宅同权益三轮 | SBO-RE-A/B/NEXT共用Token，三个独立认购地址；价格100/100/110 USDT；已交付50/20/20，计划300/200/100；合约累计90、当前90，授权1000 |
| 第三轮新增订单 | TOKEN-DEMO-ORDER，原模型20Token×110=2200USDT，付款托管、登记、Mint/Transfer及钱包到账来源一致 |
| 已清偿债权历史 | TOK-3009历史交付200Token/20000USDT；后续本金实际支付、清偿及Token处置保留，当前有效0不否定历史 |
| 退款及Token转让 | 原部分配售差额退款2000USDT及有历史登记依据的20Token转让可查 |
| 四类分配 | 租金、利息、股息、本金及原批次备付/支付/Claim。跨两期同Hash股息130USDT，三个Log100/20/10，选一期100、另一期30 |
| 独立异常场景 | 缺地址/部署失败、交易失败、Unknown、无Hash、历史缺源、Mint冲突及业务金额不一致可查询，不混入正常页面 |

正常演示三轮发行是明确新建测试事实，不修改旧用户历史。演示选择仅sessionStorage标记；加载时跳过原账户state读取，持久化effect、联合状态/网站同步、原账户助手均被本会话条件隔离。右上退出已专门保护，不调用原账户leaveDemoIssuer。实际浏览器以独立测试用户localStorage完整字节基线对比演示前、浏览、切换、顶部退出、横幅退出，不变；未打开或读取负责人现有浏览器profile/Sandbox。其他业务页面仅承接本会话相关对象，不将演示数据写入原账户。

## 5. 两项定向数据一致性核验

| 关注项 | 实际复现 | 修复及实测 |
|---|---|---|
| verified未约束成功Token | 历史来源无效的转让verified=false，仍汇总20Token；另有Mint缺身份/接收钱包/区块却沿用资金verified=true | 事件独立核验约束，未核验Token不计成功；Mint身份等必须完整，资金事件可单独确认20000USDT；列表状态待核实。合约累计Mint同样不借原付款或登记数量补造 |
| 跨期同Hash仍显示整笔 | 原跨期冻结股息明细模拟同Hash130，传入旧期筛选仍130而非100 | Token查询支持期次范围、按事件归属过滤再合计；旧期100、新期30，完整授权详情仍130及3Log；一Hash一行，不重复计全笔。无法按期归属的共同备付事件不显示本期成功金额，说明需查看整笔 |

两项均先红灯复现后最小修复，新增测试不是实现镜像。失败/Unknown、事件冲突不计成功，原请求金额按申请/待核实展示。实际事件时间与原业务请求/回执不同：同Hash演示三个支付Log统一链上区块330000及时间，原业务记录时间保留于来源；不能让同一Hash落在不同区块。原安全/幂等/历史规则及资金DEC保持。

## 6. 实际验证及限制

| 检查 | 结果 | 证据 |
|---|---|---|
| Issuer全量 | **252/252 PASS** | [测试日志](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/issuer-tests.log)，较第一轮新增4个行为场景 |
| Token投影定向 | **10/10 PASS** | 包含原6场景、未核验转让、跨期金额、正常演示、Mint独立核验 |
| TypeScript | PASS | [日志](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/issuer-typecheck.log)，无输出、退出0 |
| Build | PASS，原>500kB chunk提示保留 | [日志](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/issuer-build.log)，未做范围外拆包 |
| Token真实浏览器 | **15/15 PASS** | [结果](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/results.json)、[过程](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/issuer-browser.log) |
| 原发行必要保护 | **5 PASS** | [结果](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/offering-protection.json)：固定版/公开权限/补正/声明/1280及1440/Console |
| 原房产必要保护 | **2 PASS** | [结果](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/asset-protection.json)：参考期/图片及Console |
| 第二轮相关入口保护 | **5 PASS** | [结果](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/core-protection.json)：六导航、订单8列/名册7列CSV、资金双视图、0值及运营四标签、Console；未声称重跑全部R2审计 |
| 保护范围AST | PASS | App仅App/WorkspaceRouter/DrawerPanel/IssuerDemoApp变化；parseRoute/detailRoute及所有创建/门户/KYB/资金/运营/分配/钱包/股本函数原文一致；未修改其他模块业务文件 |
| 最终源码CI及文档HEAD CI | 源码两项SUCCESS，文档HEAD最终见PR55 | 源码：[Issuer SUCCESS](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49201034202)、[跨前端 SUCCESS](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49201034211)；未手动重复无变化全量 |

15浏览器场景：实际入口弹窗与原数据；三轮同权益及两区同权重；复制/单期信息；Token含Mint及全部分配交易；原子双结果/主要按钮；跨模块/返回筛选历史；跨期100/30/整笔130；日期状态关键词空态分页；旧链接/刷新/无效ID；正常异常切换；8页×3宽度截图；未核验浏览器展示；顶部退出保护；原数据完全一致和横幅退出；Console无错误。仅本机已安装Chrome/Playwright，未下载新工具。

初版测试的非法ID文案/基线时点/跨源iframe初始化断言已纠正；初版截图发现数字Hash挤占、表头拥挤、Symbol旧样式及窄容器已局部修复，再跑最终15项。不能以第一轮全PASS代替UI，实际截图复核见§7。

复现：apps/issuer运行node --test src/*.test.mjs；node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json；node node_modules/vite/bin/vite.js build；候选5195存在时node scripts/verify-token-management-round2-browser.mjs。浏览器脚本依赖本机已存在的绝对Chrome/Playwright路径，异机需替换路径，不代表异机浏览器已验。

## 7. 逐页实际截图与视觉复核

最终原始截图25张：8类页面×1920/1440/1280共24张，独立异常1张。另有8张三宽度对照图，顺序1920/1440/1280。已实际查看各页三宽度对照及重点原图，检查标题左对齐/唯一返回、两个合约同级、第一屏指标、数字/长Hash、表头、认购区域、分配/退款、低频展开及无整页溢出；这不代表负责人已通过人工验收。

| 页面 | 1920px | 1440px | 1280px | 三宽度对照 |
|---|---|---|---|---|
| contracts | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contracts-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contracts-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contracts-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-contracts.png) |
| contract-detail | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contract-detail-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contract-detail-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contract-detail-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-contract-detail.png) |
| subscription-expanded | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/subscription-expanded-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/subscription-expanded-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/subscription-expanded-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-subscription-expanded.png) |
| transactions | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/transactions-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/transactions-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/transactions-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-transactions.png) |
| delivery | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/delivery-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/delivery-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/delivery-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-delivery.png) |
| distribution | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/distribution-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/distribution-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/distribution-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-distribution.png) |
| refund | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/refund-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/refund-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/refund-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-refund.png) |
| more-expanded | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/more-expanded-1920.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/more-expanded-1440.png) | [原图](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/more-expanded-1280.png) | [对照](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/review-more-expanded.png) |

[独立异常：真实冲突默认可见](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/exception-1440.png)（该文件实际最后视口1280，沿用脚本命名；不冒充1440截图）。主要原图示例：

![权益合约详情](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/contract-detail-1440.png)

![认购交付与企业到账](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/delivery-1280.png)

![跨期股息支付](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/distribution-1440.png)

## 8. 未验证及工程交接

- **NOT VERIFIED**：真实合约部署、网络/可信地址、RPC/Signer、监听/最终性/回滚、真实支付、法定登记、共享资金隔离与偿付。测试身份/Hash/事件不能替代生产证据。
- **PARTIAL**：原用户历史缺源按原安全口径保留，可能显示地址尚未记录或待核实；本轮正常演示不能回填原历史。无独立证据的锁仓/解锁/授权余款退回等不造交易、不新增操作。
- **PARTIAL**：本轮未浏览器重演所有新本金批次完整支付、复杂股息、全部Claim/失败/Unknown边缘组合；原252全量安全检查和必要保护有效，不关闭原未验证项。
- 演示数据仅当前会话，刷新恢复确定性场景，非独立持久化租户/后端沙箱；不承诺跨设备保存。若生产接入须提供各事件完整身份、期次归属、单Hash多Log、区块/最终性、不可变历史及服务端租户授权。
- V11-074～075及V11-071-S1等其他全局任务未实施，原钱包人工验收结论及既有模块不改写。

## 9. 负责人复测

1. 当前候选进入Token列表，点“体验完整演示”；先在正常场景检查三类权益，出租住宅一行3轮/90Token及三个独立认购地址、100/100/110价格和50/20/20交付。两个合约区同级，无第三分配合约区或分类TAB。
2. 交易查询查看认购托管、交付200Token/20000USDT、退款2000、转让、租金/利息/股息/本金；股息筛旧期100/新期30，详情整笔130及三事件；不混算托管/企业收入。
3. 检查单一标题/返回、列表筛选分页滚动、刷新、旧链接、关联订单/收款/分配等导航，更多关联及技术折叠可达，复制完整地址/Hash。
4. 切到异常场景，核对缺地址、部署失败、失败/Unknown及Mint数量冲突显式显示，不计成功；再返回正常场景。顶部或横幅退出后原账户仍为原数据，不使用旧重置按钮。
5. 1920/1440/1280核对字体、表头/数字、地址、状态、留白和双区视觉权重。全部通过后由负责人反馈；本报告不代为验收或关闭。

## 10. 变更文件

源码/测试9项（fd9298e4主提交及0e3b54a1补修）：

- apps/issuer/scripts/verify-token-management-round2-browser.mjs
- apps/issuer/src/App.tsx
- apps/issuer/src/TokenEvidenceViews.tsx
- apps/issuer/src/TokenManagement.tsx
- apps/issuer/src/TokenReference.tsx
- apps/issuer/src/tokenDemoData.ts
- apps/issuer/src/tokenManagement.css
- apps/issuer/src/tokenManagementQuery.test.mjs
- apps/issuer/src/tokenManagementQuery.ts

现行文档7项：

- docs/PRODUCT/V1.1-ISSUER-FINAL-OPTIMIZATION-PRD.md
- docs/PRODUCT/V1.1-PRD-DELTA.md
- docs/PRODUCT/V1.1-ISSUER-POST-INVESTMENT-UI-READY-PRD.md
- docs/PRODUCT/V1.1-JOINT-BUSINESS-FLOW.md
- docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md
- docs/V1.1/S08/engineering/ENGINEERING-HANDOVER.md
- docs/BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md

另有本报告及证据目录docs/V1.1/FRONTEND-REMEDIATION/ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE，42项证据：25原图、8对照、5日志/结果、3保护JSON及1汇总（实际名称/哈希见[汇总](ISSUER-TOKEN-MANAGEMENT-ROUND2-EVIDENCE/verification-summary.json)）。本轮59个文件，9源码/测试+7现行文档+1报告+42证据。第一轮报告未改，保留其历史结论。

main c4ba267babda5744ff4ad04df517579e78252291，PR53 753da71a37aaec902f6be052638222c1f1bafc08，PR54 19931dd2021b00c791f2cc92adefd9f197b7c54b为保护值；最终核对分支/PR状态记录PR55顶部。交付后停止开发，等待人工复测，不继续后续专项、不合并main。
