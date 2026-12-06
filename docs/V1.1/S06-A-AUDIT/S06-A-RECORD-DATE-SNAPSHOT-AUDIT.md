# S06-A Record Date 快照审计

结论：**FAIL（历史日期回建可靠性）；PASS（已固定副本、唯一性与来源标识）**。

## 正确的已实现部分

- `issuerModule05.ts:48–49`：利息 Record Date 为该期应付日前一天，本金采用 maturityDate。实际 12 个利息日期及本金 2027-12-01 详见 [账本审计](S06-A-DEBT-LEDGER-AUDIT.md)。
- `issuerModule03.ts:139–153`：要求已确认 Offering，按 Offering+Record Date 拒绝重复创建；快照记录 id、offeringId、instrumentVersion、recordDate、createdAt、environment 和逐人 orderId/investorId/rights/tokens。
- `.map()` 构造独立 lines，故快照已固定后当前 Holder 数量变化不会修改旧副本。原自动化“Record Date 固定快照且本地旧版本安全补齐新集合”及独立探针已验证。
- `issuerModule05.ts:60–64、96–107、121–149` 在创建/确认批次时引用固定快照；`issuerModule04.ts:133–145` 的 Claim 使用批次与快照明细，不以实时 Token 余额重新计算。
- 当前样本 13 个快照：HSP-3001～3013；其中本金是 HSP-3003，后续利息快照从 HSP-3004 继续。每个原样本快照两人各 200,000 法定权益、2,000 Token，未发现重复 Offering/日期。

## S06A-AUD-P1-002：回建历史快照复制当前数量

`issuerModule03.ts:146–148` 实际筛选条件是当前 `registration === 登记有效`、Sandbox、`effectiveAt <= recordDate`，随后复制**当前** rights 和 tokens。没有权益增减/注销/转让/Token 交付事件的有效时间区间，也没有权威历史名册引用。`effectiveAt` 仅证明首次生效不晚于日期，不能证明该日数量。

独立核心探针见 [ledger-analysis.json](evidence/ledger-analysis.json) `probes.historical`：同一 HOL-3001、相同 effectiveAt、相同 Record Date 2026-12-31，当前数量从 200,000/2,000 改为 100,000/1,000 后回建旧日期，旧日期结果即变为 100,000/1,000。这是内存反例，不是浏览器业务注入，不冒充原始名册发生过该变化。

此外，`deliverMockTokens`（issuerModule03.ts:114–135）可在登记之后更新当前 holder.tokens。若 Record Date 后才交付，再回建早于交付日的快照，该函数仍会复制交付后的 tokens。独立原生函数探针进一步复现：2026-12-20 registerMockHolder、2027-01-02 deliverMockTokens（changed=true），回建2026-12-31得到2,000 Token，而交付前同一Record Date为0；见 probes.historical.nativeTokenDelivery。这一原生状态变化不要求先开发二级转让功能。

新入口 `App.tsx:2813、2835–2839` 只用 Sandbox 日期控制按钮可点，未补历史重建能力。因此它使原仅演示控制区的历史局限可从正式页触发；“复用旧函数”不足以证明符合本轮需求。

## 样本能证明什么

`HSP-3001` createdAt=2026-12-04T02:43:25.050Z，Record Date=2026-12-31；业务日期由 Sandbox 推进。未来业务日期和系统时钟属于测试模拟，不能写成现实名册核验。原样本两人一直满额、不发生中途数量变化，因此每期快照数值一致并不验证历史还原。

S06A-18 及日志证明正式入口存在并能生成 HSP；原“固定持有人快照”控制台步骤也存在。新增 Chrome `AUD-03-holder-history` 证明清偿后 Holder 记录仍在；底层 `retained-ledger.json` 证明旧快照数量未随归零改变。这些属于已固定副本保护，均不能弥补首次回建历史日期错误。

## 交付建议

V1.1 关闭前应有权威的按日有效名册/事件依据，或明确阻断无法可靠回溯的 Record Date 并要求可审计来源。采用哪种实现须沿现行产品规则决定；本审计不修改规则或源码。不能把历史正确性作为 V1.5 纯体验项延期。已有快照和历史批次应保留，不应通过重置样本消除反例。
