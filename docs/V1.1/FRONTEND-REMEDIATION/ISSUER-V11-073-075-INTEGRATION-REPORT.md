# V11-073／074／075 专项集成报告

日期：2026-12-14。范围：已验收候选集成、必要冲突修复及现行文档收口。暂未更新 PR55 远程；CI／合并／最终服务发布状态将在本报告末尾追加实际回执。

## 1. 授权与原候选

本节记录 2026-12-14 总控明确授权的 V11-073／074／075 集成，优先于下文对应专项“待实施／待复测／待授权”及旧三合约分区描述；历史原文、第一次 Token 人工验收未通过及原证据保留。产品负责人对两个原候选的结论为“暂定人工验收通过”，不等同于生产验证或所有历史组合通过。原候选：V11-073 源码 `0e3b54a1a20a3b2f1c0262fa43b0d67056d8c750`、文档 HEAD `9db309e1282bd81eb5d12c2cd5396acb880f4cc2`；V11-074／075 源码 `18df43cbcefcef745c19922c23d2c9aa6a217eea`、文档 HEAD `7217add1d6c3e2b5a208f77f8cc384f934e37cd6`。

| 候选 | 业务源码 | 原文档最终 HEAD | 原 PR |
| --- | --- | --- | --- |
| Token 第二轮 | 0e3b54a1a20a3b2f1c0262fa43b0d67056d8c750 | 9db309e1282bd81eb5d12c2cd5396acb880f4cc2 | PR55 |
| 投后专项 | 18df43cbcefcef745c19922c23d2c9aa6a217eea | 7217add1d6c3e2b5a208f77f8cc384f934e37cd6 | PR56 |

前者原主体提交 fd9298e4；后者 cbd47d75／01885d71／272e6a6f／18df43cb，文档主体60138e0f及证据补录d032cd56／7217add1均保留。原工作区 clean，未操作 D: 主工作区已有修改；新集成位于独立 codex/v11-073-075-integration worktree。未覆盖任何源文件来选择一方，保留真实双亲合并。

## 2. 冲突及必要修复

实际 Git 冲突仅 App.tsx，四处逐块解决：双方导入、初始状态、持久化、副本入口。保留全部 Token 第二轮 UI／Query／历史证据与投后四 TAB／双视图／新批次详情。Token 用独立会话内存状态，跳过持久化；投后仅显式 piScenario 激活，站内链接保留参数，优先响应明确入口并提供退出。避免统一主机把任意 Token／原账户页面自动启动成投后演示。投后业务日期、Issuer、联测和站点自动同步使用同一 rwa-pi-final-v2:<mode>: 前缀；Token 模式不写原存储。

统一服务沿用 start-post-investment-candidate.mjs 原5195/5196双端服务与投资者门户代理，仅增加显式投后演示能力标记；不丢弃原 /v 与 /investor-app 入口。

新 DistributionBatchDetail 补回按原 sourceRefs／distributionPayments 找到的 Token 交易入口，原 Token 详情反查原批次。未修改 Token 查询／去重／历史权利算法；未改真实支付、法律计算、登记或 Claim 算法。

保留检查 PASS：TokenEvidenceViews／TokenManagement／TokenReference／tokenDemoData／tokenManagementQuery及测试与0e3b54a1一致；jointTestState升级批次显式 Claim gate、issuerModule04与18df43cb一致。固定快照、不推断历史合同、零收益不创支付、原本金实付与登记／Token处置门禁、共享股息唯一批次及同Hash事件去重保留。原证据目录完整承接。

## 3. 实际验证

| 检查 | 实际结果 | 证据 |
| --- | --- | --- |
| Issuer 全量自动化 | PASS 262/262；无 skip／todo | issuer-tests.txt |
| Issuer TypeScript | PASS，退出0 | issuer-typecheck.txt |
| Issuer production build | PASS，保留原 >500kB 提示 | issuer-build.txt |
| V/M 受影响投后／安全／披露 | PASS 55/55 | vm-tests.txt |
| Token 自动浏览器 | PASS 15/15，含两导航、列表详情、返回／筛选／刷新／深链／异常及原存储保护 | token/results.json |
| 投后定向自动浏览器 | PASS 16/16 唯一项；两批执行，错误检查重复一次；不重做原第13项全尺寸图 | post-investment、post-investment-navigation/browser-verification.json |
| 本次新增联合浏览器 | PASS 8/8、运行错误0 | joint-browser.json |
| GitHub 集成 CI | PENDING（发布后追加） | 见末尾回执 |

不将252与258机械相加。浏览器用全新 Chrome 上下文，未连接负责人浏览器存储。联合验证覆盖：权益合约→对应项目；资料→同一合约；履约→原批次→原Token交易→原批次；合法开放已付40／未付40无企业待办；仅业务支付回执仍待核实；两演示同会话切换／退出原存储不变；跨期同Hash股息全笔130与事件100／20／10不重复。

