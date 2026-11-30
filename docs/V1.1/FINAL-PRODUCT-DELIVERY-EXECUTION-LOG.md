# V1.1 最终产品交付执行日志

最后更新：2026-11-30（北京时间）。本文件是 S00～S11 的恢复入口；每阶段只记录实际证据和提交，不以计划代替验收。

| 阶段 | 当前状态 | 已验证证据 / 下一步 |
| --- | --- | --- |
| S00 基线和范围审计 | 进行中 | 两工作树及 PR HEAD 已核对；正在逐项读取冻结 PRD、DEC、P 和未来版本文档，建立页面/按钮/业务清单。 |
| S01 FINAL-FIX 剩余问题 | 进行中 | 契约与实际 DTO 校验通过；新 Dubai 住宅资产、企业、地址、权利人及 AED 币种一致。债权新数据和全部回归案例待验。 |
| S02 正式页面 UX | 进行中 | 已定位正常页面的 Mock/演示文案，尚未清理；暂不能验收。 |
| S03 测试控制台与共享数据 | 进行中 | 同源本机隔离联测已连通 Issuer 发布、M 独立申请/决议、V/M 双订单、Issuer 守卫迁移、共享容量和 Issuer 已付收益投影；Claim 回流及完整控制项待补。 |
| S04 Issuer 浏览器 | 进行中 | 全新 Dubai 企业从登录、KYB 到住宅发行实际点选通过；全站其余页面待验。 |
| S05 V/M 浏览器 | 进行中 | V 项目、账户/KYC、订单及 M 项目、共享容量已操作；两端全站待验。 |
| S06 同源联合闭环 | 进行中 | 住宅 V/M 双认购、交付、Issuer 双持有人、AED 租金批次与逐笔支付回流 V/M 通过；Claim 和债权完整闭环待验。 |
| S07 页面级视觉与控件 | 进行中 | 住宅关键页面 1280/1440/1920 浏览器采样，代表截图已查看；全站页面矩阵待补。 |
| S08 操作手册 | 待执行 | Issuer、V/M 及独立测试控制台三份。 |
| S09 Platform Admin 文档 | 待执行 | 仅文档；不开发 P 前端。 |
| S10 V1.5/V2.0 整理 | 待执行 | 42 个历史 ID 逐项归属。 |
| S11 工程交付 | 待执行 | 全量回归、证据、升级清单、三条 Draft PR。 |

## 基线核对（S00 已验证部分）

- Issuer 工作树 `.worktrees/v11-issuer`：`feat/v1.1-issuer-investment-disclosure-and-spv`，本地与 GitHub 远端均为 `9adf92c3d32ffe225448c40f6e3d5055443f48ef`，无未提交文件。PR #22 Draft/Open/Unmerged，Base `release/v1-engineering-handover-20261116`。
- V/M 工作树 `.worktrees/v11-vm`：`feat/v1.1-vm-investment-disclosure-and-spv`，本地与 GitHub 远端均为 `0166bd286409565ae6891aa12ba14673aee9dcc4`，无未提交文件。PR #23 Draft/Open/Unmerged，Base `feat/vm-investor-platform-productization`。
- 主工作区存在其他工程师的未提交文件；本任务只在独立工作树操作。PR #21 Approved R01～R06 DEC 与跨端补充 PRD 已从 SHA `630fa4b99c6b14aca430c4d3ea7b1c19d6f94981` 读取。PR #21 仍为 Draft/Open/Unmerged。
- Issuer 当前导航为工作台、资产与发行、投资者门户、投资者与认购、资金与结算、Token 管理、收益与分配、数据与报表、企业管理；资产、权益、Offering、发行准备有详情路由。V/M 实际 HTML 入口是 `redesign.tsx`，`main.tsx` 是未使用的旧原型入口；V/M 共用首页、列表、详情、企业、账户、四步认购、订单、持仓、收益、消息、披露、客服等页面，另有隔离 `/demo`。
- R01～R06 保持：六模板公开白名单、三类权益独立、已有单层 SPV、固定发行快照与动态容量分离、文件授权及版本、Issuer 权威披露与 M 独立 Listing。住宅和单笔债权是当前两条闭环，其他四模板不提前开放。

## 已发现问题与待决

1. `docs/V1.1/generate-openapi.mjs` 的 `V11Spv` 只有旧单角色；`PublishedOfferingDisclosure.spv` 无 `roles[]`；Asset 原币字段与 `moneySchemaVersion` 缺失；校验器只检查路径和 `$ref`，未验证真实导出 DTO。这是 S01 必修。
2. 前次 Dubai 测试资产名称、地区与北京详细地址/权利人语义冲突；历史证据保留，新数据集需重新建立。
3. V/M `data.ts` 仍导入静态披露快照；Issuer 与 V/M 的动态账本是分离本地存储，M 运行时无合法 Listing 决议入口。S03/S06 需最小隔离适配，不能靠同值 fixture 声称联动。
4. 正式页面出现 Mock、演示、内部对象名称。非生产环境标识需移到统一外壳或测试入口；不能把真实金融服务伪装成已开放。
5. AED 住宅净租金如何按获批准依据形成 U 可分配额，需要遵守现有显式换算流程；不自行设定生产汇率。法定本金映射、Claim 失败重试、法律适格性仍按 DEC 待决，不自行新增规则。

## 下一动作

完成 S00 文档和页面清单；按 S01 建立语义一致的新测试数据，再开展 S03 的隔离共享测试适配。

## S01 契约阶段实测（2026-11-30）

