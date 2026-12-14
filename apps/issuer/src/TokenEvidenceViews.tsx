import type { ReactNode } from "react";
import type { AppState, TokenRecord } from "./data";
import {
  resolveTokenContract,
  resolveTokenTransaction,
  subscriptionIdentity,
  distributionIdentity,
  tokenEventTime,
  type TokenTransaction,
} from "./tokenManagementQuery";
import { tokenRecordView } from "./tokenEvidence";
import { effectiveOfferingStatus } from "./offeringLifecycle";
import { PiEmpty, PiFields, PiRef } from "./PostInvestmentUi";
import { rightsUnit } from "./postInvestmentPresentation";
import { tokenBusinessText, type TokenSurface } from "./TokenManagement";
type Props = {
  state: AppState;
  setDrawer: (d: TokenSurface | null) => void;
  toast: (s: string) => void;
  back?: () => void;
};
const count = (n?: number, unit = "Token") =>
  n === undefined ? "待核实" : n.toLocaleString("zh-CN", { maximumFractionDigits: 6 }) + " " + unit;
const mask = (s?: string) =>
  s && s.length > 18 ? s.slice(0, 8) + "…" + s.slice(-6) : s || "未记录";
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="token-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
function Header({ kind, title, back }: { kind: string; title: string; back?: () => void }) {
  return (
    <>
      <nav className="token-breadcrumb" aria-label="Token详情位置">
        <span>Token管理</span>
        <span>/</span>
        <span>{kind}</span>
        <span>/</span>
        <span>{title}</span>
      </nav>
      <div className="token-detail-title">
        <h3>{title}</h3>
        {back && (
          <button className="btn secondary" onClick={back}>
            返回来源
          </button>
        )}
      </div>
      <div className="token-environment">
        测试环境<span>仅查询原合约关系与交易记录</span>
      </div>
    </>
  );
}
export function TokenContractDetail({ state, id, setDrawer, toast, back }: Props & { id: string }) {
  const row = resolveTokenContract(state, id);
  if (!row)
    return (
      <div className="token-module token-detail">
        <Header kind="合约管理" title="合约未找到" back={back} />
        <PiEmpty text="该合约引用已失效、无权访问或尚无合约来源；未跳转到其他合约。" />
      </div>
    );
  const c = row.contract,
    ins = row.instrument,
    shared = distributionIdentity(state),
    ref = (v?: string) => <PiRef value={v} toast={toast} />;
  const transactions = (offering?: string, category?: string) =>
    setDrawer({
      type: "token-transactions",
      focus: new URLSearchParams({
        contract: row.id,
        ...(offering ? { offering } : {}),
        ...(category ? { category } : {}),
      }).toString(),
    });
  return (
    <div className="token-module token-detail">
      <Header kind="合约管理" title={c?.name || ins?.name || row.offerings[0].name} back={back} />
      {row.issues.length > 0 && (
        <div className="token-alert">
          {row.issues.map((i) => (
            <p key={i}>{tokenBusinessText(i)}</p>
          ))}
        </div>
      )}
      <Section title="01 Token合约">
        <PiFields
          rows={[
            ["Token名称", c?.name || "未独立记录"],
            ["Symbol", c?.symbol || "未记录"],
            ["网络", c?.chainId === 10 ? "OP Mainnet" : "待核实"],
            ["Token合约地址", ref(c?.address)],
            ["标准", c?.standard || "未记录"],
            ["部署状态", row.status],
            ["部署时间（UTC+8）", tokenEventTime(c?.deployedAt)],
            ["最近同步（UTC+8）", tokenEventTime(c?.syncedAt)],
            ["授权发行上限", count(ins?.tokenCap)],
            ["累计有效Mint", count(row.minted)],
            ["累计有效处置", count(row.disposed)],
            ["当前有效Token", count(row.current)],
          ]}
        />
        <details className="token-evidence">
          <summary>共享容量、固定版本与原部署任务</summary>
          <PiFields
            rows={[
              ["权益结构", ins?.id || "未记录"],
              ["固定权益版本", ins?.version || "未记录"],
              ["固定法律权益单位", rightsUnit(ins)],
              [
                "共享实际配售",
                row.capacity ? count(row.capacity.allocatedRights, ins?.unit) : "待核实",
              ],
              ["共享预留", row.capacity ? count(row.capacity.reservedRights, ins?.unit) : "待核实"],
              [
                "共享剩余容量",
                row.capacity && !row.capacity.warnings.length
                  ? count(row.capacity.remainingRights, ins?.unit)
                  : "待核实",
              ],
              ["身份来源", c?.sourceRef || "未记录；原期次独立保留"],
            ]}
          />
          {row.capacity?.warnings.map((w) => (
            <p className="token-attention" key={w}>
              {w}
            </p>
          ))}
          {row.tasks.map((t) => (
            <p className="body-copy" key={t.id}>
              {t.id} · {tokenBusinessText(t.status)} · 更新 {tokenEventTime(t.updatedAt)} ·{" "}
              {t.reason || "无已记录异常"}
            </p>
          ))}
          <p className="body-copy">
            容量按既有授权账核对一次；发行计划、配售及法律登记不等于实际Token发行数量。
          </p>
        </details>
      </Section>
      <Section title="02 认购合约">
        <div className="table-wrap">
          <table className="token-source-table">
            <thead>
              <tr>
                {[
                  "发行期次及名称",
                  "认购合约地址",
                  "本期单价",
                  "计划 / 实配Token",
                  "认购状态",
                  "部署状态",
                  "关联业务",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {row.offerings.map((o) => {
                const identity = subscriptionIdentity(state, o),
                  task = state.issuanceTasks.find((t) => t.offeringId === o.id);
                return (
                  <tr key={o.id}>
                    <td>
                      {o.name}
                      <small>{o.id}</small>
                    </td>
                    <td>
                      {ref(identity.address)}
                      {identity.issue && (
                        <small className="token-attention">{identity.issue}</small>
                      )}
                    </td>
                    <td>{count(o.confirmationSnapshot?.offeringTerms.price ?? o.price, "USDT")}</td>
                    <td>
                      {o.confirmationSnapshot?.offeringTerms.tokens ?? o.tokens} /{" "}
                      {state.allocations
                        .filter((a) => a.offeringId === o.id)
                        .reduce((n, a) => n + a.quantity, 0)}
                    </td>
                    <td>{effectiveOfferingStatus(o)}</td>
                    <td>
                      {task?.status === "失败"
                        ? "部署失败"
                        : task?.status === "Unknown"
                          ? "结果待核实"
                          : task?.status === "已核验" && identity.address
                            ? "已部署"
                            : task?.status === "已核验"
                              ? "身份待核实"
                              : task
                                ? "部署中"
                                : "未记录"}
                    </td>
                    <td>
                      <div className="token-actions">
                        <button
                          className="token-link"
                          onClick={() => setDrawer({ type: "offering-detail", id: o.id })}
                        >
                          发行档案
                        </button>
                        <button
                          className="token-link"
                          onClick={() => setDrawer({ type: "lifecycle-detail", id: o.id })}
                        >
                          项目运营
                        </button>
                        <button className="token-link" onClick={() => transactions(o.id)}>
                          本期交易
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="03 投后分配合约">
        {shared.length === 1 ? (
          <PiFields
            rows={[
              ["合约范围", "平台共享执行；本企业及本权益范围查询"],
              ["共享合约地址", ref(shared[0].address)],
              ["网络", shared[0].chainId === 10 ? "OP Mainnet" : "待核实"],
            ]}
          />
        ) : (
          <p className="token-attention">
            {shared.length
              ? "共享分配合约身份冲突，待核实。"
              : "共享分配合约地址未记录；已有批次及业务回执仍可追溯。"}
          </p>
        )}
        <div className="token-context-links">
          <button className="btn secondary" onClick={() => transactions(undefined, "投后分配")}>
            本权益分配交易
          </button>
          {state.distributions
            .filter((b) =>
              row.offerings.some(
                (o) => o.id === b.offeringId || b.items?.some((l) => l.offeringId === o.id),
              ),
            )
            .map((b) => (
              <button
                className="token-link"
                key={b.id}
                onClick={() => setDrawer({ type: "distribution-detail", id: b.id })}
              >
                分配记录 {b.id}
              </button>
            ))}
        </div>
        <p className="body-copy">不展示全平台共享余额或其他企业内部批次。</p>
      </Section>
      <button className="btn primary" onClick={() => transactions()}>
        查看全部关联交易
      </button>
    </div>
  );
}
export function TokenOperationDetail({
  state,
  token,
  setDrawer,
  toast,
  back,
}: Props & { token: TokenRecord }) {
  const transaction = resolveTokenTransaction(state, token.id);
  return transaction ? (
    <TokenTransactionDetail
      state={state}
      transaction={transaction}
      setDrawer={setDrawer}
      toast={toast}
      back={back}
    />
  ) : (
    <PiEmpty text="原交易引用未找到；历史业务记录保留。" />
  );
}
export function TokenTransactionDetail({
  state,
  transaction: t,
  setDrawer,
  toast,
  back,
}: Props & { transaction: TokenTransaction }) {
  const ref = (v?: string) => <PiRef value={v} toast={toast} />;
  const tokens = state.tokens.filter((x) => t.sourceRefs.includes(x.id)),
    payments = state.payments.filter((p) => t.sourceRefs.includes(p.id)),
    distributionPayments = state.distributionPayments.filter((p) => t.sourceRefs.includes(p.id)),
    batches = state.distributions.filter(
      (b) => t.sourceRefs.includes(b.id) || distributionPayments.some((p) => p.batchId === b.id),
    );
  const paymentMethod = (sourceId: string) => {
    const p = state.distributionPayments.find((p) => p.id === sourceId),
      b = state.distributions.find((b) => b.id === p?.batchId);
    return b?.paymentMethod === "claim"
      ? "投资者领取"
      : b?.paymentMethod === "push"
        ? "直接支付"
        : "原记录未区分";
  };
  return (
    <div className="token-module token-detail">
      <Header kind="交易记录" title={t.type} back={back} />
      {(t.issues.length > 0 || t.scope === "pending") && (
        <div className="token-alert">
          {t.scope === "pending" && (
            <p>尚未取得可信交易Hash及网络；以下为原请求或业务回执，不作为已发生链上交易。</p>
          )}
          {t.issues.map((i) => (
            <p key={i}>{tokenBusinessText(i)}</p>
          ))}
        </div>
      )}
      <Section title="01 交易基本信息">
        <PiFields
          rows={[
            ["交易类型", t.type],
            ["交易状态", t.status],
            ["业务核对", t.issues.length ? "存在待核实事项" : "现有来源已核对"],
            ["交易发生时间（UTC+8）", t.scope === "transaction" ? tokenEventTime(t.at) : "未记录"],
            ["原请求 / 记录时间（UTC+8）", t.scope === "pending" ? tokenEventTime(t.at) : "—"],
            ["确认时间（UTC+8）", tokenEventTime(t.confirmedAt)],
            ["交易Hash", ref(t.hash)],
            ["网络", t.chainId === 10 ? "OP Mainnet" : t.chainId ? "网络需核实" : "未记录"],
            [
              "Token数量",
              t.events.some((e) => e.kind.includes("Token")) ? count(t.tokenAmount) : "—",
            ],
            [
              "实际USDT金额",
              t.usdtMinor === undefined ? "未核实实际转账" : count(t.usdtMinor / 1e6, "USDT"),
            ],
            [
              "关联发行期次",
              t.offeringIds
                .map((id) => state.offerings.find((o) => o.id === id)?.name || id)
                .join("、"),
            ],
            [
              "合约身份",
              t.contractIds.length ? t.contractIds.join("、") : "来源地址及合约身份按下方事件核对",
            ],
          ]}
        />
      </Section>
      <Section title="02 资产变动及业务结果">
        {t.events.map((e, index) => (
          <div className="token-event" key={e.kind + ":" + index}>
            <h4>{e.kind}</h4>
            <PiFields
              rows={[
                ["原业务来源", e.sourceId.split("|").join("、")],
                ["结果", e.verified ? "原记录已确认" : "结果待核实"],
                ...(e.kind.includes("Token")
                  ? [["Token数量", count(e.tokenAmount)] as [string, string]]
                  : [
                      [
                        "实际USDT",
                        e.usdtMinor === undefined ? "未核实" : count(e.usdtMinor / 1e6, "USDT"),
                      ] as [string, string],
                    ]),
                ["转出 / 付款地址", mask(e.from)],
                ["转入 / 接收地址", mask(e.to)],
                ["发生时间（UTC+8）", tokenEventTime(e.at)],
                ...(e.source === "distribution-payment"
                  ? [["支付方式", paymentMethod(e.sourceId)] as [string, string]]
                  : []),
              ]}
            />
            {e.requestedMinor !== undefined && !e.verified && (
              <p className="body-copy">
                请求金额 {count(e.requestedMinor / 1e6, "USDT")}，不代表已付或已到账。
              </p>
            )}
          </div>
        ))}
        {t.events.some((e) => e.kind === "Token Mint") && (
          <p className="body-copy">
            Token Mint与实际USDT
            Transfer为同一原子交付中的独立事件；可选业务释放事件不能替代实际转账。
          </p>
        )}
        {tokens.map((token) => {
          const v = tokenRecordView(state, token);
          return (
            <details className="token-evidence" key={token.id}>
              <summary>事件时历史与当前权益（{token.id}）</summary>
              <h4>事件发生时记录</h4>
              {v.eventBalances.length ? (
                v.eventBalances.map((b) => (
                  <PiFields
                    key={b.holderId}
                    rows={[
                      ["登记引用", b.holderId],
                      ["事件前 / 后Token", b.beforeToken + " / " + b.afterToken],
                      [
                        "事件前 / 后合同权益",
                        b.beforeRights === undefined || b.afterRights === undefined
                          ? "待核实"
                          : b.beforeRights + " / " + b.afterRights + " " + rightsUnit(v.instrument),
                      ],
                    ]}
                  />
                ))
              ) : (
                <p>历史来源缺失，不用当前余额补造历史。</p>
              )}
              <h4>当前登记及Token</h4>
              {v.current.map((h) => (
                <PiFields
                  key={h.id}
                  rows={[
                    ["登记引用", h.id],
                    ["当前Token余额", count(h.tokens)],
                    ["当前登记权益", h.rights + " " + rightsUnit(v.instrument)],
                    ["当前登记状态", tokenBusinessText(h.registration)],
                  ]}
                />
              ))}
              {v.kind === "disposal" && (
                <p>
                  原清偿依据：
                  {state.debtCompletions.find((c) => c.offeringId === token.offeringId)
                    ?.principalBatchId || "未记录，待核实"}
                </p>
              )}
            </details>
          );
        })}
        <div className="token-context-links">
          {t.offeringIds.map((id) => (
            <button
              className="btn secondary"
              key={"off" + id}
              onClick={() => setDrawer({ type: "offering-detail", id })}
            >
              发行档案 {id}
            </button>
          ))}
          {t.offeringIds.map((id) => (
            <button
              className="btn secondary"
              key={"project" + id}
              onClick={() => setDrawer({ type: "lifecycle-detail", id })}
            >
              项目运营 {id}
            </button>
          ))}
          {payments.map((p) => (
            <button
              className="btn secondary"
              key={"pay" + p.id}
              onClick={() => setDrawer({ type: "payment-detail", id: p.id })}
            >
              {p.refundEvidence ? "收款与退款" : "收款记录"} {p.id}
            </button>
          ))}
          {[
            ...new Set(
              payments
                .map((p) => p.orderId)
                .concat(tokens.map((t) => t.orderId))
                .filter((id) => state.orders.some((o) => o.id === id)),
            ),
          ].map((id) => (
            <button
              className="btn secondary"
              key={id}
              onClick={() => setDrawer({ type: "order-detail", id })}
            >
              认购订单 {id}
            </button>
          ))}
          {state.holders
            .filter((h) =>
              tokens.some(
                (t) =>
                  t.holderId === h.id ||
                  t.orderId === h.orderId ||
                  t.sourceHolderId === h.id ||
                  t.targetHolderId === h.id,
              ),
            )
            .map((h) => (
              <button
                className="btn secondary"
                key={h.id}
                onClick={() => setDrawer({ type: "holder-detail", id: h.id })}
              >
                登记详情 {h.id}
              </button>
            ))}
          {batches.map((b) => (
            <button
              className="btn secondary"
              key={b.id}
              onClick={() => setDrawer({ type: "distribution-detail", id: b.id })}
            >
              分配记录 {b.id}
            </button>
          ))}
          {state.wallets
            .filter((w) =>
              t.events.some(
                (e) =>
                  e.to?.toLowerCase() === w.address.toLowerCase() ||
                  e.from?.toLowerCase() === w.address.toLowerCase(),
              ),
            )
            .map((w) => (
              <button
                className="btn secondary"
                key={w.id}
                onClick={() => setDrawer({ type: "wallet-detail", id: w.id })}
              >
                企业钱包 {w.name}
              </button>
            ))}
        </div>
      </Section>
      <Section title="03 更多技术证据">
        <details className="token-evidence">
          <summary>事件Log、区块、原意图及同步依据</summary>
          {t.events.map((e, i) => (
            <div className="token-event" key={i}>
              <PiFields
                rows={[
                  ["事件类型", e.kind],
                  ["Hash", ref(e.hash)],
                  ["Log Index", e.logIndex ?? "未记录"],
                  ["区块", e.blockNumber ?? "未记录"],
                  ["原Intent / 任务", ref(e.intentId)],
                  ["来源", e.source + " / " + e.sourceId],
                  ["完整转出地址", ref(e.from)],
                  ["完整转入地址", ref(e.to)],
                  ["确认时间（UTC+8）", tokenEventTime(e.confirmedAt)],
                ]}
              />
            </div>
          ))}
          {payments.map((p) => (
            <PiFields
              key={p.id}
              rows={[
                ["原付款", p.id],
                ["托管合约", ref(p.fundsEvidence?.escrowContract)],
                ["USDT合约", ref(p.fundsEvidence?.tokenAddress)],
                ["交付最终性", p.fundsEvidence?.deliveryFinal ? "最终确认" : "待核实"],
                ["同步状态", p.fundsEvidence?.syncStatus || "未记录"],
                ["最近同步（UTC+8）", tokenEventTime(p.fundsEvidence?.lastSyncedAt)],
                ["原退款意图", ref(p.refundEvidence?.refundIntentId)],
                ["退款授权", p.refundEvidence?.authorizationRef || "未记录"],
              ]}
            />
          ))}
          <p className="body-copy">
            当前仅有测试来源，未配置生产可信合约与交易服务，因此不生成链上浏览器入口。
          </p>
        </details>
      </Section>
    </div>
  );
}
