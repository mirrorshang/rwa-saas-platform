# Issuer V1.1 最终定向收口报告

> **最新浏览器补验结果（2026-12-12）：**用户后续明确授权Chrome通道，本轮已完成可执行定向补验并修复实际复现问题。D节18行最新为6 PASS / 12 PARTIAL，不能整体判PASS；逐项事实、未验证分支、实际CSV/截图和数据变动见[本轮补验记录](ISSUER-FINAL-BROWSER-RETEST-20261212.md)。下列A～E保留上阶段原文，尤其原浏览器BLOCKED属于历史事实，不代表本轮仍无法操作Chrome。最新测试及交付见F节。

日期：2026-12-12（UTC+8）。范围：PR #52 后的 Issuer 定向前端候选，不重新全范围审计。

**结论：目前不能判定当前 Issuer 全部已批准产品方案已经完整落实并可恢复最终人工验收。** 本轮补齐主要代码、Mock 数据和自动门禁，但要求的浏览器专项、原 PARTIAL 补测、真实 CSV 下载、1280/1440 UI 与 Console 均被当前会话内置浏览器不可用阻断；日期和检查文案已补齐，页面易读性仍待定向核对。正式产品/手册文档回填最初被自动审批阻断，经用户明确批准按候选附录更新后已完成同步，保留冻结版本及历史原文。不能以自动化通过替代浏览器结果，也不将生产服务或暂缓模块混入当前前端缺口。

## A. 基线、修改及结果

