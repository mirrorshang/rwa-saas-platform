# S06 三端跨平台业务闭环总报告

## 2026-12-05 最终核验更新（优先于下方历史结论）

**最终建议：PARTIAL，暂不正式关闭 S06。** 本机 V1.1 关键业务及本轮资金修复通过。尚未完成：来源损坏后投资者历史可见性恢复；两条旧单角色 SPV 样本重新合法发布；向现有 #22/#23 推送本轮成果。Git 拉取一度恢复，祖先关系已核清；后续普通推送均因网络失败，GitHub 连接器最终回读确认远端未更新。不能把本地 PASS 或本地历史对齐写成远端交付完成。

最终业务源码：

- Issuer：`95fb0ce2ee0c7beead55a1ce96d16ed0d7e384f6`，分支 `codex/s06-final-issuer-closure`，工作树 `.worktrees/s06-final-issuer-closure`。
- V、M 共用应用：`08a26590cbef9122e40f8342a77ec299284bb3af`，分支 `codex/s06-final-vm-closure`；本轮仅将本金 Claim 按钮由“领取收益”改为“领取本金”，收益按钮保留原文案。
- 本轮源码提交：Issuer `287aa82`（统一来源/比例校验）、`95fb0ce`（缺源恢复及原 Claim 状态保护）；V/M `08a2659`（本金按钮文案）。后续文档及历史对齐提交不改变这些业务源码，源码树等价证明与交付 SHA 另存证据。

`5e4cd7f2654114bca461363651be9c1014ea1f46` 真实存在，是原 S06-C 本地修复提交，祖先包含 S06/S06-A/S06-B；本轮候选继承它。其实际修改为两个业务文件、两个测试文件及 C 报告/证据，共 23 文件。原 C 只有 3 个新增安全测试；旧“修复完成”声明不能证明金额与缺史安全，原“独立审计”没有独立复核证据。

### 剩余事项与结果

| S06事项 | 端/版本 | 当前结果 | 本轮处理与证据 |
| --- | --- | --- | --- |
| S06-01 固定披露、法律主体、资产原币、合同利率与预期回报分开 | Issuer/V/M V1.1 | PASS（既定本机闭环模板） | 当前125/92测试；住宅实际页面及订单；债权固定计划/本金页面。非闭环四类模板仍仅配置披露，不推断可发行。`v11PublishedDisclosure`、`publishedDisclosure`及测试 |
| S06-02 M Listing | Issuer/M V1.1、P V1.0规则 | PASS（本机规则）；真实P NOT VERIFIED | 住宅正式Offering申请及控制台批准、本机认购；S06原待审/拒绝/暂停/历史订单证据按未改调用路径复用；当前Listing自动化通过。P没有前端，本轮未开发 |
| S06-03 账户、订单、持仓隔离与认购异常 | V/M V1.1 | PASS（已覆盖场景）；生产并发 NOT VERIFIED | S05所用VM源码与本轮初始30e3468逐文件diff为空；最终08a2659仅本金按钮文案改变，保留原PARTIAL/BLOCKED边界；本轮完成住宅V/M两笔正式订单，当前92测试包括Unknown/失败/重复守卫 |
| S06-04 住宅收益、债息、本金、Claim | Issuer/V/M V1.1 | PASS（本轮定向） | 当前住宅7断言、债权16断言；本金400000、各200000，未混入收益；来源异常拒绝新增资金操作。见下方原始证据 |
| S06-05 P1-A法律主体 | V/M V1.1 | PASS（代码）；旧2条SPV重新合法发布BLOCKED | 无SPV债权、SPV双角色及主体错配反例均在当前92测试；不改旧法律快照 |
| S06-05 P1-B假文件 | V/M V1.1 | PASS（禁止伪造）；生产原件NOT VERIFIED | 正式页只用`authorizedFile`；`legalDocs`样例函数仅测试引用，无正式`data:text/plain`下载路径 |
| S06-05 P1-C旧5项红灯 | V/M V1.1 | PASS | 四项旧文案断言，一项原S02草稿影响；按S01-A修复规格复核，当前92/92，未再次改测试制造PASS |
| C剩余资金安全漏洞 | Issuer/V/M V1.1 | PASS | 原5e4cd7f两反例都实际产生已支付；95fb0ce全部拒绝。30种类型/反例组合×6入口，另3类Unknown及缺源重载测试 |
| 原付款事实恢复 | Issuer/V/M V1.1 | PARTIAL | Issuer在缺Mint/快照/报告/计划/事件时保留原processing/Unknown/paid；来源/身份不足时V/M投影可能暂时不显示。没有恢复为新claimable；完整恢复提示仍待工程处理 |
| GitHub集成 | Issuer/V/M V1.1 | BLOCKED | 本地祖先对齐完成，普通推送网络失败，连接器回读确认远端HEAD未更新；见`github-state-after-delivery.json`、`integration-proof.json`和`git-delivery-attempts.json`。三个PR保持Draft/Open/Unmerged |
| 生产Provider | 全端 | NOT VERIFIED | 文件原件/授权服务、真实KYC/KYB、钱包签名、实收与支付、登记、链上操作、后台幂等及跨进程并发 |

