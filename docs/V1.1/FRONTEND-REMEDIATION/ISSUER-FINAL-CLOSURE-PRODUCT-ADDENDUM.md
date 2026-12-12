# Issuer V1.1 最终收口产品同步候选附录

日期：2026-12-12。依据：本轮产品负责人授权、永久台账 V11-038/054/055、2026-12-11 资金 DEC 及当前正式直接普通股/资金 UI-Ready PRD。批准产品范围不变；本附录不修改冻结需求、历史验收或旧分支。

自动审批最初两次拒绝直接回填既有产品、流程、状态机、字段字典、手册和交接文档，理由为可能涉及冻结/历史基线。本文件先提供可审核同步内容；随后用户明确授权“更新当前文档，保留冻结及历史原文”，已按以下内容向八份当前文档新增2026-12-12同步段，历史原文保留。实际代码与验收见[最终收口报告](ISSUER-FINAL-CLOSURE-REPORT.md)。

## 1. 当前 PRD / PRD Delta 同步内容

适用当前文档：`docs/PRODUCT/V1.1-PRD-DELTA.md`、`V1.1-DIRECT-EQUITY-UI-READY-PRD.md`、`V1.1-FUNDS-AND-SETTLEMENT-UI-READY-PRD.md`。

- Offering 主生命周期为 Draft → Confirmed → Published → Active → Ended → Settling → Completed；暂停是 Active 叠加，失败/处理中/Unknown 是独立任务结果，Ready 不是额外主状态。
- 六组业务检查分别记录 PASS（已通过）、PENDING（待补充）、BLOCKED（暂不可发行）、UNKNOWN（结果待核实）；来源为当前对象及模拟服务事实，最终确认重新核对。无企业手动指定通过入口。
- 已发布/认购中受控截止调整另存有效截止及原因、前后值、操作人、时间；原确认和发布快照保持不变。
- 新股/老股均固定企业收款钱包。当前不录入资金经济归属方、授权代收依据或出售方收款钱包；历史 recipient/collectionBasis 仅兼容读取。股份来源、持股、授权、单一出售方、重复转让和股本保护继续生效。V11-054 不再等待产品决策。
- 持有人按当前权限与筛选导出脱敏 CSV，股数、USDT 名义本金、收益参与百分比及 Token 分开；不从 Token 反推法律权益或回填 Record Date。
- Issuer 门户项目详情从本企业发布快照和公开白名单展示，不执行认购，不改变 V/M。
- 工作台付款匹配只称托管匹配。资金按链/交易/Log 去重、冲突待核实；托管、配售、企业到账和退款各按发生时点计算 UTC+8 日期。当前托管余额不回推历史，外部钱包转入单列。

## 2. 业务流程及状态机同步内容

适用当前文档：`docs/PRODUCT/V1.1-JOINT-BUSINESS-FLOW.md`、`docs/V1.1/S08/engineering/BUSINESS-STATE-MACHINES.md`。

```text
草稿 → 四态条件核验 → 唯一责任声明 → 一次确认/预留/提交原任务
     → 核验发布 → 窗口开放 → 结束 → 在途业务结算核对 → 本期完成
失败：重试原任务，增加尝试记录；Unknown：查询原任务，不新建
Active 暂停：保留原状态和容量；系统风险暂停不能由企业解除
```

Ended 禁止新增认购及修改窗口。Settling 沿原订单、付款、配售、登记、Mint/Transfer 与退款记录核对，Unknown 和未完成差额退款阻断完成。企业无领取募集款、手工确认到账或退款执行动作。安全撤回保留快照、原任务和容量审计，有在途任务或下游记录则阻断。Completed 只表示本期发行义务核对完成，不表示底层资产履约完成。

## 3. 字段字典同步内容

适用当前文档：`docs/V1.1/S08/engineering/DATA-DICTIONARY.md`。

| 字段/投影 | 语义及来源 |
|---|---|
| Offering.phase / effectiveOfferingPhase | 七主状态；旧记录从确认、发布、窗口事实兼容计算；列表、筛选、详情和操作共用。 |
| Offering.pause | issuer/system、原因、时间及解除时间；Active 叠加，不释放容量。 |
| effectiveEnd / lifecycleHistory | 有效截止及变更前后值、原因、操作人、时间；不改原 end。 |
| ReadinessGroup.result | 四态；passed 只兼容旧记录，不是唯一结果模型。 |
| confirmationSnapshot.walletStatus | 新快照的确认时钱包验证状态；历史缺值明确未记录，不以当前钱包覆盖。 |
| equity.recipient / collectionBasis | 可选历史字段，不作为当前必填或 guard。 |
| fundsSummary | 原账务记录的只读计算与去重，无第二套资金账。 |
| holderExportRows | 当前已筛选持有人，固定权益版本、独立单位、Token、来源及 UTC+8 历史；不含姓名/邮箱/证件。 |
| SandboxWalletLedger.authorizations | 原请求、钱包、目标、金额、响应和原因；失败/Unknown 不扣款，Unknown 阻断新转出并查询原请求。 |

## 4. Issuer 使用手册同步内容

适用当前文档：`docs/V1.1/S08/issuer/ISSUER-V1.1-USER-MANUAL.md`。

1. 发行详情查看固定核心条款、新股/老股来源及钱包快照；检查四态，勾选声明后一次确认并发起。失败重试原任务，待核实查询原任务。
2. 详情底部调整截止、暂停/恢复、结束或进入结算均填写原因；结算有未决业务时完成按钮不可用。完成仍可进入本期持有人及存续业务。
3. 订单异常状态独立筛选；导出当前筛选内已完成订单。持有人五维筛选后导出 CSV；权益历史缺源提示待核实，Token 锁仓不等同法律/合同冻结。
4. 门户完整预览点击详情，核对 Offering 编号、固定资产图片、企业、权益条款、风险、公开文件，再返回门户或后台。
5. 钱包转出确认区模拟成功/失败/待核实响应；异常不扣款，待核实只查询原授权请求，非真实签名。
6. 标准账户通过演示助手“添加最终收口场景”显式追加，重复点击幂等。原恢复按钮保留确认、备份和账户隔离。
7. 新股息批次只核对 USDT 批准金额、扣项和六位小数尾差；现有手册“核对原币、汇率”的旧说明须以 2026-12-11 USDT-only DEC 为准。新建流程本轮浏览器未实测。

## 5. 工程师交接同步内容

适用当前文档：`docs/V1.1/ISSUER-V1.1-ENGINEERING-HANDOFF.md`。

实现入口：`offeringLifecycle.ts`、`issuerOfferingLaunch.ts`、`OfferingLifecycleActions.tsx`、`directEquity.ts`、`fundsSummary.ts`、`holderExport.ts`、`IssuerPortalDetail.tsx`、`finalClosureScenarios.ts`、`sandboxWallet.ts`。全部在 `apps/issuer/src`，应用页面由 `App.tsx` 接入。

服务端未来须权威复核租户/权限、版本、当前条件、容量、转换和唯一任务，并原子保存审计；同交易 Mint/Transfer 最终性、退款资格和事件去重不能依赖浏览器结果。Unknown 查询原 Intent，不重复金融操作。本轮不实施 API、数据库、签名或链上服务。

候选实现不等于验收完成：实际浏览器、CSV 下载、1280/1440 UI 和 Console 检查受当前会话内置浏览器不可用阻断。
