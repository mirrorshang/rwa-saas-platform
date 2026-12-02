# S03 统一测试控制台独立验收

日期：2026-12-02。结论：批准的本机产品/UI 与测试控制能力范围 PASS。生产能力及生产安全 NOT VERIFIED；未进入 S04。

## 基线与变更

S02 独立提交：Issuer b12b04180a1d2db13db21947fce65b4445e851ab；V/M e70e8bf57601dae9ffdb77d95820f8dbccb26927。S01-A / S01-A-01 提交仍为祖先，原草稿 8 文件 SHA256 均未变。

Issuer：App.tsx 将 DemoConsole 挂载移至受控内部路由，移除普通页旧入口与隐藏事件；testHost.ts/jointTestState.ts 增加宿主能力门；原 issuerPage 测试仅补宿主 fixture。docs/V1.1 中统一宿主、控制台、桥接、浏览器/门控测试及使用文档。

V/M：redesign.tsx 内部模块集中原 DemoBusinessControls、DemoDistributionControls 和新 TestWalletControls；AccountPage/SubscriptionPage 删除旧注入按钮和 demo 参数；testHost/jointTestState 限定本机隔离宿主及局部/关联场景；testConsoleAdapter 复用原付款/履约函数。最后错误文案仅由 formalServiceError 显示转换，不改业务返回值。

## 能力与证据

| 要求 | 当前实现及实际证据 | 结果 |
|---|---|---|
| 单一控制中心、场景选择与初始化 | /test-console；四个独立来源，A～G 13 项操作目录；Chrome center-1796214092241、final-ui-1796214351551 | PASS |
| 企业/KYB/套餐/钱包、各既有资产模板与 SPV | 原企业模块函数保留；住宅/债权草稿初始化实测；原领域测试及源码保护通过。其他模板沿用原表单/Fixture，不新增复杂模型 | PASS（能力保留；不是每模板全流程浏览器验收） |
| 住宅、债权完整发行 | s03-issuance-browser.mjs 复用已批准逐控件步骤，2 流程、19 页，原文件扫描、Ready、映射负例、发行确认、七组条件、责任声明、原任务核验 | PASS |
| Listing 与实际展示一致 | 两份本轮真实本地发行快照；未申请/待审/拒绝/批准/暂停/下架/失败，M 可见性逐项断言，V 独立 | PASS |
| V/M 账户、认购、订单及跨端 | 正常页建立账户、认证申请、四步订单/原付款；中心结果返回后独立配售/登记/交付；原发布与原请求保留、Issuer 投影 | PASS |
| 付款异常/Unknown/重复/容量 | Chrome Unknown 同请求核实及余额不足；adapter 失败/授权失败/非法顺序测试；原 subscription/issuerModule03 容量/幂等断言保留 | PASS；未宣称所有异常逐一 Chrome |
| 钱包绑定及切换 | 原 withOwnWallet/withDefaultWallet/withMpcResult；Chrome 挑战、验证、切换 | PASS（测试状态） |
| 订单/异常持仓/工单状态隔离 | 原 orders/PostInvestment 函数和组件不变，相关单测；模块截图与渠道切换重建 | PASS（测试能力保留） |
| 收益、利息、本金、Claim | 原企业投后函数与投资者分配模块保留；Chrome Claim 处理中/失败不重试/Unknown/已付、显式本金 250+750；原利息与本息测试通过 | PASS（测试能力） |
| 重置不破坏其他场景 | Chrome 债权重置后住宅原数据逐字核对；旧备份/导入回滚/非管理键保护测试 | PASS；重置前关闭当前场景其他业务标签 |
| 正常页面无测试入口 | 7 项负向门控；旧 /demo、test/demo 查询参数和直接模块路由拒绝；普通页旧按钮分支删除 | PASS |
| 不操作真实资金 | loopback+显式启用+会话 cookie+Host/Origin/Fetch 检查；CSP 同源；/api 503、非GET405；无生产连接/Provider/密钥 | PASS（本机宿主隔离），生产安全 NOT VERIFIED |

## 工程结果及命令

工作目录与参数完整记录在 evidence/JOINT-20261202/commands.json、vm-final-commands.json、additional-commands.json；对应 txt 保留完整输出。

- `node docs/V1.1/s02-s03-check.mjs JOINT`：Issuer 75/75，V/M 当时91/91，两端 tsc/build 0。
- 最后表单文案保护新增1项：V/M 最终92/92、tsc/build0；完整参数见 vm-final-commands.json。Issuer 未再变业务代码（只清除两行空白）。
- `node --test docs/V1.1/joint-test-console.test.mjs`：9/9。
- `node --test docs/V1.1/s03-host.test.mjs`：1/1，含未启用、无会话、Host、Origin、跨站、禁止写/生产API、四来源和业务路由断言。
- `node docs/V1.1/s03-gate-check.mjs`：7/7。S01 历史门控脚本及结论保留，S03 新规格使用本脚本。
- `node docs/V1.1/s03-issuance-browser.mjs`：2 流程19页，零运行错误。结果 chrome-2026-12-02T12-11-37-626Z。
- `node docs/V1.1/s03-browser.mjs`：最终37项断言 PASS，结果 center-1796214092241。
- `node docs/V1.1/s03-joint-browser.mjs`：28项断言 PASS，结果 joint-listing-1796213783260。使用上述同轮发行输出作为可追溯前置快照，不是假称每次从空企业发行。
- `node docs/V1.1/s03-final-ui-recheck.mjs`：最终构建7页PASS，三宽度中心/错误验证码/旧入口，结果 final-ui-1796214351551。

初次脚本或整合失败及后续修正分别保留：宿主根路由/资产详情误判已修正并加路由断言；fixture能力标记、选择器、同名文件展开、台账键和提示空格属于本轮测试/适配问题，未修改金融规则以求 PASS。首次 FAIL 不能引用为最终通过。构建保留既有 bundle 体积提示，不证明生产性能。

## 范围与剩余风险

1. 历史第3、4条 SPV DTO 继续隔离；没有补造角色或改写快照，合法新发布 BLOCKED 待有权主体确认。
2. 真实文件原件/授权下载服务、资金、身份、钱包签名、法律、登记、链上均 NOT VERIFIED。localStorage 与同源宿主不是生产权限系统；控制台不得部署到生产。
3. Claim 失败重试、法定本金映射、AED→U 生产换算和法律适格性仍待决，不在本轮确定。
4. 重置/导入前须关闭同场景业务标签；不同场景靠来源隔离。重启端口可能变化，需备份后导入。
5. 本轮发行复用同名 sample-validation.pdf 作为不同用途的虚构元数据，文件列表可重复名称。脚本按实际展开状态核对，未将其当作真文件或修订正式文件身份模型。
6. S04 的全站逐字段、长文本、全部角色权限及全部异常组合浏览器验收未执行，不以此次定向通过替代。

阶段精确 Commit SHA 将在联合交接报告及本地 Git 历史记录。未推送、未改 PR、未合并。
