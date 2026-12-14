# Issuer V1.1 第一轮阶段收口与第二轮保护基线

日期：2026-12-14。[现有PR55](https://github.com/mirrorshang/rwa-saas-platform/pull/55)，分支codex/v11-issuer-post-investment-remediation，独立worktree沿用。产品负责人在本对话明确确认第一轮定向修复及后续细节补修人工验收全部通过，本次据此回填状态并阶段收口；不扩大为全部Issuer、其他历史问题或生产服务验收。

## 已验收范围

V11-018、033、034、037、038、055、066、067、068，及其第一轮关联QA-RULE-001/003；含三模块定向修复、发行详情精简及最终字体/字号/布局补修。状态为“产品负责人人工验收通过，第一轮阶段收口”。同编号的第二轮新增迁移范围另行实施，原问题、方案、实现/验证记录和历史结论全部保留。

## 固定保护基线

| 项目 | 已核对值 |
|---|---|
| 第一轮最终累计源码Commit | f39a8bef96199dfbb46db2d4c295296d6e542242 |
| 已验收候选、文档收口前远端HEAD | a03bf655168161ca684957f63959c733119a50da；本地与origin及PR55一致 |
| Issuer src tree | 03b280363019619cf4e6db84fb8ee1ff9322d731 |
| Investor portal src tree | b1c7b4ce2ec8d17c14eeae763a754ebbf00a5b66 |
| Issuer完整目录tree | a423b65e2b05e5aa47191a2713d30ee8fa26d37b |
| Investor portal完整目录tree | 10335e93cb166ee168362a38aadd3c7e2b4adc73 |
| 已验收候选Issuer CI | [49131106931 SUCCESS：全量测试、TypeScript、Build](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49131106931) |
| 已验收候选cross frontend CI | [49131106956 SUCCESS](https://github.com/mirrorshang/rwa-saas-platform/actions/runs/49131106956) |
| 本地Issuer | http://127.0.0.1:5195/issuer ，HTTP200，meta SHA与当前Git HEAD核对 |
| 本地企业V入口 | 从当前账户投资者门户的已保存网址打开；同源http://127.0.0.1:5195/v/:slug代理实际apps/investor-portal |
| V路由服务检查 | /v/round1-chengguang返回HTTP200、investor-site-app标识正确；仅检查服务路由，不重新读取/验收用户品牌数据 |

本记录提交为纯文档收口，不改变上述源码。避免自身SHA循环，本次文档最终远端HEAD及对应CI在PR55顶部和收口回复记录，本机核对清单为apps/issuer/.candidate-cache/round1-stage-closure-final-version.json。第二轮开始时应以已推送收口HEAD为Git起点，以上源码Commit/tree和已验收候选为不得丢失的源码保护锚点。

## 文档与实际页面一致性

本次只对照第一轮已验收源码、已有实际浏览器证据及负责人验收结论，未重复审计。核对后仅补充：

- 现行发行详情01～06，03关键摘要、完整资料同页抽屉，04公开预览，05唯一检查，06最终声明与数量定位；不再采用补修前七区默认铺开及05/07重复清单。
- 统一字体栈、标签10px/数值12px、摘要标题12px、16px间距、标准按钮、104×76缩略图、两列字段及底部操作对齐，作为已验收视觉。
- 房产参考月净租金/月份、图片门禁、独立收租周期，以及实际企业V网站配置与入口已与第一轮现行定义一致；字段字典和业务流程没有新增差异，不重写。
- 永久台账、PRD Delta、完整使用手册、增量操作手册、工程交接及两份历史修复报告追加最新状态/操作指引，保留全部原文。

本次变更文件仅为上述七份文档与本记录，共八份；无apps源码、测试、配置、依赖或第二轮规格修改。

## 检查与环境

已确认本轮修复提交均在PR55远端祖先链中，源码与已验收候选一致，文档差异检查通过。人工验收通过来自负责人本次明确通知；之前235项Issuer/24项V、11项补修回归及5项浏览器结果分别保留在原报告，不重新执行、不混成此次新测试。本次只核对Git、既有CI、文档链接与运行HTTP/meta。

收口开始时5195/5196无监听，按原scripts/start-post-investment-candidate.mjs隐藏恢复同一worktree的运行服务。未停止其他进程、未修改启动脚本/端口/依赖，未打开用户浏览器、读取或写入其localStorage，未重置/导入Sandbox。保留本机数据及原运行方式。

main、PR53和PR54远端保护值分别为c4ba267babda5744ff4ad04df517579e78252291、753da71a37aaec902f6be052638222c1f1bafc08、19931dd2021b00c791f2cc92adefd9f197b7c54b；不推送这些分支、不修改其他PR。PR55保持Draft/Open/Unmerged，base仍codex/v11-issuer-post-investment-audit；不合并、不转Ready、不建新开发分支。

## 第二轮隔离

[已确认第二轮规格](../../PRODUCT/V1.1-ISSUER-PROJECT-CENTERED-UI-READY-PRD.md)及台账第四～六组/最终收口记录完整保留。规格文件SHA256：8793ca434ff5e86ce7fe60eaba4c60ddc4a06483a3f0bc47ce50dc82e54f2a7f；本次未修改。第一轮人工复测前提已满足，第二轮仍待正式开发指令；不生成实施代码、不先做订单/项目运营/资金/分配改造。阶段收口完成后停止。
