# Issuer 1.1.0 最终前端发布与工程索引

2026-12-14；产品版本1.1，发布标识1.1.0；负责人已暂定人工验收通过，授权按G01～G08收口。本文在正式交付提交前形成，实际最终SHA/PR/CI/标签/组织回执由发布PR、Release或仓库外本地报告记录，避免自引用提交和冻结后改main。

## 正式资料

- [唯一正式PRD](../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)：完整导航/字段/状态/交互/权限/来源/公式/空异常及边界。
- [使用手册](../V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md)；[工程交接](../V1.1/S08/engineering/ENGINEERING-HANDOVER.md)。
- [字段字典](../V1.1/S08/engineering/DATA-DICTIONARY.md)；[业务状态机](../V1.1/S08/engineering/BUSINESS-STATE-MACHINES.md)；[显示/状态/时间规范](../PRODUCT/V1.1-ISSUER-FINAL-DISPLAY-SPEC.md)。
- [接口设计约束](../V1.1/S08/engineering/API-AND-DATA-CONTRACT.md)；[联合流程](../PRODUCT/V1.1-JOINT-BUSINESS-FLOW.md)；[启动及退出](ENGINEERING-QUICKSTART.md)。
- [永久问题台账](../BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md)；[V1.5](../ROADMAP/V1.5/README.md)；[V2.0](../ROADMAP/V2.0/README.md)。

## 版本与范围

源main核验为c4ba267babda5744ff4ad04df517579e78252291；已验收累计候选6d757044d585d2aae0aea7869ddc4b6caf60645a（PR55），业务源码dc8173a46ae6f7bf9e7a6828a17ecf9fc47ccc89；main是候选祖先。独立发布分支codex/release-issuer-v1.1.0。原D盘工作区脏修改、旧Sandbox及原5195候选服务均保留。

本轮在候选上整合正式PRD、更新既有手册/工程规范/台账和索引；包号1.0.0→1.1.0，浏览器title与顶栏显示Issuer 1.1，其余业务源码保持验收候选。V/M和Website树本轮不改；累计候选内既有Website改动为批准的U→USDT单位显示，V/M为单位显示、图片/披露、Issuer受控门户及必要场景隔离兼容，保留既有成果，非新一轮开发验收。工作流均为测试/构建，无部署任务。

## 本轮实际验证

| 检查 | 实际结果 |
| --- | --- |
| Issuer全量 | 288/288 PASS，0失败/0skip |
| 关联V/M五组保护测试 | 58/58 PASS，0失败/0skip |
| Issuer TypeScript / Vite Build | PASS；已有大chunk提示保留 |
| V/M TypeScript / Vite Build | PASS |
| 干净候选启动 | 5205/5206隔离端口运行；实际浏览器加载正常/异常/空态与退出，title/顶栏1.1 |
| 正常演示观察 | 19项目、299700USDT实际到账、33有效持有人、16待办；为虚构场景值 |
| 空态观察 | 0项目/到账/持有人/待办及具体空态；异常展示来源冲突/原支付待核实 |
| 原业务保护 | apps树与dc8173a4相同，除package版本、index title及App顶栏纯文本；不重跑全部历史视觉审计 |
| 历史安全扫描 | 候选241可达提交、3801对象、2339blob/1728文本；无敏感文件名/异常>10MiB文件/LFS指针，未发现真实凭据；一例转义JSON URL模式误报已人工解析排除 |

[本轮真实日志/构建/场景及安全摘要](../V1.1/FRONTEND-REMEDIATION/ISSUER-V1.1.0-RELEASE-EVIDENCE/)。本轮及原最终证据两份Build日志仅规范化行尾空白，原始日志保留仓库外本地及原提交历史。自动模式扫描不代替生产安全审计；正式历史证据中已标注的虚构企业/测试身份保留。适用GitHub CI须在正式PR最新head及合并main另核成功，不能用旧候选CI替代。

本轮37个文件首轮链接检查：新增/既有失效相对链接均0，git diff --check通过，无冲突标记。完整变更文件清单及检查JSON在上述证据目录。累计官网差异仅USDT单位文案及删除旧“1U=1USDT”冗余说明（2b7d1f21），无新业务逻辑。

## 累计PR及分叉治理

以下由本机实际Git graph/merge-base/log/完整文件diff核对，非依赖GitHub compare分页。PR40～43、45～55和PR56均在候选祖先；PR44有7个非祖先提交，git cherry为+，不冒称补丁完全等价。

PR44的V11-017映射、018图片、019生命周期/020容量在PR46及后续候选有后续实现与实际测试保护（assetLifecycle、instrumentLifecycle、instrumentCapacityView、v11Instrument、v11PublishedDisclosure）。原PR44的V/M图片分支用assetImages，现行使用受控siteImages/固定公开投影；不直接拼入旧分支，保留原报告和提交。其未验证跨端/历史组合维持PARTIAL，不为关闭PR重引废弃实现。

