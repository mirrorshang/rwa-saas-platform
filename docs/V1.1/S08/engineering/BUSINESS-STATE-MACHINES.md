## Issuer 1.1.0 现行状态入口

内部状态机保持原验收实现；前台域映射统一见[最终显示规范](../../../PRODUCT/V1.1-ISSUER-FINAL-DISPLAY-SPEC.md)，业务前置与完成边界见[正式PRD](../../../PRODUCT/ISSUER-V1.1-FINAL-PRD.md)。付款托管≠企业到账，登记≠Mint，企业分配完成≠逐人实付≠本金清偿，future计划≠当前应付；Unknown查询原意图，不重建金融操作。下文旧日期状态作为历史保留。

---

# V1.1 业务状态机

## 2026-12-13 人工验收第一轮门禁补充

资产草稿可缺参考净租金/月份/图片，资料检查才进入Ready；编辑Ready产生原有新版本并退回Preparing。新发行实际检查再次读取参考净租金及有效图片，不能信任陈旧Ready/missing标记绕过。旧已确认/发布快照不迁移。

发行检查仍PASS/PENDING/BLOCKED/UNKNOWN，适用全部PASS且当前资料指纹的责任声明有效才可发起。补正保存回原Offering重算；资料改变要求重新勾选，不增加审核步骤、不取消原容量/幂等门禁。Draft隐藏空生命周期区；确认后“发行进度与操作”承接现有七态和暂停、原任务、截止、结束/结算/完成，不改状态机。

门户保存须KYB通过、有效Standard、合法且当前受控记录无冲突的前缀及稳定企业身份。访问仅使用已保存配置；未保存、缺映射或V服务不可达有明确提示。V只读取当前企业公开发布资料；有效截止和暂停作为当前状态展示，不覆盖原披露条款。详见[报告](../../FRONTEND-REMEDIATION/ISSUER-FINAL-MANUAL-ROUND1-FIX-REPORT.md)。

## 2026-12-13 Issuer 投后状态投影（当前实现）

发行七态和暂停沿用原状态机。存续是基于现有事实的轻量投影：已知阻断/缺源→待处理异常；债权到期且未完成→待清偿或终止；仅实际未偿为0、原清偿完成事实存在且全部批次支付完成/作废→本期存续完成；其余有效义务→存续中。无登记、分配或计划义务的未发布项不进正常存续。房地产/普通股没有终止来源，不按债权自动完成。

租金流程：有效PDF及物业来源→报告→固定Record Date快照→合同绝对比例试算→待复核批次→合法确认→沿用受控备付/支付/Claim流程。共源、比例超限、重叠期间、重复批次、历史基数不明均阻断；已确认历史不迁移。股息继续使用全体合资格股份分母，未Mint法律登记仍有资格。

Token核对区分可验证资金证据与整体Token证据。失败、Unknown、缺源、Log/主体/区块不匹配不能进入最终成功；同一交易中Mint与实际USDT Transfer分别核对，FundsReleased不替代Transfer。原任务查询与重复保护、清偿前置门禁保留。

日志在实际状态提交后观察差异追加，取消/筛选不写成功，批量加载只写一次明确的场景加载记录。新批次创建/确认时间取真实提交；不从旧快照回填历史成功。完整权限和支付异常组合仍须人工验收，见[报告](../../FRONTEND-REMEDIATION/ISSUER-POST-INVESTMENT-FINAL-DELIVERY-REPORT.md)。

## 2026-12-12 当前Issuer Offering状态（产品负责人授权同步）

```text
Draft → Confirmed → Published → Active → Ended → Settling → Completed
                               + 暂停叠加
条件：PASS / PENDING / BLOCKED / UNKNOWN
任务：已提交 / 执行中 / 已核验 / 失败 / Unknown
```

七主状态中文：草稿、已确认、已发布、认购中、已结束、结算中、已完成。Ready不是额外主状态。暂停不释放容量；系统风险暂停不能由企业解除。截止调整留原因、前后值、操作人、时间，另存有效截止；Ended禁新增认购及改时间。Settling核对原业务和退款，Unknown不可完成；安全撤回有在途任务或下游业务即阻断。Completed不代表资产履约结束。

实现与验收见[最终报告](../../FRONTEND-REMEDIATION/ISSUER-FINAL-CLOSURE-REPORT.md)；旧记录由有效状态函数兼容计算，下方原状态描述保留作历史阅读，不作为新的Offering主状态定义。

以下状态根据当前源码和已批准产品规则整理。未出现于代码或既有规则的状态不在本文件新增。

## 1. 资产、权益和 Offering

```text
Asset: Draft → Ready
       Ready → Draft（仅在服务端允许新版本编辑时生成新版本）

Instrument: Draft → Ready

Offering: 草稿 → 准备就绪 → 待开始 → 认购中 → 已结束
                         ↘ 暂停 ↗
```

Ready 的前提是上游对象、字段、文件、授权和版本检查通过。已引用版本不得原地覆盖。

## 2. 发行与发布

```text
IssuanceTask: 已提交 → 执行中 → 已核验
                         ├→ 失败
                         └→ Unknown → 查询原任务

PublicationSnapshot: 不存在 → Sandbox 已发布
```