投后定向另覆盖双视图、四TAB、季度实际收益处理、同批确认／备付／补足／开放、普通股审议、本金实际支付后名册及Token处置、失败／Unknown、六列记录、原模块只读、500人单批20行分页、新股息跨期复用。V/M自动化核对固定条款、Claim资格与实际领取/未领取、原本金和持仓；本次未另改 V/M UI，真实跨端Claim服务 NOT VERIFIED。

初次联合脚本错误使用旧标题编号及带ID的主按钮定位、原始状态替代现行显示文案，导致误报；已对照实际截图修正脚本并重跑8/8，无业务修改。attempt-history.json保留尝试摘要，原始失败图及完整运行日志留在隔离候选缓存。选取8张必要1440截图；未重做全平台历史人工审计。

## 4. 文档与台账

以下文件增量同步并说明新旧优先关系，历史章节原文保留：

- docs/PRODUCT/V1.1-ISSUER-FINAL-OPTIMIZATION-PRD.md
- docs/PRODUCT/V1.1-ISSUER-PROJECT-OPERATIONS-OPTIMIZATION-PRD.md
- docs/PRODUCT/V1.1-PRD-DELTA.md
- docs/PRODUCT/V1.1-ISSUER-PROJECT-CENTERED-UI-READY-PRD.md
- docs/PRODUCT/V1.1-ISSUER-POST-INVESTMENT-UI-READY-PRD.md
- docs/PRODUCT/V1.1-JOINT-BUSINESS-FLOW.md
- docs/V1.1/V1.1-PUBLIC-FIELD-MAPPING.md
- docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md
- docs/V1.1/S08/engineering/ENGINEERING-HANDOVER.md
- docs/V1.1/FRONTEND-REMEDIATION/POST-INVESTMENT-FINAL-ENGINEERING-HANDOVER.md
- docs/V1.1/FRONTEND-REMEDIATION/POST-INVESTMENT-FINAL-USER-GUIDE.md

- docs/BUG-TRACKING/V1.1-MANUAL-TEST-ISSUE-REGISTER.md：分别登记073／074／075暂定人工验收、原候选及集成自动化；保留首轮Token人工未通过，不关闭全局及安全项。
- 本报告及 ISSUER-V11-073-075-INTEGRATION-EVIDENCE：原候选证据不回写；本次变更清单见 change-manifest.json。

## 5. Sandbox、服务与验收入口

保护 PASS：未读取、迁移、清除或重置负责人浏览器 Sandbox；原两个 worktree 干净。自动浏览器只使用新隔离上下文。集成候选临时5198，原服务5195／5196 PID8212（start-post-investment-candidate.mjs）、5197 PID25824（start-fulfillment-candidate.mjs）在发布前保留。

预定最终统一入口 http://127.0.0.1:5195/issuer，待全部验证后安全切换已确认服务。正常／异常 Token 为 /token?tab=合约管理&tokenDemo=normal／exceptions；投后为 /revenue?tab=项目运营&piScenario=normal／exception。Token“退出演示”、投后顶部“退出投后演示”回到原入口；原账户及其他模块保持可用，投后不会默认覆盖原账户入口。

## 6. 未验证与后续边界

全局 V11-069～072／V11-071-S1、实收钱包筛选统计、同交易多资金事件、原安全及历史缺源问题继续开放。真实 KYC/KYB、权属登记、合约部署、RPC／Signer／监听、USDT、Claim、共享合约资金隔离、后台调度／通知及下架审批闭环均 NOT VERIFIED。

复杂历史异常组合仅按本次受影响范围 PARTIAL，不声称全面验证。新增失败/Unknown不视为成功；旧合同无证不造源。工作台首页／业务报表仅为下一阶段负责人审查及UI-Ready设计，本次不实施，也不开展全局UI／字段／文案／时间重构。

## 7. 受保护引用与发布门禁

开始时核对：
- main c4ba267babda5744ff4ad04df517579e78252291；
- PR53 753da71a37aaec902f6be052638222c1f1bafc08，Draft/Open/Unmerged；
- PR54 19931dd2021b00c791f2cc92adefd9f197b7c54b，Draft/Open/Unmerged；
- PR55 9db309e1282bd81eb5d12c2cd5396acb880f4cc2，Draft/Open/Unmerged；
- PR56 7217add1d6c3e2b5a208f77f8cc384f934e37cd6，Draft/Open/Unmerged，目标为PR55分支，原mergeable:false。

先在独立分支做实际CI，再非强制快进PR55，保留双亲和PR56源祖先；核对GitHub识别PR56为merged，不能仅关闭替代合并。PR55保持Draft/Open/Unmerged；main、PR53／54不修改。最终完整HEAD及CI链接在PR55交付回执精确记录；本文件所在最终文档提交可用 git log -1 --format=%H -- <本文件路径> 查询，避免把自己的提交SHA写入自身造成循环。