- 正式 main 经 GitHub REST 核实：`c4ba267babda5744ff4ad04df517579e78252291`，未修改。
- PR #52 经核实 Draft/Open/未合并，HEAD `6c618de0271f83df9d7c51a10efb6aae95fba24e`；新分支从该提交建立，不修改其历史分支。
- 当前代码提交：`65f771f71888afbc86fc9be6607fe8cce3c04295`。
- 新分支：`codex/v11-issuer-final-closure`；[Draft PR #53](https://github.com/mirrorshang/rwa-saas-platform/pull/53)，base 为 `codex/v11-issuer-browser-acceptance`。不合并、不转 Ready。
- 原工作区和其他账户数据保留；历史 PR52 报告未改，累计结果仍引用[原全范围报告](ISSUER-FULL-BROWSER-ACCEPTANCE-REPORT.md)。

| 编号 | 原问题 / 最新依据 | 本轮实际修改及文件（apps/issuer/src） | 自动验证 / 浏览器及遗留 |
|---|---|---|---|
| 008/048最小项 | 工作台 U 和把付款匹配称到账；资金DEC | App.tsx 使用原资金摘要，改最终托管匹配金额、USDT；图表去重；不开发完整报表 | 资金基准测试PASS；浏览器BLOCKED；048完整专项DEFERRED |
| 033 | 固定方案和股权字段不全；当前股权PRD | App.tsx 从 offeringTerms/资产/权益/项目固定快照回显；新股/老股、授权、出售方来源、持股、网络、地址、类型、版本、确认时间及文件；data.ts/issuerModule01.ts 新快照固定walletStatus | 类型/构建PASS；浏览器BLOCKED；历史缺值明确未记录，不覆盖旧快照 |
| 034 | ISO及工程词；用户化表达/UTC+8 | issuerPresentation.ts统一时间；本轮订单、资金、持有人历史及Record Date固定时间接入；生命周期中文状态与说明 | 日期边界测试PASS；浏览器BLOCKED；检查区工程词已转换中文业务表达，完整易读性尚待浏览器核对 |
| 038 | 原bool检查和不完整状态；永久台账七状态/四态 | issuerOfferingLaunch.ts四态；offeringLifecycle.ts统一状态/暂停/截止/结束/结算/完成/安全撤回；OfferingLifecycleActions.tsx操作确认与留痕；issuerModule02.ts原任务重试/查询及发布前复核；issuerModule03.ts拒绝暂停/已结束新增订单 | 正反例与幂等、容量、快照、原任务测试PASS；13项浏览器专项均BLOCKED，不标完成验收 |
| 039 | 异常授权无独立事实；仅Sandbox钱包范围 | sandboxWallet.ts原授权请求，失败不扣、Unknown不计成功并阻断新转出；SandboxWalletTransfer.tsx三种模拟响应和原请求查询 | 异常授权测试PASS；绑定/解绑/默认钱包及UI异常补测BLOCKED；真实签名NOT VERIFIED |
| 041 | 异常订单笼统待付款；既有手册批准已完成订单导出 | fundsSummary.ts订单付款失败/Unknown/金额异常标签；App.tsx列表/筛选/详情独立阶段、差额及金额；按当前筛选导出已完成且有到账证据订单，不含个人资料 | 类型/原资金测试PASS；真实CSV下载与完整筛选组合BLOCKED |
| 042 | 无导出、锁仓/来源/历史关联不足 | holderExport.ts接UI已筛选持有人；单位分开；App.tsx来源/前后权益/UTC+8历史、Record Date关联、Token锁仓来源及法律限制缺源说明；不反推法律权益 | 筛选子集、三类单位及不含个人字段测试PASS；实际下载/异常矩阵BLOCKED |
| 044 | 重复事件、日期/统计口径 | fundsSummary.ts同事件去重，冲突不计、UTC+8各事件时间；App.tsx六类金额分开，当前托管明确快照，外部转入独立；同步、原订单/交易字段沿用 | 原基准、重复观察和跨日测试PASS；全部同步/失败/Unknown界面补测BLOCKED |
| 054 | 老股旧经济归属及代收guard；已批准资金DEC | directEquity.ts/App.tsx删除当前输入及强制校验；v11PublishedDisclosure.ts公开收款投影统一企业；保留历史字段和快照、持股/授权/重复来源/股本guard | 17项股权相关定向PASS；不再等待产品决策；浏览器BLOCKED，待最终人工验收 |
| 055 | 详情占位alert；QA-RULE-001/现有公开披露规则 | IssuerPortalDetail.tsx及App.tsx传Offering编号，取本企业发布快照/授权公开文件，图片/企业/权益条款/风险/返回；只读，不改V/M | 类型/构建PASS；实际点击、图片加载及返回BLOCKED，不能据静态代码判PASS |

新界面增加布局、长文本折行和图片网格样式，但1280/1440像素视觉未实测。普通股来源、证明及单一出售方信息仅在Issuer授权内部详情回显；公开详情不输出内部股东名册或出售方身份依据。

## B. 原15项 PARTIAL 分类矩阵

“浏览器BLOCKED”表示本轮没有新浏览器证据；不抹去PR52已通过子项，也不将这些项目整体升级PASS。

| 原编号 | Issuer本轮结果 | 剩余性质 |
|---|---|---|
| 008 | 工作台遗漏已修改，金额测试PASS | 本轮页面复验BLOCKED；跨端DEFERRED |
| 016 | 保留既有SPV实现，未重开发 | 两种选项/条件字段/材料/不适用的浏览器补测BLOCKED |
| 018 | 保留PR52 Issuer多图PASS，无相关回改 | 仅V/M跨端DEFERRED |
| 019 | 保留已有状态/版本/引用/删除函数与测试 | Restricted/Archived、删除允许/禁止及取消分支浏览器补测BLOCKED |
| 020 | 保留已有权益生命周期/容量/历史实现与测试 | Suspended/Terminating/Terminated及操作权限浏览器补测BLOCKED |
| 033 | 固定股权/钱包回显已修改 | 浏览器补测BLOCKED；历史缺源按未记录显示 |
| 034 | 日期和相关说明已修改 | 检查区工程词及日期已修改；页面核对BLOCKED |
| 036 | 原草稿删除确认及函数保护保留 | 确认/取消/下游引用真实点击补测BLOCKED |
| 038 | 核心函数、界面及增量场景已实施，自动正反例PASS | 完整13项浏览器专项BLOCKED，不能宣称闭环验收 |
| 039 | Sandbox余额/二维码原PASS保留；新增异常授权自动PASS | 绑定/解绑/默认/异常界面BLOCKED；真实服务独立NOT VERIFIED |
| 041 | 订单阶段/异常/有依据的导出已修改 | 下载、详情/筛选组合浏览器BLOCKED；生产来源NOT VERIFIED |
| 042 | 当前筛选导出、权益历史/来源/锁仓/快照已接入 | 实际导出文件、缺源与限制完整矩阵BLOCKED；法定登记服务NOT VERIFIED |
| 043 | PR52独立Issuer移除旧结算入口PASS保留 | 仅Website DEFERRED |
| 044 | 事件去重、发生日期、统计已修改并自动PASS | 同步异常和原交易UI组合补测BLOCKED；生产监听NOT VERIFIED |
| 052 | 保留USDT-only新建实现及原股息测试 | 新建股息批次无FX入口的真实浏览器操作BLOCKED；不启动收益完整专项 |

另外，套餐订阅、KYB模拟文件上传、退款资格组合均未做本轮真实浏览器补测，列为BLOCKED。Token/收益分配/报表完整专项仍DEFERRED；V/M、Website排除；真实API/数据库/合约/签名/链上/登记/支付/退款服务NOT VERIFIED，与上述前端结果独立。

## C. 增量数据及一致性

`appendFinalClosureScenarios`由演示助手“添加最终收口场景”显式触发，只适用于有原标准来源的账户；缺源报错，不重建或覆盖。已有标记时返回原状态，重复执行不重复添加。自动检查原账户所有旧Offering和订单保持不变。

新增一个虚构住宅资产FCA-RE、一个1000 Token授权权益FCI-RE及对应项目；每期20 Token、100 USDT/Token、唯一期次：

| 场景 | 事实产生路径 |
|---|---|
| FCO-CONFIRMED | 真实调用前端确认/预留/提交原任务，未发布 |
| FCO-PUBLISHED | 核验发布，2027-01-01才开放窗口 |
| FCO-ACTIVE | 核验发布，当前业务日窗口已开放 |
| FCO-PAUSED | Active后调用暂停函数，保留容量及主状态 |
| FCO-ENDED | Active后受控结束，无新认购 |
| FCO-SETTLING | 新投资者/KYC/10Token订单/1000USDT最终托管；结束后进入结算，未交付不能完成 |
| FCO-COMPLETED | 20Token订单、2000USDT托管、配售、登记、同交易Mint/Transfer和钱包流水；结束/结算后按事实完成 |
| FCO-FAILED / TASK-UNKNOWN | 原发行任务返回失败或Unknown，不创建发布快照 |
| FCO-PENDING / BLOCKED / UNKNOWN | 分别缺披露、无效价格、独立钱包服务Unknown；从对象事实计算检查结果，不能手工设PASS |

新对象合计：12期Offering、1资产、1权益、1项目、1待核实钱包、2投资者、2订单、2付款、1配售、1持有人、1Mint事件、1企业到账流水、1托管余额行；保留原标准数据与助手。

| 统计 | PR52原标准 | 追加后 | 变化依据 |
|---|---:|---:|---|
| 最终托管匹配 | 106,000 | 109,000 USDT | 新增1000在途+2000已交付托管 |
| 企业实际到账 | 91,000 | 93,000 USDT | 新增同交易最终Mint/Transfer 2000 |
| 最终退款 | 2,000 | 2,000 USDT | 新场景无退款差额 |
| 当前待处理托管 | 13,000 | 14,000 USDT | 新增在途1000的明确快照行 |
| 实际配售金额 | 95,000 | 97,000 USDT | 新增20Token按固定价格配售2000 |
| 外部转入 | 17,000 | 17,000 USDT | 与认购无关，不变化 |
| 钱包总余额 | 108,000 | 110,000 USDT | 新增2000企业到账，无新增外部转入 |

一致性自动验证：validateIssuerState无错误；序列化再加载成功且所有已定义Offering业务值保留；旧记录不改、幂等追加；金额使用原事实计算，未硬编码页面统计。Completed不等于资产或收益义务清偿。

## D. 最终人工验收清单（全部仍需执行）

| 导航/入口 | 操作与预期 | 编号 |
|---|---|---|
| 登录/左下角演示助手 | 进入标准账户，添加最终收口场景，再次添加不重复；原标准记录仍存在 | 038/053 |
| 企业资料与KYB/套餐订阅 | 新测试账户模拟材料上传，核对缺项/提交/补件；套餐有效/过期门禁及历史 | 既有PARTIAL子项 |
| 企业/钱包管理 | 绑定/解绑/默认钱包正反例；授权失败无扣款；Unknown保留原请求、查询不重复转出 | 039 |
| 工作台 | 托管匹配标记USDT；与资金页109000一致，不能称企业到账 | 008/048最小项 |
| 资产管理 | 已引用删除禁用；未引用删除确认/取消；版本保留；Restricted/Archived操作矩阵 | 019 |
| 权益结构 | SPV不涉及/已有的条件字段及三类材料；不适用股权；容量、历史和各生命周期权限 | 016/020 |
| 发行管理/草稿详情 | 固定/未固定字段、编辑/保存、删除确认/取消/引用阻断；四态事实、时间、来源及返回 | 033/034/036/038 |
| 新股/老股创建及详情 | 无经济归属/代收必填；企业固定钱包；超持股/授权/重复来源阻断；内部来源不公开 | 054/033 |
| 发行详情/一次确认 | 默认声明未勾；满足条件后一次确认，双击仅1任务和1次容量预留；变更资料使结果失效 | 038 |
| 发行详情/生命周期 | 区分已确认/已发布/认购中；截止原因留痕不改原快照；暂停/恢复/系统暂停限制；结束后无新认购或改窗口 | 038 |
| 发行详情/结算 | 在途1000场景完成不可用；完整2000交付场景只读Completed；安全撤回无下游才能执行；失败重试/Unknown查询原任务 | 038 |
| 投资者门户/完整预览 | 点击指定Offering详情，核对编号、图片、企业、固定条款/风险/文件；返回门户/后台，无真实认购 | 055 |
| 认购订单 | 失败/Unknown/金额异常可区分；40申请20配售、4000托管/2000到账/2000退款分开；筛选后实际下载已完成订单CSV | 041 |
| 持有人管理 | 五维筛选后下载CSV，对照行数/ID/单位/脱敏；缺源提示；Token锁仓与法律限制分开；历史Record Date不变 | 042 |
| 资金/收款与对账 | 六类金额、重复事件、UTC+8跨日、发生时间与同步时间区别；Offering/日期/状态组合与原交易/订单入口 | 044 |
| 资金/退款与异常 | 资格及授权组合、失败原因、处理中/Unknown/最终退款；无企业执行入口 | 045关联 |
| 收益与分配/新建股息 | 新批次只见USDT，无外币/汇率；不扩大完整收益专项 | 052 |
| 所有本轮页面 | 1280及1440宽度检查对齐、长地址、表格、表单、按钮和确认区；Console无新错误 | UI |

本轮没有把未执行操作标PASS；截图和CSV不能仅以按钮存在认定通过。历史累计清单仍见PR52报告。

## E. 测试及交付状态

| 检查 | 实际结果 |
|---|---|
| 本地全量一次有效执行 | 206项：205PASS/1FAIL；失败为原任务测试使用残缺快照，新增复核触发缺源异常。此前只读沙箱导致Vite无法写缓存的运行中止，不计有效全量。 |
| 失败修复后定向复测 | jointTestState / issuerModule02 / finalClosureScenarios 共19/19PASS；保留原幂等断言，改用合法前端业务生成测试夹具，缺源复核补阻断保护；没有再次重复本地全量。 |
| 最终代码CI | [Issuer tests, typecheck and build：SUCCESS](https://github.com/mirrorshang/rwa-saas-platform/pull/53/checks)，对应完整代码SHA 65f771f71888afbc86fc9be6607fe8cce3c04295；CI重新执行仓库全量test、TypeScript和Build。 |
| TypeScript / Build | 本地PASS；Build有现有500kB以上chunk提示，未扩展为打包重构。 |
| Git diff check | PASS；最终提交与PR保持独立。 |
| 数据一致性 | PASS：追加、容量、金额、原记录、加载恢复；不更改冻结Record Date。 |
| 浏览器实际操作 | BLOCKED：listTabs、createBrowserTab及getState均返回当前会话无Local browser access，browser清单为空；未占用用户Chrome或鼠标键盘。 |
| CSV实际下载 / 截图 / UI1280与1440 / Console | BLOCKED，无本轮新实际证据。用户已批准保存位置D:\RWA-SAAS-Issuer-V11-Validation-Dependencies\final-closure-evidence；未伪造导出文件或截图。 |
| 正式文档回填 | PASS：最初自动审批因冻结/历史风险拒绝，经用户明确授权后按[同步附录](ISSUER-FINAL-CLOSURE-PRODUCT-ADDENDUM.md)更新当前PRD/Delta、流程、状态机、字典、手册及交接文档；冻结版本与历史原文保留，永久台账更新。 |
| 产品负责人最终人工验收 | NOT VERIFIED，所有本次项目未关闭。 |
| 暂缓及生产边界 | DEFERRED：Token/收益分配/报表完整专项、V/M、Website；NOT VERIFIED：真实后端/钱包/链上/登记/支付/退款。 |

代码文件（28个）：App.tsx、data.ts、directEquity.ts、directEquity.test.mjs、issuerModule01.ts、issuerModule02.ts、issuerModule03.ts、issuerOfferingLaunch.ts、jointTestState.test.mjs、offeringLifecycle.ts、v11PublishedDisclosure.ts、QuickTestAssistant.tsx、SandboxWalletTransfer.tsx、sandboxWallet.ts、index.css、IssuerPortalDetail.tsx、OfferingLifecycleActions.tsx、conditionResults.test.mjs、finalClosureScenarios.ts、finalClosureScenarios.test.mjs、fundsSummary.ts、fundsSummary.test.mjs、holderExport.ts、holderExport.test.mjs、issuerPresentation.ts、offeringClosure.test.mjs、sandboxWalletAuthorization.test.mjs（以上在apps/issuer/src），及apps/issuer/scripts/start-acceptance.mjs。

文档文件（11个）：本报告、产品同步候选附录、原永久台账docs/BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md；docs/PRODUCT下V1.1-PRD-DELTA.md、V1.1-DIRECT-EQUITY-UI-READY-PRD.md、V1.1-FUNDS-AND-SETTLEMENT-UI-READY-PRD.md、V1.1-JOINT-BUSINESS-FLOW.md；docs/V1.1/S08/engineering下BUSINESS-STATE-MACHINES.md和DATA-DICTIONARY.md；docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md；docs/V1.1/ISSUER-V1.1-ENGINEERING-HANDOFF.md。当前文档均以新增日期段同步，保留历史原文；没有改历史报告、冻结版本或V/M/Website。

### 实际入口与恢复

- 工作树：`C:\Users\82623\.codex\worktrees\v11-issuer-final-closure\rwa-saas-platform`。
- 最新候选入口：[http://127.0.0.1:5193/issuer](http://127.0.0.1:5193/issuer)。服务使用该工作树；启动脚本注入`issuer-candidate-sha`meta，最终运行SHA随交付提交核验，完整最终文档提交另见PR最新HEAD和交付回复。
- 登录：登录页“体验V1.1标准验收数据（Sandbox）”；已有账户可从演示助手切换。新模拟邮箱验证码246810，仅本地演示。
- 增量恢复：标准账户→演示助手→添加最终收口场景。若需恢复原标准，使用既有“恢复演示场景”确认并保留当前账户备份，再显式追加；不清其他账户、旧工作区或V/M。
- 未完成项：浏览器接入恢复后的本报告D全部定向操作、实际下载检查、视觉及Console；V11-034页面可读性复验。当前保留Draft候选，不扩大开发，尚不满足用户定义的最终收口停止条件。

## F. 后续 Chrome 补验与最终本地回归（2026-12-12）

用户后续明确授权Chrome桌面通道，本轮实际操作详见[补验记录](ISSUER-FINAL-BROWSER-RETEST-20261212.md)，替代上阶段浏览器整体BLOCKED结论。D节18行当前6 PASS / 12 PARTIAL / 0未修复FAIL / 0整行BLOCKED；PARTIAL含不可恢复删除即时确认未答复，以及无可操作场景的状态/资格/异常组合。不能判定全部批准方案已通过浏览器验收，不自行关闭问题。

新增V11-057～060：门户当前有效截止/暂停状态、钱包默认与受控解绑、1280订单挤压、KYB补件保留原申请号，均已定向修复并浏览器复验。V11-034日期遗漏及V11-016复选框对齐同步最小修补。8个源码/测试文件及3个报告/台账文件变化；原正式产品方案不改、冻结/历史原文保留、PR53继续Draft，不合并main。

| 最终检查 | 实际结果 |
|---|---|
| 修补后定向 | 6/6 PASS（资金、KYB、门户、钱包守卫）；此前5/5 PASS。 |
| 最终全量 | 208/208 PASS、0 FAIL、0 skipped，12833.7062ms；真实日志`final-regression.log`。此前一次208/208后浏览器又发现一处资金卡日期遗漏，因此修补后追加最终回归，有新变更依据，没有无改动重复全量。 |
| TypeScript / Vite build | PASS；build 2127 modules，既有chunk超过500kB提示保留，真实日志`final-build.log`。 |
| Diff check | PASS。 |
| 实际CSV | 订单1行、债权持有人3行，金额/单位/脱敏内容已检查，文件及SHA256见补验记录。 |
| 截图 | 9个PNG实际保存；1280/1440对应DPR2，修复前后证据已落盘。 |
| Console | 未见应用错误堆栈；可见MetaMask扩展warning和React开发提示，Issues计数仍存在，不声明全浏览器0错误。 |
| CI / 最终提交 | 最新交付SHA与CI以[PR53实际HEAD和checks](https://github.com/mirrorshang/rwa-saas-platform/pull/53/checks)为准，不以E节历史CI代替本轮结果；最终交付回复须实际核对。 |
| 服务 | 同一5193入口；交付提交后重启注入最新Git HEAD，核对meta与HTTP200，保留服务供负责人验收。 |

证据统一在用户批准的`D:\RWA-SAAS-Issuer-V11-Validation-Dependencies\final-closure-evidence`。标准账号业务日恢复2026-12-12，实际操作形成的记录保留，FCO-PUBLISHED已安全撤回且保留截止调整历史，不假装恢复为原状态。完整剩余分支及原15项PARTIAL分类见补验记录。停止开发，等待产品负责人最终人工验收。