初查矩阵见 [S06-REMAINING-MATRIX.md](S06-REMAINING-MATRIX.md)。上述PASS均限定已列场景，不把旧PARTIAL直接升级成全覆盖PASS。

### 修改内容与安全机制

Issuer生产文件：`holderHistory.ts`、新`distributionAmounts.ts`、新`distributionSafety.ts`、`issuerModule01.ts`、`issuerModule04.ts`、`issuerModule05.ts`、`jointTestState.ts`。测试文件：`issuerModule04.test.mjs`、`jointTestState.test.mjs`、`s06cSafety.test.mjs`。V/M仅修改`PostInvestmentPage.tsx`的本金领取按钮文案。

统一入口校验：Record Date历史重建、快照版本/来源、固定Offering/Instrument、住宅原币净额及每人比例、债权固定本金分母与利息、重复义务及付款一致性。金额使用整数微U与BigInt乘除，尾差确定性分配。缺史不再放行。处理/Unknown/已付原事实与新增付款资格分开；损坏状态不会因存在requestId而回退可领取。

入口路径：住宅`createRentBatch/confirmRentBatch`；债息/本金`createDebtInterestBatch/createDebtPrincipalBatch/confirmDebtBatch`；共用`fundClaimBatch/recordClaimRequest/recordClaimOutcome/payMockDistributionLine`；新Claim投影`jointClaimEvents`。全部使用`distributionSafetyError`。Record Date后合法转让仍不改历史分配；原部分转让本金反例测试保留。原有存储格式损坏、重复ID和通用结构守卫仍保留。

### 实际验证

| 验证 | 当前结果 | 原始证据 |
| --- | --- | --- |
| Issuer源码 | 125/125，0 fail/skip，exit0 | `evidence/final-20261205/issuer-tests.log` |
| S03控制台 | 9/9，0 fail/skip，exit0 | `console-tests.log` |
| V/M源码 | 92/92，0 fail/skip，exit0 | `vm-tests.log` |
| 双端TypeScript、双端Vite | 四命令分别exit0；V/M文案提交后再跑3命令均exit0 | `checks.json`、`checks-followup.json`及四份log；VM日志对应followup最终源码 |
| 住宅Chrome | 7/7；117条操作/采样记录；两笔正式认购后1000U各一次领取 | `residential-browser-result.json`、4张PNG；Issuer95fb、VM30e3468 |
| 债权Chrome | 16/16；两期Claim，V/M各自失败与Unknown→同请求成功；本金双方成功 | `debt-browser-result.json`、11张PNG；Issuer95fb、VM08a2659 |
| 业务安全原反例 | 原提交支付1条/反例；最终提交0条，所有入口拒绝 | `security-counterexample.json` |
| 历史12期及本金 | 12期、365天、48000U；DST1013本金400000，2×200000，剩余0 | `historical-ledger-reconciliation.json` |
| 规范/规格独立复核 | 两轴通过冻结源码；无剩余阻断Sandbox P1 | `S06-C/S06-C-INDEPENDENT-AUDIT.md` |

上表证据文件除另注均位于`docs/V1.1/S06/evidence/final-20261205/`。完整命令参数、cwd、开始结束时间与单独退出码在`checks.json`及`checks-followup.json`。`build-provenance.json`记录当前入口及实际引用产物SHA256；住宅旧VM产物来源另存`build-provenance-before-principal-label.json`。当前Issuer入口引用`index-DpdZL2m6.js`，旧产物不被当前入口引用。构建有chunk体积提示，不是编译失败。

