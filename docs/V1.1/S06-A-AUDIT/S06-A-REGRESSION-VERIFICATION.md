# S06-A 独立回归核验

对象 `be5338b`，独立审计工作树。业务源码零修改；只使用现有依赖。证据日期 2026-12-04。

## 实际执行

| 项目 | 命令 / 证据 | 结果与覆盖边界 |
|---|---|---|
| Issuer 全部测试 | apps/issuer 中 `node --test src/*.test.mjs`；[输出](evidence/issuer-tests.txt) | **77/77 PASS**。包括文件 Gate、Draft 冻结、Actual/365、Module03/04/05、joint Claim。不能证明历史回建或部分发行安全，反例仍成立 |
| S03 控制台 | `node --test docs/V1.1/joint-test-console.test.mjs`；[输出](evidence/console-tests.txt) | **9/9 PASS**；唯一文件结果/原请求等控制边界 |
| 模板切换特征测试 | 独立副本 `template-characterization.test.mjs`；[输出](evidence/template-characterization.txt) | **1/1 PASS（特征断言）**：本金400,000→点击当前债权模板→空；再填写后保存、重开、Ready、发行确认通过。此 PASS 是复现现状，不是本金保留需求通过 |
| 扫描/Claim 异常探针 | `node docs/V1.1/S06-A-AUDIT/evidence/guards.mjs`；[结果](evidence/guard-results.json) | ready/failed 精确关联，多资产不误改；Unknown 保持待扫描；重复文件 ID 不处理；缺本金拒绝；Claim 重复/失败后无新请求；Unknown 不换意图 |
| 账本与安全反例 | `node .../evidence/audit-ledger.mjs`；[结果](evidence/ledger-analysis.json) | 12期利息/26付款和本金对账 PASS；部分发行超付、历史快照失真反例均**复现**；溢折价法定本金独立性未通过 |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit`；[输出](evidence/typescript.txt) | exit 0（成功时无输出） |
| Vite | `node node_modules/vite/bin/vite.js build`；[输出](evidence/build.txt) | PASS；仅大于500kB的 chunk 提醒，非失败 |

测试导入与当前构建来自审计工作树；node_modules 为已有依赖的 junction，没有下载或安装。原 S06-A “12/12 定向页面”表述不准确，本次以实际测试名称和输出为准。

## 本轮真实 Chrome

驱动：[browser-readback.cjs](evidence/browser-readback.cjs)；日志：[browser-readback.json](evidence/browser-readback.json)。本机 Google Chrome 158.0.8127.91，channel=chrome，headless，1440×1000，私有复制 Profile；服务端仅本机，债权端口60196、住宅58754。脚本通过 Playwright 点击正式页面和可见场景准备控件；没有改写 localStorage/业务对象来制造结果。

| 截图 | 路由 | 实际观察 |
|---|---|---|
| AUD-01-debt-settled | /revenue?tab=到期与退出 | 400,000 已偿、剩余0、两人名册清偿、两笔 Token 处置，DCO 结果仍能渲染 |
| AUD-02-principal-lines | 同上→查看本金批次 | DST-1013 / HSP-3003；两人各200,000，已支付；确认按钮不可再次确认 |
| AUD-03-holder-history | /investors?tab=持有人名册 | HOL-3001/3002 未删除；已清偿记录与快照仍存在 |
| AUD-04-token-history | /token?tab=Token 操作 | 原交付与模拟处置历史可见，明确资金/法定服务尚未开放 |
| AUD-05-residential-home-smoke | / | 独立住宅场景准备后，Dubai Property A LLC/Free/1资产/0发行渲染正常 |
| AUD-06-residential-asset-smoke | /assets | 未通过 KYB 时正式企业准入 Gate 正常显示；未重做住宅发行 |

新会话 pageerror **0**；console error **8**，均见日志（字体 CSP）；requestfailed 为外部 Google Fonts 被宿主策略拦截。历史 session-02 是39条字体CSP及11条资源404 console error，共50；HTTP错误仅5条，监听记录范围不同，不能直接相减。旧驱动没有单独 pageerror 数组，不能追认历史 pageerror=0。

第一次新住宅冒烟未等待异步场景准备完成就跳转，出现空企业，已改为等待“核对 Issuer 草稿”入口。原尝试日志保留 `browser-readback-attempt1.json`；最终6页均完成。此为审计脚本时序修正，未修改产品代码。

## S06A-05～25 原截图逐项核验

已逐组视觉查看全部21张，索引图 `screenshot-index-0/1/2.png` 仅是原图缩略汇编，不充当本轮新截图；原图哈希已保留。

| 原图 | 能支持的事实 | 不足 |
|---|---|---|
| 05 | Issuer 发布任务/快照最终状态 | 不是生产发行证据 |
| 06 | 实际是统一测试控制台 | 文件名 v-publication 不能当作 V 页 |
| 07、09 | V/M 同一债权项目披露 | 预期年化是未提供；不是8–10%数值分列 |
| 08、10 | V/M 各2000份、四阶段完成 | 实际法定登记/资金仍模拟 |
| 11 | 12期日数/应付计划 | 单图不能证明12期支付，须底层24条DPA |
| 12、13 | 首期DST-1001试算/备付 | 准备与付款为独立状态 |
| 14、15、16 | Alice可领→处理中→已付 | 15没有显示Unknown；Unknown须结合原请求日志与DPA |
| 17 | Carol首期已付 | 原Claim完整ID来自账本而非短标题 |
| 18 | 新正式快照入口可用 | 无历史名册变化，不能证明回溯可靠性 |
| 19、20、21 | 到期页、本金预览和确认DST-1013 | 19的文件名block不代表已执行全部异常断言 |
| 22、23 | 本金支付、清偿/处置最终状态 | 操作由控制台完成，不能当作正式页发起证明 |
| 24、25 | V/M本金各200,000已偿、剩余0 | 本金为push，未测试本金Claim |

## 不能外推的结论

正式页面结果读回 PASS、原样本账本 PASS；完整正式业务发起流程仍 PARTIAL。反例已在现有核心函数复现，不以77项绿灯抵消。住宅仅准入与渲染冒烟 PASS，完整闭环沿用 S06 历史记录，不标成本轮重测。

最终保护复核：S06/S06-A/S02-S03/S04工作树干净；S04-A干净，HEAD 9194fec；S05 HEAD 91b2a94，只有既存未跟踪.audit-build/。42项原材料与保留工作树内容一致（8份文本有checkout CRLF/LF字节差异，均已记录两侧SHA256），未覆盖原历史。
