# S06-A 独立代码审计

审计日期：2026-12-04（Asia/Shanghai）。审计对象为 `be5338b32b508fca1163ec554e950d29d0b2bc62`，比较基线 `045f72d5711d5f4ba33a9b49d67b23d5f381b160`。结论：**FAIL（交付安全门槛）；不能认可“四项修复全部通过”**。本报告只记录问题。

## 基线与范围

- 原交付分支 `codex/s06a-debt-closure-remediation` 实际 HEAD 与指定 SHA 一致、工作树干净；S06 是其祖先。独立审计分支 `codex/s06a-independent-audit` 从该 SHA 建立。
- 比较命令：`git diff 045f72d...be5338b`。实际业务源码仅修改 `apps/issuer/src/App.tsx`；测试源码仅修改 `apps/issuer/src/issuerPage.test.mjs`。另新增 S06-A 六份报告、浏览器驱动/日志/PNG 与 `s06a-test-host.mjs`。未修改扫描关联、模板切换、计息、分配或快照核心函数。
- 中间提交：`4b47482`、`d31903d`、`882c187`、`ad621b1`、`be5338b`。提交说明不能替代实际差异。
- 原 S06、S02/S03、S04、S04-A、S05 的状态检查见 [工作树清单](evidence/worktree-status.json)。原 S06 与 S06-A 文档/证据指纹见 [SHA256](evidence/source-evidence-sha256.json)。S05 有既存未跟踪 `.audit-build/`，本轮只读使用，不宣称其工作树干净。不改旧报告；本目录是补充结论。
- 需求依据：[V1.1 PRD R02/R04/R05](../V1.1-PRD-DELTA.md)、[V1.0 PRD §9](../../V1.0/V1.0-BACKEND-DEVELOPER-PRD.md)、本次产品负责人指令。代码审查按 code-review Skill 的 Standards / Spec 两轴执行。

## 四项修复核验

| 项目 | 结论 | 实际结果与证据 |
|---|---|---|
| 文件扫描动态关联 | PASS（现有机制与工具纠正） | `joint-test-console.html:70–138` 动态枚举当前文件，唯一 File ID 才可回传；`jointTestState.ts:56–81` 只更改该待扫描文件。原 S06 日志 2026-12-03T10:30:59Z 连续使用可点击集合 nth=0/1/2/3，已处理按钮禁用后集合缩短。S06-A 按具体 ID 选择成功。不是本轮新增扫描业务修复。独立多资产 ready/failed/unknown/重复 ID 探针见 `guard-results.json`。 |
| 模板切换与本金 | PARTIAL | `App.tsx:6573` 即使再次点击当前债权模板也清除 principal。保存、重开、不切模板时本金可保留；更换模板后需重新填写。新增入口恢复操作，但未实现“切换前后保留”。独立表单特征测试 1/1 证实清空行为，并重新填入 400,000 后走完 Ready/确认。 |
| Draft 权益修正入口 | PASS（Draft 修正及冻结）；历史文件保留 PARTIAL | `App.tsx:5231` 为无 Offering 的 Draft 增加入口；`:6498–6540` 保存回 Draft，必须重新检查；`issuerModule01.ts:408–413` 禁止已确认引用原地改写。测试“未确认 Offering 引用的权益可修正，确认快照后的权益不可覆盖”通过。`chooseCoreFile`（App.tsx:6480–6495）替换 files 数组，新文件仍为 v1；不能宣称具备完整未确认草稿旧文件归档。已发布快照另有固定副本。 |
| Record Date 快照入口 | FAIL | 新按钮调用原 `issuerModule03.ts:139–153`，按当前 registration 和 effectiveAt 筛选后复制当前 rights/tokens；没有按历史变更恢复数量。已固定副本不随当前名册变动，这是局部正确；回建历史日期并不可靠。详见 [快照审计](S06-A-RECORD-DATE-SNAPSHOT-AUDIT.md)。 |

## Spec

