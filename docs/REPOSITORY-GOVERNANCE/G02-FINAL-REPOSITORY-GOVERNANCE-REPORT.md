# G02 全仓库治理状态报告

> **未完成，未进入 main（2026-12-09）。** 本报告位于治理候选分支 `codex/g02-v11-governance-20261209`，记录可审阅的整合内容与远端阻断。不能据此宣称 main 已治理完成或业务验收通过。

## 正式基线与代码

- GitHub 默认分支 `main` 当前远端 HEAD：`f8d65ef52576ebb2b0a9bd38e829a7ecabc3a81f`；与 V1.1 候选 `0c3112f302259f8497a7c40df06ad4de0fb78809` 的提交差距为 0/306，main 无独有提交。
- `handover-v1.1-20261206` 解引用为 `21ee5ce493c97e2a1a9bf6b687316cf5569b0db8`，是候选基线祖先。该 Tag 保留。
- 候选基线来自 PR #27，包含 `apps/website`、`apps/issuer`、共用 V/M 路由的 `apps/investor-portal`。P 端仅有 `docs/PLATFORM-ADMIN` 产品设计。直接股权 WIP 提交 `02540854e8567dd96a754f00f1f16a1e70e58677` 不是候选基线祖先。
- 本轮未运行新的业务 Build、单测、浏览器验收；PR #27 的人工验收仍待完成。

## 文档选择性整合

| 来源 | 本地候选内容 |
|---|---|
| PR #25 | Issuer/V/M 完整使用手册、索引、仓库分类 CSV 与盘点、相应入口 |
| PR #26 | P 端兼容性正式 DEC、UI-Ready PRD 与索引；PRODUCT_DESIGN_ONLY |
| PR #28 | `docs/V1.1/V1.1-MANUAL-TEST-ISSUE-REGISTER.md` 永久滚动台账；`docs/BUG-TRACKING/README.md` 只作入口 |
| PR #29 | 直接股权范围 DEC、UI-Ready PRD，SPV V1.5 范围和 S10 索引；无股权 WIP 代码 |
| G02 | `docs/ROADMAP/README.md` 只导航，不复制需求 |

PR #26/#29 的八个来源文件本地 Git blob SHA 与 GitHub 源文件完全一致。三端手册在 `docs/V1.1/S08/`；S08 服务端文档在 `docs/V1.1/S08/engineering/`；S11 统一交接在 `docs/ENGINEERING-HANDOVER/`。

## 未来版本及历史依据

- V1.5 四份原件完整保留：`docs/V1.5/README.md`、`V1.5-REMAINING-SCOPE-PRD.md`、`V1.0-V1.1-V1.5-REQUIREMENT-RECONCILIATION.md`、`V1.5-REQUIREMENTS-AND-ACCEPTANCE.md`。SPV 股权 EQ-SPV-01 属 V1.5。
- `docs/V2/V2-UNIFIED-REQUIREMENTS-POOL.md` 的原始 47 项仍分配 V2.0 22、V3.0 20、TBD 5；未重分配 ID。
- `docs/S10/` 十份规划文件保留。V1.0 冻结资料、193 项需求主表及 S06/S07 证据在候选基线中；DEC-017 与历史 SCOPE 不在候选树内，原件保留于远端 `archive/docs-before-final-handover-20261116` @ `ae9762cf48f5130846f57edc6b64e3e4416ad271`，从 [ROADMAP 入口](../ROADMAP/README.md)可直接访问。未移动或改写历史原件。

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

远端现有 25 个 Open PR。治理候选已通过 [PR #30](https://github.com/mirrorshang/rwa-saas-platform/pull/30) 提交到 `main` 审阅；2026-12-09 已从 Draft 转为待审查，尚未合并；该 PR 因 main 仍停在旧基线，显示 309 个提交、2242 个变动文件，须整体验证后才能合并。PR #25～#29 仍为 Open/Draft，原目标均是 `release/v1.1-engineering-handover-20261206`。PR #21～#24 的 HEAD 是候选基线祖先；PR #8 的 HEAD 不是，必须继续保留并核查。逐项核对 PR HEAD 后，#16、#17、#20～#24、#27 共 8 个已在候选分支祖先链中；#25、#26、#28、#29 共 4 个已选择性整合必要文档，但原 PR 提交本身不是候选祖先；#2～#9、#11、#15、#18、#19 共 12 个不在候选祖先链中，必须保留并核查独有成果；#30 为当前治理候选。此分类只证明提交祖先关系，不等同于业务内容完整等价，也不能据此直接关闭 PR。本轮合并 0、关闭 0、创建 1；归档/删除分支 0；删除文件 0、移动归档文件 0。候选基线 2229 个跟踪文件；本地治理整合修改 11、增加 15，候选总数 2244。主工作区浏览器用户数据与临时文件未上传。

## 本地验证与远端未完成项

本地核对了 Tag 祖先关系、main 无独有提交、三端目录、V1.5/V2/S10 原件与来源文档 SHA。新增/修改 Markdown 的 337 个相对链接执行了路径检查，未发现断链。分类台账中 ARCHIVE 1305、KEEP 604、REVIEW 311；ARCHIVE 中 1123 项位于 `docs/V1.1/`。只按当前 Markdown 相对链接核查，发现 43 份文档对 144 个拟归档文件有 238 处引用，因此批量移动或删除前需核查链接闭包与归档副本。本轮没有业务测试或浏览器复测。

**GitHub 最终核验未通过：**main 仍是旧 HEAD；G02 候选分支已远端核验，PR #30 已转为待审查；自动安全审核拒绝此次合并，理由是先前禁止合并指令与 G02 授权的关系未能在审核上下文中确认，当前需要产品负责人明确批准具体合并操作；ROADMAP、BUG 入口及所选 PR 文档尚未进入远端 main。完成 PR 审核、main 更新后，必须重新读取远端 main、文件、备份 SHA、PR 状态、Tag，并更新本报告的最终 HEAD、处置数量与风险。S05/R2 的原带图历史保留在本地，若需完整异地保全应使用经过批准的非公开目的地。