失败可按产品规则用新尝试编号重试；Unknown 不得重复创建任务。只有已核验任务能生成发布快照。

## 3. M Listing

```text
ListingApplication: 未申请 → 待审核 → 已批准/未批准
Listing: 未创建 → 上架成功/上架失败 → 已暂停/已下架
```

M 只展示发布来源有效、申请批准且 Listing 上架成功的项目。Issuer 发布不等于 M 上架。

## 4. KYC、钱包和认购

```text
KYC: not-started → processing → approved
                         ├→ supplement → processing
                         ├→ failed
                         ├→ expired
                         └→ unknown → 查询原申请

MPC: creating → ready
              ├→ failed
              ├→ unknown
              └→ service-gated

Order: 草稿/待付款 → 付款观察中 → 付款已匹配/失败/Unknown
                                  ↓
                         配售待确认 → 已配售
                                  ↓
                         登记待确认 → 已登记
                                  ↓
                         Token 待交付 → 已交付
```

任一阶段失败或 Unknown 都不能推导整体完成。服务端必须保存每个阶段的独立结果和外部引用。

## 5. 收益、本金和 Claim

```text
Batch: 草稿 → 待确认 → 已确认 → 已备付 → 可领取
                                  ├→ 处理中
                                  ├→ 已付
                                  ├→ 失败
                                  └→ Unknown
```

住宅收益和债权利息使用收益批次；债权本金使用独立本金批次。Claim 只能关联一个已确认批次、一个账户/持仓和一个幂等键。Unknown 查询原请求，失败重试不得覆盖原结果。

## 6. 客服和消息

工单状态以当前页面实现为准，属于沟通状态，不改变订单、支付、登记、持仓或 Claim 的金融状态。消息已读不等于法律送达。


## 7. 认购付款、托管、登记与自动交付（DEC-V1.1-FUNDS-20261211）

~~~text
PaymentIntent:
  created → submitted → escrowed(final)
                     ├→ failed/reverted
                     └→ unknown → 查询原交易/意图

Allocation:
  pending → allocated / partially_allocated / rejected

Registration:
  pending → effective
          ├→ failed
          ├→ unknown → 查询原登记意图
          └→ reversed（仅授权且有依据的撤销）

DeliveryReleaseIntent:
  not_ready → submitted → confirmed(final)
                         ├→ reverted
                         └→ unknown → 查询原交易，不创建第二个意图

RefundIntent:
  not_eligible → pending_authorization → submitted → refunded(final)
                                             ├→ failed
                                             └→ unknown → 查询原退款交易

RefundObservation:
  每次链上提交尝试独立记录 attemptNumber
  failed/reverted → 仅平台授权服务重新授权后可建立下一次尝试
  unknown → 查询原尝试，不创建新尝试
~~~

- `escrowed` 仅表示付款进入支付合约托管并达到最终性，不表示企业钱包到账。
- 只有有效登记后才允许创建 DeliveryReleaseIntent。
- Mint Token 与 USDT 从托管合约转入 Offering 固定企业收款钱包必须在同一笔链上交易中完成；任一调用失败整笔回滚。
- `DeliveryReleaseObservation` 分别记录 Mint Log 与实际 USDT ERC-20 Transfer Log；到账核验 Token 合约、`from`（Offering 专属支付/托管合约）、`to`（Offering 固定企业收款钱包）、金额、Chain ID、TX Hash、Log Index 和最终性。FundsReleased 若为独立合约业务事件则作为可选关联证据，不替代 Transfer。
- 订单完成需满足有效付款/托管、实际配售、有效登记、Mint 与实际 USDT Transfer 同交易最终确认；部分配售时未配售差额还须按授权规则退款或保留明确托管状态。
- 登记已生效但 Mint/Release 失败时保留登记和托管事实，不自动删除登记或直接退款。
- 链上事件监听和定时核验均为状态同步机制；链上成功但数据库失败只补同步，不重复 Mint/Release。
- Unknown 必须查询原交易/意图；仅明确回滚且业务前置条件仍有效时才允许受控重试。
- Issuer 管理员只读查看资金/退款状态；不领取、不划拨、不确认到账、不发起退款。

## 2026-12-12 浏览器验收补充

标准Sandbox普通转出为：输入→地址/6位精度/余额检查→预览→模拟MPC或所有者授权→本地独立流水；requestId幂等，仅影响当前钱包，不操作托管款或退款。它不表示生产签名、广播或Unknown恢复已实现。

新到期演示经全部月息和本金支付、名册清偿、Token处置后完成，不以Burn反推法律义务完成。历史到账投影核对原交付确认时点，不因后续名册清偿而删除过去的最终Transfer。

产品批准的Offering七主状态和暂停叠加规则保持不变。当前前端尚缺Settling/Completed及完整暂停/截止调整权限，六检查也未完成BLOCKED/UNKNOWN；详见[浏览器报告](../../FRONTEND-REMEDIATION/ISSUER-FULL-BROWSER-ACCEPTANCE-REPORT.md)。不得把现有bool预检查或Sandbox任务成功交接为完整状态机已实施。