1. **S06A-AUD-P1-001：部分发行时超额分配本金和利息（原有核心问题，本轮发行/投后路径仍受影响）。** `issuerModule05.ts:96–106、121–131` 将整个计划金额交给 `issuerModule04.ts:57–67` 按当前快照相对比例分完；没有法定本金总量/每人上限检查。只售出 2,000/4,000 Token、持有人本金 200,000 U 时，探针实际确认并支付 400,000 U，本期利息也分配全额 4,076.712329 U。变更前后 `validateIssuerState` 均返回空错误列表。违反“所有投资者应得本金依据实际持有、不得超额偿还”的本轮要求和 PRD §9。见 [ledger-analysis.json](evidence/ledger-analysis.json) `probes.partial`。
2. **S06A-AUD-P1-002：Record Date 历史数量不能还原。** 同一历史日期回建前，当前 rights/tokens 从 200,000/2,000 变为 100,000/1,000，函数即把后者写入旧日期快照。违反“不得把当前名册简单复制后称为 Record Date 快照”。证据为 `probes.historical`；未向浏览器注入业务数据。
3. **S06A-AUD-P2-001：法定本金与募集金额仍耦合。** `issuerModule05.ts:29` 强制 `principal === tokens * price`。法定本金 400,000、4,000 Token、价格 90 的样本被拒绝生成计划。没有自动从价格填写本金，但仍错误限制两者必须相等；PRD R04 明确“认购额非法律本金”。应在 V1.1 交付前明确修正或批准受限开放范围，不能自行归入以后版本。
4. **S06A-AUD-GATE-001：完整正式页面闭环证据不成立。** 历史日志 2026-12-04T03:11:14Z 的 `frameRole`“逐期模拟剩余债权月息”，对应 `App.tsx:4254–4287` 可补建快照、创建/确认批次再支付。03:12:58Z 的名册清偿、Token 处置、最终清偿也在控制台执行（`:4578–4580`）。实际账本完成可确认；“全部业务由正式页面完成”不能确认。控制台代行业务超出本轮限定的外部结果职责。
5. 覆盖缺口：基础资产四文件来自 S03 准备；未在本轮正式新建资产重新上传。文件失败恢复、本金 Claim、Record Date 后名册变动无历史浏览器成功证据。预期年化实际为“未提供”，没有 8–10% 与合同 12% 分列的数值样本。缺值本身符合 PRD。

## Standards

1. **交付记录范围描述不准确。** 原 FIX-REPORT 的“12/12 定向页面回归”实际为 Module03 6 项、Module05 5 项、issuerPage 1 项；该 12 项没有单独运行 Claim 所在测试。全量 77 项包含联合 Claim 测试，但不能扩大那 12 项的含义。对应根 AGENTS 的实际验证与限制披露要求。
2. **历史运行来源可追溯性不足。** `s06a-test-host.mjs:11、25–27` 从兄弟 S04-A 工作树构建 bridge；浏览器日志仅记 `S06A-working-tree`，没有旧 dist 的哈希。当前审计核对 bridge 源码与依赖版本并记录当前构建哈希，不能补造历史运行的构建指纹。
3. **判断性 Duplicated Code（低优先级）**：`App.tsx:2788–2791` 与 `2835–2838` 重复快照调用、toast 和返回结构；可作为后续维护改进，本轮不为风格扩大修复。

两轴分别保留：Standards 为两项交付证据问题及一项低优先级重复；Spec 为两项 P1、价格语义问题、流程证据越界及覆盖缺口。最高安全风险为部分发行超付与历史快照失真。

## 验证说明

全量 77/77、控制台 9/9、TypeScript 和 Build 通过。独立探针是核心函数反例，不冒充浏览器验收；新 Chrome 读回及住宅冒烟 6 个观察点见 [回归报告](S06-A-REGRESSION-VERIFICATION.md)。既有满额样本的 48,000 U 利息与 400,000 U 本金真实存在于本地 Mock 账本，不能抵消上述安全缺陷。