- `node docs/V1.1/validate-openapi.mjs`：PASS。先新增断言并确认旧生成文件因缺住宅金额契约而失败，再更新生成器和重新生成候选 OpenAPI；75 条 V1.0 路径保留，候选 77 条路径、784 个已解析引用。
- `validate-published-dto.mjs` 对三份现有 Issuer 导出 DTO 做结构校验，并以缺币种、未知及重复 SPV 角色作为反例；均通过。此处仅证明 DTO 结构，历史 Dubai 样本的地区/地址语义矛盾仍未解决，不能作为新闭环数据证据。
- Issuer `node --test 'src/*.test.mjs'`：62/62 PASS，0 FAIL、0 SKIP；`node node_modules/vite/bin/vite.js build`：PASS，Vite 仅提示单个构建块超过 500 kB。`npm` 命令当前不可用，使用本机 Node 直接执行。
- 浏览器与真实后端仍未在本阶段复验，不能据以上检查标记 S04～S07 PASS。

## 住宅跨端检查点（2026-11-30；暂非最终验收）

- 本地同源宿主 `/test-console`、`/issuer`、`/v`、`/m` 在显式启用的 127.0.0.1 会话中共享状态，普通生产构建入口不启用联合写入。Issuer 发布快照、动态销售/容量及独立 M Listing 决议分开保存。
- 浏览器从空状态创建 `Dubai Property A LLC`、`Dubai Marina 住宅租金收益参与权首期`；住宅月合同租金 AED 10,000、已核月净租金 AED 8,500。完成 KYB 模拟结果、资产 Ready、收益参与权 Ready、Offering 确认和 Sandbox 发布；V 显示实际 Issuer DTO，M 在未申请时不可见，申请并批准上架后可见，暂停后仅 M 受影响。Issuer 时钟推进后两端认购状态更新。
- V 投资者经正常账户页面注册、提交 KYC；独立控制台返回审核及钱包就绪。投资者在正式四步页面阅读文件、创建 100 份/1,000 U 订单，完成本地支付、配售、登记、交付；M 可售量从 25,000 减至 24,900；Issuer 通过已有订单状态迁移收到同一请求并登记 100 Token 持有人。以上为本地模拟业务状态，未接入生产支付、登记或链上服务。
- 浏览器记录与截图：`docs/V1.1/evidence/joint-dubai-20261130/run-log.json`、`01`～`37` 阶段截图、`published-offering-v1.1.json`；本次 39 个页面检查均无 Console Error 或横向溢出。最近一次住宅 DTO SHA-256：`6B76D8DF9C89D5246958D46153F03EAFC6B0F4FBE1359FCED95A898F1010FC0F`。当前截图仍含开发文案，不能作为最终 S02/S07 手册截图；浏览器生成的部分 ID 非确定性，最终证据需在最终功能 SHA 上重跑并重新计算哈希。
- 当前代码回归：Issuer `node --test 'src/*.test.mjs'` 66/66，V/M 78/78；两端 `tsc --noEmit` 与 Vite Build 通过；OpenAPI 校验 75 条原路径、77 条候选路径、784 引用、4 份 DTO 样本 PASS。构建有单块超过 500 kB 的非阻断提示。第一次误在仓库根目录运行单测得到 0 个测试并找不到依赖，随后已在各应用目录重跑；测试日志以正确目录结果为准。
- 修复一项新增适配器回归：Issuer 组件使用未定义的全局 `location`，导致 JSDOM 页面测试失败；改为 `window.location` 后 66/66 通过。

## 住宅双渠道与收益联测（2026-11-30；暂非最终验收）

- 后续同一 Chrome 会话从 M 正常账户页面创建第二名投资者、提交 KYC，由独立控制台按账户回传通过及钱包就绪；M 完成第二笔 100 份订单。V/M 共用 25,000 份发行容量，最终剩余 24,800；Issuer 收到 `ORD-3001`、`ORD-3002` 两笔独立完成订单、两名持有人共 200 Token。测试脚本首次误点第一个账户的同名控制台按钮，M 订单被 KYC 守卫拒绝；修正按邮箱定位按钮后复测通过。失败截图保留为 `failure.png`，成功日志以最后一次 `run-log.json` 为准。
- 发现现有住宅收益上报和旧分配草稿表单把 AED 租金硬编码为 CNY，并预设 1 U = 8 CNY。已改为显示资产原币、手工输入本次换算依据；历史 `sourceAmountCny` 保持 CNY 语义，新报告记 `sourceAmount`/`sourceCurrency`，原币与资产币种不符时阻断。单测覆盖 AED、缺币种、币种冲突及历史 CNY。
- Issuer 正式页面以 AED 8,500 和**明确输入的本地测试依据** `1 U = 4.25 AED`，生成净额 2,000 U；固定 `2026-12-31` 的 `HSP-3001` 双持有人快照，批次 `DST-1001` 两人各 1,000 U，确认后在测试控制区逐笔记录 `DPA-3001`、`DPA-3002` 支付成功。该换算值仅为本地联测输入，未验证生产汇率或实际资金。
- Issuer 的已付收益账本以来源发布 ID、原始订单请求、投资者账户和支付记录形成只读本地投影。V 的 Alice 与 M 的 Carol 各只看到本人 1,000 U 的已付收益；无权账户、错误发布 ID 和非 loopback 会话被拒绝。该路径属于模拟**直接支付**；投资者 Claim 发起与结果回写尚未打通，不能标记完整闭环通过。
- 当前增量验证：住宅收益测试 6/6、Issuer 联测测试 4/4、V/M 收益投影测试 1/1，均 PASS；当前两端全量单测 Issuer 67/67、V/M 79/79，TypeScript 检查和构建通过。正式页面文案整改后仍需再做最终回归。
