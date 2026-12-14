# Issuer V1.1 Token 管理专项最终优化交付（V11-073）

日期：2026-12-14。状态：**已修复，待产品负责人复测**。仅前端及明确测试证据，不是人工验收或生产服务通过。

## 1. 授权、版本与范围

唯一页面目标：[最终统一优化 PRD §2～8](../../PRODUCT/V1.1-ISSUER-FINAL-OPTIMIZATION-PRD.md)。授权文档 f3e1fc155ce02e8192b848d5058014e4dbf8a790；原第二轮业务源码 191b614b11ab037891b68a17e9060d40095dd9c2。同步至负责人文档 221825180381b25c30962b2b2eb6304147d9dca0 后完成本次源码。

本轮源码提交：**ac4baa234eb7f50b30dde689a0e12f3c7d8adead**。源码提交仅下述9文件。交付文档提交为 **ee110224d9e700e3597a7f0e0939444095154dbc**（8份文档、报告及17份证据）。随后正常合并负责人截至0346899fe0254d96a1533edcdbd0919ad36cd48c的4个纯文档提交；台账与增量PRD顶部追加段均完整保留，未改投后产品方案原文，未实施V11-074～075。最终同步提交及 PR55 HEAD 在 [PR55 顶部交付摘要](https://github.com/mirrorshang/rwa-saas-platform/pull/55)登记；本报告在同步提交中补记已存在的交付文档SHA，最终同步HEAD由PR摘要登记，避免自身SHA循环。可通过 git log --format=%H --all --grep='docs(issuer): deliver V11-073 token management' 查询文档提交，git rev-parse origin/codex/v11-issuer-post-investment-remediation 查询最新分支HEAD。

沿用原 worktree / codex/v11-issuer-post-investment-remediation，不新建 PR 或分支、不 reset/force、不合并或转 Ready；PR55 保持 Draft / Open / Unmerged，base 保持 codex/v11-issuer-post-investment-audit。

仅 Token 模块适用 V11-069～072：两导航、详情归属与必要跨模块入口、字段层次/局部视觉、业务术语、UTC+8原有秒精度。未全局整改，不实施 V11-074；负责人新增 V11-074 文档原文保留。未改订单、收款/退款、项目运营、钱包、报表、Website、V/M业务规则。V11-047安全、原资金/权益账、冻结版本/历史证据持续有效。

继续访问：**http://127.0.0.1:5195/issuer**。原5195候选服务与内部5196沿用；源码热加载，HTML meta动态读取提交HEAD。未读取、重置或覆盖负责人Sandbox。所有自动化使用新headless Chrome context及隔离数据，测试合约夹具不会自动载入正常用户状态。

## 2. 导航及页面对照

| 原页面/结构 | 当前页面/结构 | 保留及理由 |
|---|---|---|
| 合约按Offering铺大卡片，普通草稿也混入 | 合约管理七列表，普通无任务草稿排除；详情三个业务区域 | 明确Token主体、真实多期关系；已发布/真实部署任务及异常仍可查询 |
| Token操作、链上记录与对账两页重复 | 统一交易记录八列表，同页已记录/待处理视图 | 同一事实只投影一次，核对与原Intent/重试引用保留 |
| 详情重复完整卡片与自身链接、技术字段默认铺开 | Token/认购/分配三区域；交易摘要/资产变动/技术证据三区域 | 常用业务优先，容量、版本、区块/Log和历史按需展开 |
| 旧tab与原Token详情入口 | 两旧tab映射交易记录；contract-detail、token-detail兼容，新统一token-transaction-detail | 旧记录精确定位，无效/无权限ID明确提示，不跳默认对象 |
| 跨模块详情可能保持原导航 | 仅Token进出关联详情同步实际模块/二级页，详情显示定位与返回 | 返回已应用筛选、页码和滚动；支持刷新及深链接 |

工作台原Token待办打开原记录；订单、收款、退款、名册、钱包、发行档案、项目运营、分配入口沿用原对象ID和权限。没有部署、Mint、Burn、任意转让、手工退款、支付或代Claim新入口。

## 3. 字段及交互

| 页面 | 默认字段/操作 | 下沉、合并或取消及原因 |
|---|---|---|
| 合约列表（7列） | 资产/权益Token；地址；累计发行；当前有效Token；期次；部署状态；详情/关联交易 | 不跨不同Token合计。授权容量、预留/剩余、固定映射/版本/原任务进详情折叠；不让计划或配售冒充Mint |
| 合约详情01 Token | 名称、Symbol、网络、地址、标准、部署/同步时间；授权上限/累计Mint/有效处置/当前有效Token | 缺源显示未记录/待核实；授权上限不当作供应量，限制不当处置 |
| 合约详情02 认购 | 每期一行：期次、独立地址、价格、计划/实配、认购状态、部署状态和发行/运营/本期交易 | 共享容量不重复计多期；认购业务状态与部署状态分列 |
| 合约详情03 分配 | 共享地址/网络、本权益相关分配交易 | 无事项空态；不显示全平台余额或其他企业批次；取消重复事件列表，统一带范围跳交易 |
| 交易列表（8列） | 时间、项目/期次、类型、Token数量、USDT金额、Hash、状态、详情 | 不把Token与USDT混加。失败/Unknown仅请求金额；无事项—、真实0为0、缺源待核实 |
| 交易详情01 | 类型、状态、业务核对、发生/确认/原请求时间、Hash/网络、Token/USDT、项目/合约 | 链上状态和业务核对独立，不以单一成功掩盖差异 |
| 交易详情02 | 各独立资产事件、原来源、双方/接收地址、历史与当前权益、准确业务入口 | 按类型显示退款、转让、处置清偿、原批次/支付方式等；不重复默认展示所有当前持仓 |
| 交易详情03 | 按需展开区块/Log、原意图、重试、同步/核对等 | 真实异常原因仍在默认业务区醒目展示，不藏入折叠 |

合约常用：关键词/权益类型/部署状态；更多含期次。交易常用：关键词、项目/合约、类型、状态；更多含期次、日期和分类；网络/业务核对在详情展示，本轮未提供独立筛选。查询/重置、12条分页、空态实际可用，查询条件和页码保存在URL。长地址/Hash缩略、完整展开和复制；仅可信真实来源才允许浏览器外链，本轮全部测试数据不生成生产外链。

沿用当前Issuer字体、颜色、按钮和间距；新增CSS仅.token-module/.token-detail作用域，无新UI库和全局样式重写。测试环境另标；原对象名和原证据不为文案“正式化”而改写。时间统一UTC+8 YYYY-MM-DD HH:mm:ss，保留原有秒；分钟/日期历史明确原精度，不伪造00秒。纯登记日/期间保留日期语义。

## 4. 三类合约与权威数据

1. Token身份：显式稳定合约ID、Instrument、兼容版本、单位及可信链/地址范围共同关联。明确同一兼容权益三期时只显示一个Token合约。不同权益或不兼容版本不合并；无稳定身份按原期次独立待核实，不能靠名称/当前版本猜测。
2. 认购身份：每Offering独立关联，固定本期价格/数量、认购状态、部署证据及原发布任务。兼容三期隔离夹具验证1Token+3认购，不能视为正常用户原数据已具备全部真实地址。
3. 分配身份：平台共享执行引用，查询先按当前企业、权益、Offering及原批次来源过滤，不能仅凭共享地址拉取其他企业记录。不新增分配合约部署或第二套批次账。

查询复用原 tokenRecordView、receiptView、refundView、canonicalFundPayments、instrumentCapacityView。AppState新增可选tokenQueryEvidence只承载企业范围/合约关系/兼容版本/原记录链上观察，**不存金额或余额**。金额和Token仍读原Payment/Token/Distribution等来源；原tokenEvidence.ts及资金/容量/分配安全实现未改。前端企业校验只是原型查询隔离，生产授权与物理资金隔离仍须服务端独立验证。

## 5. 交易与事件唯一性

| 层次 | 规则与实测行为 |
|---|---|
| 交易 | chainId+txHash一行；没有可信Hash/网络的原请求或回执进入pending，不能编造交易 |
| 事件 | chainId+txHash+logIndex独立去重；相同处置Log不重复计数；缺Log保留缺源提示与原记录引用 |
| 原子交付 | Mint和实际USDT Transfer同Hash不同Log；列表一笔、详情两个资产事实，FundsReleased不能替代Transfer |
| 金额 | 失败/Unknown不计成功金额；跨来源Mint数量冲突明确报异常且不显示成功合计，不按标识重复统计 |
| 历史 | 已清偿当前持仓为0不否定原Mint/本金实际支付；事件历史与当前登记/余额各自展示 |
| 业务边界 | 配售、登记、审批、租金上报、批次创建/确认及内部暂停无链上事实时不算交易；普通钱包充提/无关经营转账排除 |
| 原业务关系 | 原请求、多次尝试、订单/付款/退款/Token/分配来源均可追溯，不以时间去重，不删除历史 |

已验证来源投影覆盖付款托管、交付及资金释放、退款、Token转让/合法处置、分配备付/租金/利息/股息/本金相关已存在记录；不代表每类都有原生完整链上来源。Claim与直接支付仅为原批次支付方式，不另立重复交易类型或新支付动作。

## 6. 实际验证

| 检查 | 结果/证据 | 限制 |
|---|---|---|
| Issuer全量 | **248/248 PASS**，[日志](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/issuer-tests.log) | 新增6个行为测试；原资金/Token/容量/清偿等全量保护 |
| TypeScript | PASS，[日志](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/issuer-typecheck.log) | 最终无效旧ID补修后又实际通过一次类型检查；空日志代表退出0，汇总记录结果 |
| Build | PASS，[日志](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/issuer-build.log) | 原>500kB chunk提示保留，无范围外拆包 |
| Token浏览器 | **12/12 PASS**，[结果](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/token-browser-results.json) | 新headless Chrome context、显式测试身份，不读取用户数据 |
| 最终无效旧ID补修 | **1/1 PASS**，[结果](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/token-invalid-id-followup.json) | FOREIGN-TOKEN明确提示，不空白、不跳默认对象；不是重复计入12个独立场景 |
| 发行必要保护 | **5/5 PASS**，[结果](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/offering-protection-results.json) | 摘要两宽度、固定版本/权限抽屉、具体补正/股本、唯一检查/声明及Console |
| 房产必要保护 | **2/2 PASS**，[结果](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/asset-protection-results.json) | 参考期/图片及Console |
| 第二轮必要保护 | **5/5 PASS**，[结果](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/project-protection-results.json) | 六子导航、订单8列/名册7列CSV、资金双视图、0值及运营四标签、Console；不是重跑R2全部14场景 |
| 静态保护 | PASS，[汇总](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/verification-summary.json) | 所有非Token相关业务文件未改；App顶层函数AST对比仅路由/App/Dashboard/DrawerPanel5处变化，创建/门户/KYB/钱包/股本等其余函数与22182518完全一致 |
| 最终源码CI | **SUCCESS**：[Issuer](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49194230758)、[跨前端](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49194230826) | 对源码ac4baa23运行，覆盖末次补修；文档HEAD检查最终见PR55摘要 |

本地全量/Build及12项浏览器在最后一行旧Token无效ID guard补修前执行；该一行补修随后有定向浏览器1项和类型检查，最终源码CI再次通过测试/类型/构建。证据中的f3e1fc15 sha是当时HTML提交标识，测试时本轮源码尚未提交，不能将它误当成新功能源码SHA；之后只同步负责人纯文档，实测源码进入ac4baa23。没有伪称在每个文档HEAD重新手动跑全量。

Token12场景：两导航/旧入口；七列范围和复制；合约到关联交易；同Hash两个事件及历史；跨模块导航/返回；筛选分页空态与秒；待处理/旧Token/无效ID；共享分配租户范围；类型状态日期；缺源不得成功；两宽度截图；Console。Console无捕获错误。机器结果及17个证据文件版本化保留，verification-summary.json记录文件SHA256。

复现（既有依赖，不下载/安装）：apps/issuer目录运行 node --test src/*.test.mjs、node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json、node node_modules/vite/bin/vite.js build；候选服务在5195时运行 node scripts/verify-token-management-browser.mjs。脚本使用本机已存在Chrome和Playwright路径；异机运行须改成本机工具路径，不能据此宣称跨平台浏览器已验证。

## 7. 浏览器实际截图

下列8张最终截图已逐张实际查看。隔离测试数据含明确测试名称/地址，不代表负责人原数据或真实部署。列表表头、数字/状态/操作、长地址/Hash、工具栏换行、详情层次均已复核。

| 页面 | 1280px | 1440px |
|---|---|---|
| 合约管理 | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/contracts-1280.png) | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/contracts-1440.png) |
| 交易记录 | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/transactions-1280.png) | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/transactions-1440.png) |
| 合约详情 | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/contract-detail-1280.png) | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/contract-detail-1440.png) |
| 交易详情 | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/transaction-detail-1280.png) | [原图](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/transaction-detail-1440.png) |

![合约管理1280](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/contracts-1280.png)

![交易记录1440](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/transactions-1440.png)

![合约详情1440](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/contract-detail-1440.png)

![交易详情1280](ISSUER-TOKEN-MANAGEMENT-EVIDENCE/transaction-detail-1280.png)

## 8. 未验证、缺源与工程依赖

| 项目 | 状态 | 原因/下一步 |
|---|---|---|
| 原用户数据三类完整身份 | PARTIAL | 原生多数只有期次/历史reference；没有显式可信Token身份时独立保留，工程师补稳定ID/兼容版本/可信网络地址，不能猜合并 |
| 分配原生链上Hash/Log | PARTIAL | 原批次支付/备付多为业务回执，只列业务结果；明确测试observations验证目标布局和去重，不冒充生产监听 |
| 锁仓/解锁、授权余款退回、全部合约控制类型 | NOT VERIFIED | 无现有独立完整链上证据，不为全PASS伪造金额/交易或新增业务按钮 |
| 本金新批次完整支付、股息复杂边缘、全部Claim/失败/Unknown组合 | PARTIAL | 本轮不重做完整新批次及全部边缘浏览器流程；原全量安全测试保持，未关闭历史未验证项 |
| 真实合约、RPC、Signer、监听/最终性与回滚 | NOT VERIFIED | 当前仅Sandbox与source-linked测试关系，需工程师真实服务集成/验证 |
| 多租户共享分配真实隔离/偿付/冻结名单/防重 | NOT VERIFIED | 隔离夹具负例通过仅前端查询，服务端权限及真实资金隔离另验；不足时提出更强隔离架构另行确认 |
| 负责人当前Sandbox与人工验收 | 待复测 | 本轮不读取其现有浏览器存储，不能代负责人验收 |

工程师需保证：权威合约关系及兼容版本；认购每期价格/额度/钱包快照及全局Mint上限；原子Mint+真实Transfer；退款差额与原请求幂等；真实链上身份与每Log引用、历史精度；批次跨期唯一归属、Claim/直接支付共用防重；监听重组及业务补同步不重发交易。缺少Token接收钱包/合约/Mint区块时，即使USDT证据完整也保留缺源，不能据资金成功补造Token确认。

## 9. 负责人复测清单

1. 直接在当前账户打开Token管理，确认两个导航、七列/八列、旧入口可用；不需要重置Sandbox。原缺身份记录应明确待核实，不能为了获得三期合并效果自行覆盖数据。
2. 查看合约三区域及容量折叠，对照实际期次价格/状态、原发行档案/运营入口；有可信测试身份时核对1Token+3独立认购，其他权益不被合并。共享分配只显示本企业/本权益。
3. 查询交易各筛选和更多筛选、12条分页、空态；从合约带范围进入、详情返回后筛选/页码/滚动不丢，刷新和旧深链接定位准确，非法ID明确提示。
4. 查看Mint/USDT同Hash一笔两个事实、已清偿历史与当前0分开；失败/Unknown/冲突不能显示成功合计，无Hash请求在待处理页；区分链上状态与业务核对。
5. 复核地址复制/完整值、时间秒精度与低精度标注、1280/1440视觉、正常业务文案及测试环境标记，跨订单/资金/钱包/运营/分配导航准确。
6. 必要抽查已验收资产/发行、订单、收款/退款、运营/分配入口；原资金及历史状态不应因Token查询改变。生产与缺源事项按§8保留，不代为通过。

## 10. 变更文件与交付状态

源码/测试（9项）：

- apps/issuer/scripts/verify-token-management-browser.mjs
- apps/issuer/src/App.tsx
- apps/issuer/src/TokenEvidenceViews.tsx
- apps/issuer/src/TokenManagement.tsx
- apps/issuer/src/data.ts
- apps/issuer/src/tokenManagement.css
- apps/issuer/src/tokenManagementFixture.ts
- apps/issuer/src/tokenManagementQuery.test.mjs
- apps/issuer/src/tokenManagementQuery.ts

现行文档同步（8项，旧历史保留）：

- docs/PRODUCT/V1.1-ISSUER-FINAL-OPTIMIZATION-PRD.md
- docs/PRODUCT/V1.1-PRD-DELTA.md
- docs/PRODUCT/V1.1-ISSUER-POST-INVESTMENT-UI-READY-PRD.md
- docs/PRODUCT/V1.1-JOINT-BUSINESS-FLOW.md
- docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md
- docs/V1.1/S08/engineering/ENGINEERING-HANDOVER.md
- docs/Issuer SaaS V1.0 全流程操作手册.md
- docs/BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md

交付报告：docs/V1.1/FRONTEND-REMEDIATION/ISSUER-TOKEN-MANAGEMENT-FINAL-OPTIMIZATION-DELIVERY.md。证据目录：docs/V1.1/FRONTEND-REMEDIATION/ISSUER-TOKEN-MANAGEMENT-EVIDENCE/，包含8张PNG、5份场景JSON、3份原始日志与1份汇总JSON（17项，逐文件名称和哈希见汇总）。本轮总计35个版本化文件（9源码/测试+8现行文档+1报告+17证据）。

main保护值c4ba267babda5744ff4ad04df517579e78252291；PR53 HEAD 753da71a37aaec902f6be052638222c1f1bafc08；PR54 HEAD 19931dd2021b00c791f2cc92adefd9f197b7c54b。提交前已读核其原状态与元数据，交付后再次核对，结果登记PR55顶部。无对其写入。

交付后停止开发，等待产品负责人复测。V11-073未关闭、全局V11-069～072未关闭、V11-047未验证项未关闭，不启动V11-074、不合并main。