| PR | head SHA | Git证据及处置 |
| --- | --- | --- |
| [#40](https://github.com/mirrorshang/rwa-saas-platform/pull/40) | ab0aa0c4de6d16d95cd6485a58c83ca522e6d2eb | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#41](https://github.com/mirrorshang/rwa-saas-platform/pull/41) | fc8149187e3e4d16b5039ac2c2577a06c7b06cca | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#42](https://github.com/mirrorshang/rwa-saas-platform/pull/42) | 41294709432e3dbe5d1717c19bf3cb2a0063a3aa | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#43](https://github.com/mirrorshang/rwa-saas-platform/pull/43) | 4b7ddd19a944f9fc02d0b1dcd6cf52762c0053f6 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#44](https://github.com/mirrorshang/rwa-saas-platform/pull/44) | 00d822edcf1f4296afe8db5b75b570b912246179 | 非祖先；7个独立提交，保留Draft/Open分叉，不合并、不关闭 |
| [#45](https://github.com/mirrorshang/rwa-saas-platform/pull/45) | 800f1cf01374f8489232f8c860c8ceaebbb37ee1 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#46](https://github.com/mirrorshang/rwa-saas-platform/pull/46) | ca241cb1d829b98e5be041f251612bf448b93689 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#47](https://github.com/mirrorshang/rwa-saas-platform/pull/47) | c3dd4768f8355f0144e4b960f2c92cb33af8cfa8 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#48](https://github.com/mirrorshang/rwa-saas-platform/pull/48) | c47face8bea0e9be3cc808e8f03e0c799d554415 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#49](https://github.com/mirrorshang/rwa-saas-platform/pull/49) | 025510bb2bd0329639abc095c922df9d46af5643 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#50](https://github.com/mirrorshang/rwa-saas-platform/pull/50) | bb479a579aea531de84032019ea61de6a3149bf9 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#51](https://github.com/mirrorshang/rwa-saas-platform/pull/51) | 672488d37f6d88e68aa789c7ddc222046175c566 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#52](https://github.com/mirrorshang/rwa-saas-platform/pull/52) | 6c618de0271f83df9d7c51a10efb6aae95fba24e | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#53](https://github.com/mirrorshang/rwa-saas-platform/pull/53) | 753da71a37aaec902f6be052638222c1f1bafc08 | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#54](https://github.com/mirrorshang/rwa-saas-platform/pull/54) | 19931dd2021b00c791f2cc92adefd9f197b7c54b | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#55](https://github.com/mirrorshang/rwa-saas-platform/pull/55) | 6d757044d585d2aae0aea7869ddc4b6caf60645a | 候选祖先（merge-base --is-ancestor=0）；最终main合并后核对平台状态，仍Open则标superseded关闭，保留分支 |
| [#56](https://github.com/mirrorshang/rwa-saas-platform/pull/56) | 7217add1d6c3e2b5a208f77f8cc384f934e37cd6 | 真实merged:true，已在候选祖先；不重复合并 |


## 文档差异及保留事项

1. 历史V1.0无Project、直接股权WIP、旧结算申请、Token三类展示、固定假存续百分比等描述已被批准候选替代；保留原文件，在现行入口明确优先关系。本轮不回写Frozen文件。
2. 多阶段文档中的“未授权/待实施/待最终人工验收/不合并main”属于当时记录；本次负责人明确授权及台账首节更新当前状态，旧证据不删。
3. 已批准计划并不代表生产后台任务/通知存在；普通股无决议不得造股息，企业操作完成不代表投资者实付/本金清偿。真实未实现需求不通过改文档冒充完成。
4. 字段和导航以当前源码为准：资金管理→收款记录/退款与异常；分配列表六列为发行项目、类型、期间/日期、应分金额、企业处理状态、操作，已付/未付在详情。

## 组织交付阻断及安全流程

本机Git身份mirrorshang可读写目标RWA-X/rwa-v2（private）；目标main原SHA为361316b6a1b920e6a1fda8abc0e8981ca7fe1144。源与目标共同祖先6e8113a924d8d74b4bbbe3f08d6be5f2ff434abf，目标独有4提交：2bb8cbbf、a598863f、eb18b2fc、361316b6，新增根pnpm-workspace.yaml/pnpm-lock.yaml。目标非源祖先，不可直接更新/覆盖main。

按G07保留目标main及独立成果，源main完成后可向目标推独立delivery/issuer-v1.1.0并创建main审查PR，明确BLOCKED/PARTIAL；未经另行批准不合并目标独立成果，不改变个人main强求一致。目标metadata protected=false；保护API404、rules API403（计划不支持），不声称完整读取全部管理权限。已读取目标现有工作流，仅Issuer检查，无生产部署；源新增工作流同样只测试构建。同步前再次核对工作流/目标HEAD。

冻结只为个人main全部门禁通过后的annotated issuer-v1.1.0，现有同名异指向必须停止。组织main不一致时不声称双仓库100%，标签同步须保持同一对象且不得覆盖冲突；保留源origin，不复制部署设置/secrets/全部分支/全部标签。

## 排除、延期及停止

唯一最终人工验收对象Issuer 1.1前端。Website/V/M/P保留已有成果；跨端全局/低频历史未覆盖仍PARTIAL，V1.5/V2.0仅需求池。真实KYC/KYB、法定登记、生产合约/RPC/Signer/监听、USDT/Claim、真实共享资金隔离、后台调度/通知、下架审批均NOT VERIFIED。真实后端/链/部署/安全交工程师另行实施。

个人main/CI/标签实际验证通过后冻结；组织有独立历史则只做安全交付和审查，记录阻断后停止开发，不自动融合组织成果。