住宅证据按VM30e3468原SHA保留，不冒充08a2659新跑；两者唯一源码差异是本金按钮条件文案，住宅`item.kind !== 'principal'`分支、Claim调用及账户/订单/支付模块均无改动，因而复用住宅证据。最终VM92/92及新债权Chrome16/16已验证08a2659。首次Issuer全量有6项fixture失败：5项住宅fixture缺完整历史来源、1项joint fixture缺已发布元数据；修补fixture恢复真实合法前置，保留原业务断言及初次失败日志`issuer-initial-failures.log`，没有放宽门禁或改断言制造PASS。

住宅页面运行异常0，Console Error **24**，失败请求22；债权页面运行异常0，Console Error **26**，失败请求24。错误分类为宿主CSP阻止Google字体以及favicon 404，两场景各记录1个HTTP404；未隐藏或删除。关键截图横向滚动宽度均不超过1440。Chrome真实版本见结果JSON。PC单视口定向验收不等于全站视觉验收。

住宅业务ID：OFF3001、HSP3001、DST1001、HOL3001/3002，DPA3001/3002各1000U。债权当前样本：DST1001/1002为两期利息（各4076.712329U，含失败未付行），DST1003为本金400000U；其Claim请求、支付ID与持有人逐项保存在结果JSON。**当前债权故意覆盖失败，不声称这次12期全部支付或已清偿处置**。完整12期已付及Token处置为独立核对的历史账本，来源及哈希明确保存，两类证据不混用。

当前本金截图：`debt-v-principal-current.png`、`debt-m-principal-current.png`、`debt-v-principal-paid.png`、`debt-m-principal-paid.png`。已实际查看截图：来源为固定债权计划与快照；各200000U；已付后剩余0U；提示付款记录不等于法律效力；无重复领取按钮。

债权浏览器前两次脚本失败分别是未勾首次建号协议、错误地按未显示的批次ID定位控制台卡片；保留`debt-browser-run1/2.json`。修正脚本后同一业务构建完成，不能把这些定位错误算成业务已通过，也没有改业务状态绕过。债权导入明确的已发布/已交付历史前置样本，再由正式页面新建计划、快照和分配；未通过JS直接写入新Claim结果。

### GitHub及原工作保护

交付前API实查：#21 `630fa4b99c6b14aca430c4d3ea7b1c19d6f94981`；#22 `47ed1aeee29ac3a42ada8109445e0100dbf00452`；#23 `3afc259be05363ae1671874a0ea14185646fb9e3`；均Draft/Open/Unmerged，具体时间见`github-state.json`。

#22分支`feat/v1.1-issuer-investment-disclosure-and-spv`的初查远端HEAD与本地旧HEAD `b5a6765…`不同，但tree均为`829976ab179425e5a6080e500f6d2656b377072b`。早期Git fetch失败；18:41后重新拉取成功，实际确认b5a6765是本轮候选祖先，远端所有文件内容已完整包含于该基线。以文件树等价证明完成仅历史对齐的本地合并`8883612b73eced2f9542358d5b4cf88b1c9cb980`，前后完整树均为`f4c17d0df9c2c3bac29c997c025a91732a42b1e6`。不是覆盖原工作树或合并PR。#23远端是08a2659的祖先，可普通快进接入。

最终普通推送均失败：Issuer为连接重置/443连接失败，V/M为Empty reply或长时间无返回。最后一次两端退出码均128，已保存完整日志；未强推或改用重写远端历史。直接API最终回读遇到限流，改用已连接GitHub插件`_fetch`成功读取三PR，确认仍为上列旧HEAD及Draft/Open/Unmerged。本地报告提交与已验证源码完整保留，远端交付仍BLOCKED。不存在“推送成功但未记录”的推断。

原S02草稿仍在`.worktrees/v11-issuer/apps/issuer/src/App.tsx`和`.worktrees/v11-vm`七文件（AccountPage、InvestorContentPage、OrdersPage、PostInvestmentPage、SubscriptionPage、investorContent、redesign）。S02/S03专用树干净；S06-A/B/C原树未改。根prototype脏文件保留；V1.0 Frozen、Website及P前端无变更。全工作树HEAD/status及差异哈希见`worktree-and-source-state.json`。

### 停止点与S07范围

已完成当前可验证的S06必要资金整改与本机关键验收；**S06仍为PARTIAL**。以下保留在V1.1/S06，不能转给S07视觉任务：

