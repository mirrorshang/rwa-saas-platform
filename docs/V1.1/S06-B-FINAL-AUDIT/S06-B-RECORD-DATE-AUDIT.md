# S06-B Record Date 历史快照审计

## 结论

**债权样本：PASS。共享住宅支付验收：FAIL。P1-02 未整体关闭。**

`apps/issuer/src/holderHistory.ts:20-84` 已实现基于订单、配售、持有人登记、Mint、Transfer、Dispose 的历史重建；按事件时间、`sequence`、ID 排序，使用 UTC+8 业务日，并拒绝缺失来源、重复事件 ID、Transfer 时间/顺序冲突、缺少唯一最终交付和当前名册不一致。`verifyHolderSnapshot` 在 `:86-91` 重新构建并比较 lines 与 eventEvidence。

原有债权测试实测覆盖：Record Date 前交付计入，之后交付不计入；Record Date 前转让改变双方权益，之后转让不改变历史快照；快照序列化重载后保持；重复创建同一快照不覆盖已确认结果；缺失历史事件拒绝创建。`apps/issuer/src/s06bSafety.test.mjs` 相关测试通过。

## 共享路径缺口

`apps/issuer/src/issuerModule03.ts:141` 创建快照时会调用历史重建，但住宅批次创建及后续资金入口只读取已存快照。`issuerModule04.ts:72-115` 的住宅创建/确认逻辑检查快照结构和金额，未调用 `verifyHolderSnapshot`；`issuerModule04.ts:117-181` 的住宅备付、Claim 请求、Claim 结果和 push 支付同样没有住宅历史验证。

`evidence/residential-snapshot-probe-result.json` 是当前 HEAD、独立住宅浏览器账本的实际内存探针。两种输入均先由正式 `createHolderSnapshot` 创建可信快照，再破坏历史或快照：

1. 删除 Mint 历史：验证函数拒绝；住宅批次到 paid 仍成功。
2. 篡改快照权益为 `150,000/50,000`：验证函数拒绝；批次按篡改权益生成 `1,500/500 U`，第一笔 `1,500 U` 已支付。

因此，快照本身具有重建/比较能力，但住宅资金闭环没有把该能力作为不可绕过的门禁。快照不可变性在“创建后不被覆盖”层面通过，在“支付前必须重新验证”层面失败。

## 未验证项

同一瞬时的多 Transfer 日志是否以外部稳定事件 ID 幂等，生产时区/Provider 事件一致性、真实链上事件来源和并发写入未验证。现有代码仅有事件 ID及时间/sequence检查，不能据此宣称生产级事件幂等。
