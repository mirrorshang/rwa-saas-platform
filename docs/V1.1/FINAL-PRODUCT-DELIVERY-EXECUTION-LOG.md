# V1.1 最终产品交付执行日志

最后更新：2026-11-30（北京时间）。本文件是 S00～S11 的恢复入口；每阶段只记录实际证据和提交，不以计划代替验收。

| 阶段 | 当前状态 | 已验证证据 / 下一步 |
| --- | --- | --- |
| S00 基线和范围审计 | 进行中 | 两工作树及 PR HEAD 已核对；正在逐项读取冻结 PRD、DEC、P 和未来版本文档，建立页面/按钮/业务清单。 |
| S01 FINAL-FIX 剩余问题 | 进行中 | OpenAPI 生成器已补 `moneySchemaVersion`、四组原币金额与币种、SPV `roles[]`；实际 DTO 正反例校验通过。旧测试资产地区与地址矛盾，新测试数据尚待创建。 |
| S02 正式页面 UX | 待执行 | 已确认正常页面仍出现 Mock/演示文案；需逐页审计和修复。 |
| S03 测试控制台与共享数据 | 待执行 | 当前 V/M 从静态 JSON 读披露；动态认购、Listing、收益未与 Issuer 联动。 |
| S04 Issuer 浏览器 | 待执行 | 需从全新企业按实际页面操作。 |
| S05 V/M 浏览器 | 待执行 | 两渠道都需按实际页面操作。 |
| S06 同源联合闭环 | 待执行 | 住宅与债权两条链路及反向测试。 |
| S07 页面级视觉与控件 | 待执行 | 1280、1440、1920；人工查看代表性截图。 |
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