| 待办 | 负责人/处理要求 | 状态与验收条件 |
| --- | --- | --- |
| 缺源后的投资者原付款历史显示 | Issuer/V/M工程师：恢复来源或提供明确待核实记录，原request和支付事实不可丢失，不新增领取资格 | PARTIAL；Issuer事实保留与支付阻断已通过；投资者完整恢复显示尚未通过 |
| 两条旧SPV披露重新公开 | 产品/法律确认后由有权主体形成新发布版本，禁止改写旧快照 | BLOCKED；`generated/published-offerings.json`第3、4条：星河住宅持有有限公司（INS-283dab1e-4a84-4ef9-9a49-f3fd8e4d33f9-V1）与星河债权偿付有限公司（INS-da76709f-5b61-4686-a1a1-cdf361ea3977-V1），各PUB-OFF-3001、v1；旧版本继续隔离 |
| 本轮成果进入现有PR | 工程交付：网络恢复后重新核对远端HEAD，再普通快进推送两端独立提交 | BLOCKED；本地已满足祖先关系，最终远端仍未更新 |

生产Provider另列NOT VERIFIED，不作为本轮要求真实服务上线的阻断。没有发现最终已覆盖本机路径仍能产生原反例中的新增超额付款；这不等于未覆盖数据损坏/跨进程并发均已证明安全。

S07仅在产品负责人另行批准后处理PC页面视觉、间距/排版、控件一致性、信息层级与交互反馈；不承接资金安全漏洞，不做真实后端/Provider，不扩展移动端或P后台，不进入S08/S10/S11，不重写手册。本轮已停止开发，等待审核。

---

日期：2026-12-03。工作树：`codex/s06-cross-platform-closure-audit`。业务基线：Issuer `de07069376eedfdf7b7f51fcfd028ea2ff0dead9`；V/M 业务基线 `30e3468ab19a1f709dc128f2b8246dce53865a42`；S05 审计材料基线 `91b2a94d31c91561293e4cb98c91d6a509438204`。仅新增审计材料，未改业务源码、V/M、S04/S05 或 PR。

## 结论

- 住宅：Issuer → V → M Listing → V/M 认购 → Issuer 订单/持有人 → Issuer 租金分配 → V/M Claim，**PARTIAL/PASS（已完成的 Sandbox 路径）**。
- 债权：正式 Issuer 资产可创建并保存；当前独立场景未完成权益 Ready、Offering 和 V/M 认购，**BLOCKED**。原因是控制台外部扫描结果绑定准备场景原始文件，不能为新建正式资产文件返回结果；原始权益草稿一次切换模板后缺少投资者本金，正式检查拒绝。未绕过。
- 生产能力：真实 KYB/KYC、法律文件原件及签署、钱包签名、USDT 实收、链上部署、法定登记、生产支付均 **NOT VERIFIED**。

## 住宅实际证据

同源发布快照 `PUB-OFF-3001`；Issuer/ V/M 同源资产展示。V/M Listing 经过待审、拒绝、批准、暂停后状态符合规则；M 暂停隐藏新入口但历史订单保留，V 不受 M 暂停影响。V Alice 与 M Carol 通过正式账户/KYC 页创建订单，各 100 Token×10 U；控制台仅返回付款、配售、登记、交付外部结果。Issuer 对账显示 `ORD-3001/3002`、`HOL-3001/3002`，各 100 法定权益及 Token。住宅租金批次 `HSP-3001`、分配批次 `DST-1001`，Alice/Carol 各领取 1,000 U；Alice 原 Claim `0d687dad-136a-4fec-a3a6-a1409ae06f50` 经同一请求先 Unknown 后成功，Carol 请求 `03b3f3e7-93fb-4e5e-a9f5-dc8148920284` 成功。

## 证据与限制

浏览器驱动：`evidence/S06/combined-browser.cjs`；住宅日志：`combined-session.json`；债权补验日志：`debt-session.json`。Chrome 158 headless、独立 Profile、住宅端口 57638、债权端口 59327/63136。业务 JS 错误未发现；日志中的 Google Fonts CSP 和早期宿主静态资源 404 为测试宿主噪声，已单独保留。截图编号见 `evidence/S06/`。

S06 总体结论：**PARTIAL，等待产品负责人审核；不进入 S07。**
