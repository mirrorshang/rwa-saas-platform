# G02 全仓库治理状态报告

> **2026-12-09 G02-FINAL 更新：以下原报告正文是清理前的阶段快照，所列 Open PR、文件数量与目录位置不再代表当前状态。** 当前治理提交通过 [PR #35](https://github.com/mirrorshang/rwa-saas-platform/pull/35) 提交。该 PR 基于 `53a0c607280af33b249e62779ed71874aad9e754`，先删除 1,145 个未被现有 Markdown 引用的历史证据和临时产物，再迁移 17 份正式文档并保留旧路径跳转。PR #2/#4/#7/#11 的有价值独有内容归入 `docs/ARCHIVE/`；PR #18 仅有旧 UX 审计与截图，不作为正式代码或产品规则。三端源码与 `docs/ENGINEERING-HANDOVER/` 未改动；本轮未运行 Build、单测或浏览器验收。全体 `docs/` Markdown 相对链接检查为 0 个断链。最终 PR、分支状态及 main HEAD 以本轮合并后的 GitHub 状态为准。

> **主线整合已完成，后续治理仍在进行（2026-12-09）。** PR #30 已将 V1.1 三端统一演示候选及必要文档合入 `main`。本报告记录合并后的核验结果；业务人工验收、部分旧 PR 和历史文件归档仍待完成。

## 正式基线与代码

- GitHub 默认分支 `main` 已通过 [PR #30](https://github.com/mirrorshang/rwa-saas-platform/pull/30) 合并，基线合并提交：`15bc2af4faae1e7bb382f5b03868a5ce7ba763bc`，父提交为原 `main` `f8d65ef52576ebb2b0a9bd38e829a7ecabc3a81f` 与治理分支 `d6ebdd4a3962b31636d7b1835e8d2cc55eefbb5f`。PR #31 的后续文档修正已合并，提交 `9b372f2489ba653f00334e44a7680eec89dd6034`；PR #32 的治理风险更新也已合并，提交 `a267821ea030add16a23f540efc1f7faea2f6a0f`。本报告收尾更新前远端 `main` 指向后者。
- `handover-v1.1-20261206` 解引用为 `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8`，是候选基线祖先。该 Tag 保留。
- 三端统一演示基线来自 PR #27，包含 `apps/website`、`apps/issuer`、共用 V/M 路由的 `apps/investor-portal`。P 端仅有 `docs/PLATFORM-ADMIN` 产品设计。直接股权 WIP 提交 `02540854e8567dd96a754f00f1f16a1e70e58677` 不在该三端统一演示基线的祖先链中。
- 本轮未运行新的业务 Build、单测、浏览器验收；PR #27 的人工验收仍待完成。

## 文档选择性整合

| 来源 | 已纳入 main 的内容 |
|---|---|
| PR #25 | Issuer/V/M 完整使用手册、索引、仓库分类 CSV 与盘点、相应入口 |
| PR #26 | P 端兼容性正式 DEC、UI-Ready PRD 与索引；PRODUCT_DESIGN_ONLY |
| PR #28 | `docs/V1.1/V1.1-MANUAL-TEST-ISSUE-REGISTER.md` 永久滚动台账；`docs/BUG-TRACKING/README.md` 只作入口 |
| PR #29 | 直接股权范围 DEC、UI-Ready PRD，SPV V1.5 范围和 S10 索引；无股权 WIP 代码 |
| G02 | `docs/ROADMAP/README.md` 只导航，不复制需求 |

PR #26/#29 的八个来源文件在 `main` 中与 GitHub 源文件 Git blob SHA 完全一致；PR #25 的七份新增清理台账与三端手册也逐份一致。三端手册在 `docs/V1.1/S08/`；S08 服务端文档在 `docs/V1.1/S08/engineering/`；S11 统一交接在 `docs/ENGINEERING-HANDOVER/`。

## 未来版本及历史依据

- V1.5 四份原件完整保留：`docs/V1.5/README.md`、`V1.5-REMAINING-SCOPE-PRD.md`、`V1.0-V1.1-V1.5-REQUIREMENT-RECONCILIATION.md`、`V1.5-REQUIREMENTS-AND-ACCEPTANCE.md`。SPV 股权 EQ-SPV-01 属 V1.5。
- `docs/V2/V2-UNIFIED-REQUIREMENTS-POOL.md` 的原始 47 项仍分配 V2.0 22、V3.0 20、TBD 5；未重分配 ID。
- `docs/S10/` 十份规划文件保留。V1.0 冻结资料、193 项需求主表及 S06/S07 证据在 `main` 中；DEC-017 与历史 SCOPE 不在 `main` 文件树内，原件保留于远端 `archive/docs-before-final-handover-20261116` @ `ae9762cf48f5130846f57edc6b64e3e4416ad271`，从 [ROADMAP 入口](../ROADMAP/README.md)可直接访问。未移动或改写历史原件。

## 成果保全与安全阻断

| 成果 | 原始 SHA / 工作区 | GitHub 状态 |
|---|---|---|
| 直接普通股 WIP | `02540854e8567dd96a754f00f1f16a1e70e58677` | `backup/wip-v1.1-direct-equity-20261208`，远端同 SHA |
| SPV 股权 WIP | `84840c714b90af5a1a9ad4a63fe6293016550dc3` | `backup/wip-v1.5-spv-equity-20261208`，远端同 SHA |
| S04 Issuer | `3be5f0e3602c3aafeb5b62160338dbc1a26418d0`，29 文件，工作树干净；18 张图片为两套相同的 9 张虚构测试截图，均人工查看 | `backup/s04-issuer-audit-20261209`，远端同 SHA |
| S05 V/M | 原本地 HEAD `91b2a94d31c91561293e4cb98c91d6a509438204`，8 个独有提交；用户决定公开备份排除 194 张截图 | `backup/s05-vm-audit-text-only-20261209` @ `adb29b9504ee64a2f2583dda48edca82dcb502da`；9 报告、2 JSON、2 脚本和说明已保全，原带图历史仅本地 |
| Issuer R2 | 原本地 HEAD `39e200c7df40647eed66eb579b4cc7e164e28acd`，3 个独有提交；另有 6 修改、454 未跟踪；11 个源码修改另存本地 `0d58484` | `backup/issuer-r2-source-only-20261209` @ `03bfe56c0b9e2010f45f195c56ee0825553b37ef`；22 个源码和说明已保全，原图片/evidence 仅本地 |
| S06B | 原工作树 `984af912d304be5e38724a3e17bbf5c21b3a9bd2` 上 21 个未跟踪文件，其中 17 个内容独有；逐个哈希比对并另存 `4b6cfda75b7885c3307d90cad3d9a3cb2a284430` | `backup/s06b-final-audit-20261209`，远端同 SHA |
| S01A V/M | 原工作树 `3757deed239a75383d1606cf88ede342b92ee1f2` 上 2 个未跟踪文件；逐个哈希比对并另存 `fa7f082382780ec6e2c8a02658395fb921e36d42` | `backup/s01a-vm-evidence-20261209`，远端同 SHA |

S04 完成全部唯一图片人工核验后，原命令复审获准。S05 原完整提交推送被自动安全审核拒绝；根据产品负责人最新决定，新公开备份从原提交前的远端基线建立，新增 Git 对象中没有图片，原八个提交不在祖先链中；再次核对的 194 张 S05 新截图在公开文字备份和 PR #30 文件树中均无同路径文件，原带图 HEAD 也不在两者祖先链中。R2 同样只公开无图源码快照。两个原工作树及原提交历史保持原状；其余视觉证据仅本地，不应宣称得到远端完整保全。

## PR、分支、文件处置

PR #30、#31、#32 均已合并。逐项用 GitHub compare 验证 #16、#17、#20～#24、#27 的 HEAD 均是现行 `main` 的祖先（behind 0）；这八个重复 PR 已注明“经 PR #30 吸收”后关闭，其中 #27 的备注明确保留“人工产品验收未完成”。#25、#26、#29 的关键文档已按 Git blob 或完整文件内容核实进入 `main`，也已注明后关闭。PR #28 的永久 BUG 台账文件与源 PR Git blob 一致；原 README 中关于人工测试问题先统一登记、测试结束后集中整改的流程说明已由 PR #31 补入 `main`，因此 #28 也已注明后关闭。这批共关闭 12 个重复 PR，未删除源分支或 Git 历史。

#3、#5、#6、#8 的 HEAD 已验证为 `archive/docs-before-final-handover-20261116` @ `ae9762cf48f5130846f57edc6b64e3e4416ad271` 的祖先或相同提交；这四个历史 PR 已注明归档来源后关闭。#9 的旧 V1.5 Issuer 详细 PRD 有现行 V1.5 README 直达链接；其整支合并会删除必须保留的原 V1.5 需求与验收清单，因此已注明“仅保留历史来源”后关闭。累计关闭 17 个旧 PR，未删除任何源分支或历史。

远端仍有 7 个 Open PR：#2 竞品研究及截图、#4 与现存归档 DEC 内容不同的早期决策、#7 独有 C08 文档、#11 含版本决策及较大 OpenAPI/PRD 差异、#15 债权守卫与 CI、#18 V/M UX 证据、#19 投后安全代码及截图。其源分支仍在远端；#11 的版本决策与 #9 的旧 PRD 已在正式文档入口链接固定来源。上述 PR 不因文件名相同或远端可见就视为业务等价，待进一步核定。归档/删除分支 0；删除文件 0、移动归档文件 0。PR #30 基线文件树含 2244 个文件，相对三端候选基线新增 15、修改 11 个文档文件；PR #31 仅修改 6 份 Markdown，PR #32 仅修改本报告，均未改业务源码。

## 远端核验与剩余事项

已在 GitHub 重新核验 `main` 合并提交的两个父提交、三端应用目录、V1.5 四份原件、V2 原始需求池、S10 十份文件、ROADMAP、BUG 台账、三端手册、P 端产品文档及工程交接入口；远端文件树 2244 项，未截断。交接 Tag 保留并解引用到 `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8`。两个股权备份及 S04、S05 文字版、S06B、S01A、Issuer R2 源码版备份远端 HEAD 均再次核实未变。此前对新增/修改 Markdown 的 337 个相对链接进行了路径检查，未发现断链；本轮未运行新的业务 Build、单测或浏览器验收。

分类台账中 ARCHIVE 1305、KEEP 604、REVIEW 311；ARCHIVE 中 1123 项位于 `docs/V1.1/`。只按 Markdown 相对链接核查，已有 43 份文档对 144 个拟归档文件产生 238 处引用。因此未批量移动或删除，后续须先核查链接闭包与归档副本。#2、#4、#7、#11、#15、#18、#19 的独有历史成果仍待逐项决策。PR #27 的完整人工产品验收未完成，正式主线入库不能视作业务验收通过。#15 的旧“未全额认购即阻断批次”实现，与 `main` 中 `debtEntitlements.ts` 按实际权利量分配的策略不同；当前仅确认差异，需按冻结产品规则判定是否属于有意替代。#18/#19 的图片和投后代码不得在未核验前直接整合。S05/R2 的原带图历史仍仅本地；如需完整异地保全，须使用经过批准的非公开目的地。

## 待产品负责人决策

1. 确认 #15 债权部分发行策略：采用旧版全额认购阻断，还是当前按实际持有权益分配；同时决定独有 CI 文件是否纳入正式主线。未作决定前保留 PR #15。
2. #18/#19 的历史审计图片和投后安全差异需决定公开保全范围；当前远端 PR 分支保留，不向 `main` 重复引入图片。
3. #2/#4/#7 的早期研究和产品文档保留于远端分支；#11 的版本决策已固定链接但 OpenAPI 与 PRD 仍有独有差异。是否归档或整合须先核对现行冻结需求及敏感证据。
4. 1305 个拟归档文件需完成链接闭包与归档副本核验；至少 144 个仍被现行 Markdown 引用，不能直接删除。`REVIEW` 311 项继续保留。
