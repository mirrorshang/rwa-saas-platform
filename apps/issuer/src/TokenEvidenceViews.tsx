import { TokenReference as PiRef } from "./TokenReference";
import type { ReactNode } from "react";
import type { AppState, TokenRecord } from "./data";
import {
  resolveTokenContract,
  resolveTokenTransaction,
  subscriptionIdentity,
  tokenEventTime,
  tokenTransactions,
  type TokenTransaction,
} from "./tokenManagementQuery";
import { tokenRecordView } from "./tokenEvidence";
import { effectiveOfferingStatus } from "./offeringLifecycle";
import { PiEmpty, PiFields } from "./PostInvestmentUi";
import { rightsUnit } from "./postInvestmentPresentation";
import { tokenBusinessText as business, type TokenSurface } from "./TokenManagement";
type Props = {
  state: AppState;
  setDrawer: (d: TokenSurface | null) => void;
  toast: (s: string) => void;
  back?: () => void;
};
const count = (n?: number, unit = "Token") =>
  n === undefined
    ? "待核实"
    : n.toLocaleString("zh-CN", { maximumFractionDigits: 6 }) + (unit ? " " + unit : "");
function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="token-section">
      <div className="token-section-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
function Header({
  kind,
  title,
  subtitle,
  back,
}: {
  kind: string;
  title: string;
  subtitle?: string;
  back?: () => void;
}) {
  return (
    <header className="token-detail-header">
      <nav className="token-breadcrumb" aria-label="Token详情位置">
        <span>Token 管理</span>
        <span>/</span>
        <span>{kind}</span>
        <span>/</span>
        <span>{title}</span>
      </nav>
      <div className="token-detail-title">
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {back && (
          <button className="btn secondary" onClick={back}>
            返回列表
          </button>
        )}
      </div>
    </header>
  );
}
function Metrics({ items }: { items: [string, string][] }) {
  return (
    <div className="token-metrics">
      {items.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
export function TokenContractDetail({ state, id, setDrawer, toast, back }: Props & { id: string }) {
  const row = resolveTokenContract(state, id);
  if (!row)
    return (
      <div className="token-module token-detail">
        <Header kind="合约管理" title="合约未找到" back={back} />
        <PiEmpty text="该合约不存在或无权访问，请返回列表查询。" />
      </div>
    );
  const c = row.contract,
    ins = row.instrument,
    ref = (v?: string) => <PiRef value={v} toast={toast} />;
  const tx = (offering?: string, category?: string) =>
    setDrawer({
      type: "token-transactions",
      focus: new URLSearchParams({
        contract: row.id,
        ...(offering ? { offering } : {}),
        ...(category === "Token存续" ? { tokenOnly: "1" } : category ? { category } : {}),
      }).toString(),
    });
  return (
    <div className="token-module token-detail">
      <Header
        kind="合约管理"
        title={business(ins?.name || c?.name || row.offerings[0].name)}
        subtitle={ins?.type}
        back={back}
      />
      {row.issues.length > 0 && (
        <div className="token-alert">
          {row.issues.map((i) => (
            <p key={i}>{business(i)}</p>
          ))}
        </div>
      )}
      <Section
        title="Token 合约"
        action={
          <button className="token-link" onClick={() => tx(undefined, "Token存续")}>
            查看 Token 交易 →
          </button>
        }
      >
        <div className="token-section-body">
          <div className="token-contract-identity">
            <div>
              <span className="token-field-label">Token 名称</span>
              <strong>{business(c?.name || ins?.name || "名称尚未记录")}</strong>
              <span className="token-symbol">{c?.symbol || "Symbol 尚未记录"}</span>
            </div>
            <span className="token-status">{business(row.status)}</span>
          </div>
          <Metrics
            items={[
              ["授权发行上限", count(ins?.tokenCap)],
              ["累计有效发行", count(row.minted)],
              ["累计有效处置", count(row.disposed)],
              ["当前有效 Token", count(row.current)],
            ]}
          />
          <PiFields
            rows={[
              ["Token 合约地址", c?.address ? ref(c.address) : "Token合约地址尚未记录"],
              ["部署网络", c?.chainId === 10 ? "OP Mainnet" : "网络尚未记录"],
              ...(c?.standard ? [["Token 标准", c.standard] as [string, ReactNode]] : []),
              ["部署时间（UTC+8）", tokenEventTime(c?.deployedAt)],
            ]}
          />
          <details className="token-evidence">
            <summary>授权容量、版本与部署凭证</summary>
            <PiFields
              rows={[
                ["固定权益版本", ins?.version || "未记录"],
                ["权益单位", rightsUnit(ins)],
                [
                  "共享实际配售",
                  row.capacity ? count(row.capacity.allocatedRights, ins?.unit) : "待核实",
                ],
                [
                  "共享预留",
                  row.capacity ? count(row.capacity.reservedRights, ins?.unit) : "待核实",
                ],
                [
                  "共享剩余容量",
                  row.capacity && !row.capacity.warnings.length
                    ? count(row.capacity.remainingRights, ins?.unit)
                    : "待核实",
                ],
                ["最近同步（UTC+8）", tokenEventTime(c?.syncedAt)],
                ["身份来源", c?.sourceRef || "原期次独立保留"],
              ]}
            />
            {row.capacity?.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
            {row.tasks.map((t) => (
              <p key={t.id}>
                {t.id} · {business(t.status)} · {tokenEventTime(t.updatedAt)} {t.reason || ""}
              </p>
            ))}
            <p>共享授权容量沿用原容量口径，不以累计发行量代替占用。</p>
          </details>
        </div>
      </Section>
      <Section
        title="认购合约"
        action={<span className="token-muted">{row.offerings.length} 轮独立发行</span>}
      >
        <div className="token-section-body">
          <div className="table-wrap">
            <table className="token-subscription-table">
              <thead>
                <tr>
                  {[
                    "发行轮次",
                    "认购合约地址",
                    "发行单价",
                    "已交付 / 计划 Token",
                    "认购状态",
                    "部署状态",
                    "关联交易",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {row.offerings.map((o) => {
                  const sub = subscriptionIdentity(state, o),
                    task = state.issuanceTasks.find((t) => t.offeringId === o.id),
                    mint = tokenTransactions(state, [o.id]).filter((t) =>
                      t.events.some((e) => e.kind === "Token Mint"),
                    ),
                    delivered = mint.every((t) => t.tokenAmount !== undefined)
                      ? mint.reduce((n, t) => n + (t.tokenAmount || 0), 0)
                      : undefined;
                  return (
                    <tr key={o.id}>
                      <td>
                        <strong>{business(o.name)}</strong>
                        <details className="token-subscription-more">
                          <summary>合约信息</summary>
                          <PiFields
                            rows={[
                              ["完整合约地址", ref(sub.address)],
                              ["网络", sub.contract?.chainId === 10 ? "OP Mainnet" : "未记录"],
                              ["部署时间（UTC+8）", tokenEventTime(sub.contract?.deployedAt)],
                              ["部署任务", task?.id || "未记录"],
                              ["来源", sub.contract?.sourceRef || "未记录"],
                            ]}
                          />
                          <div className="token-context-links">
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
                          </div>
                        </details>
                      </td>
                      <td>
                        {sub.address ? ref(sub.address) : "认购合约地址尚未记录"}
                        {sub.issue && <small className="token-attention">{sub.issue}</small>}
                      </td>
                      <td className="token-number">
                        {count(o.confirmationSnapshot?.offeringTerms.price ?? o.price, "USDT")}
                      </td>
                      <td className="token-number">
                        {count(delivered, "")} /{" "}
                        {count(o.confirmationSnapshot?.offeringTerms.tokens ?? o.tokens, "")}
                      </td>
                      <td>{business(effectiveOfferingStatus(o))}</td>
                      <td>
                        <span className="token-status">
                          {task?.status === "失败"
                            ? "部署失败"
                            : task?.status === "已核验" && sub.address
                              ? "已部署"
                              : task?.status === "Unknown"
                                ? "待核实"
                                : task
                                  ? "部署中"
                                  : "尚未记录"}
                        </span>
                      </td>
                      <td>
                        <button className="token-link" onClick={() => tx(o.id)}>
                          查看交易 →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Section>
      <div className="token-detail-bottom">
        <button className="btn secondary" onClick={() => tx()}>
          查看全部关联交易
        </button>
      </div>
    </div>
  );
}
export function TokenOperationDetail({ state, token, ...props }: Props & { token: TokenRecord }) {
  const t = resolveTokenTransaction(state, token.id);
  return t ? (
    <TokenTransactionDetail state={state} transaction={t} {...props} />
  ) : (
    <PiEmpty text="原交易未找到，历史业务记录仍保留。" />
  );
}
export function TokenTransactionDetail({
  state,
  transaction: t,
  setDrawer,
  toast,
  back,
}: Props & { transaction: TokenTransaction }) {
  const ref = (v?: string) => <PiRef value={v} toast={toast} />,
    mask = (v?: string) => (v ? ref(v) : "地址尚未记录");
  const tokens = state.tokens.filter((x) => t.sourceRefs.includes(x.id)),
    payments = state.payments.filter((p) => t.sourceRefs.includes(p.id)),
    dps = state.distributionPayments.filter((p) => t.sourceRefs.includes(p.id)),
    batches = state.distributions.filter(
      (b) => t.sourceRefs.includes(b.id) || dps.some((p) => p.batchId === b.id),
    );
  const orderIds = [
    ...new Set(payments.map((p) => p.orderId).concat(tokens.map((t) => t.orderId))),
  ].filter((id) => state.orders.some((o) => o.id === id));
  const holders = state.holders.filter((h) =>
    tokens.some(
      (t) =>
        t.holderId === h.id ||
        t.orderId === h.orderId ||
        t.sourceHolderId === h.id ||
        t.targetHolderId === h.id,
    ),
  );
  const links: { label: string; type: string; id: string; primary: boolean }[] = [];
  for (const id of orderIds)
    links.push({
      label: "认购订单",
      type: "order-detail",
      id,
      primary: /认购付款|交付/.test(t.type),
    });
  for (const p of payments)
    links.push({
      label: t.type === "认购退款" ? "退款记录" : "收款记录",
      type: "payment-detail",
      id: p.id,
      primary: /交付|退款/.test(t.type),
    });
  for (const b of batches)
    links.push({ label: "分配批次", type: "distribution-detail", id: b.id, primary: true });
  for (const h of holders)
    links.push({
      label: "持有人详情",
      type: "holder-detail",
      id: h.id,
      primary: t.type === "Token转让",
    });
  for (const id of t.offeringIds) {
    links.push(
      { label: "发行档案", type: "offering-detail", id, primary: false },
      { label: "项目运营", type: "lifecycle-detail", id, primary: false },
    );
    if (t.type === "合约部署")
      links.push({
        label: "权益合约详情",
        type: "contract-detail",
        id: "CONTRACT:" + id,
        primary: true,
      });
  }
  for (const w of state.wallets.filter((w) =>
    t.events.some((e) =>
      [e.to?.toLowerCase(), e.from?.toLowerCase()].includes(w.address.toLowerCase()),
    ),
  ))
    links.push({ label: "企业钱包", type: "wallet-detail", id: w.id, primary: false });
  const primary = links.filter((l) => l.primary),
    more = links.filter((l) => !l.primary);
  const button = (l: (typeof links)[number]) => (
    <button
      key={l.type + l.id}
      className="btn secondary"
      onClick={() => setDrawer({ type: l.type, id: l.id })}
    >
      {l.label}
      {primary.filter((x) => x.label === l.label).length > 1 ? " · " + l.id : ""}
    </button>
  );
  const contracts = t.contractIds
    .map((id) => state.tokenQueryEvidence?.contracts.find((c) => c.id === id))
    .filter((c) => !!c?.address);
  const paymentMethod = (id: string) =>
    state.distributions.find(
      (b) => b.id === state.distributionPayments.find((p) => p.id === id)?.batchId,
    )?.paymentMethod === "claim"
      ? "投资者领取"
      : "直接支付";
  return (
    <div className="token-module token-detail">
      <Header
        kind="交易记录"
        title={business(t.type)}
        subtitle={t.offeringIds
          .map((id) => business(state.offerings.find((o) => o.id === id)?.name || id))
          .join(" / ")}
        back={back}
      />
      {(t.issues.length > 0 || t.scope === "pending") && (
        <div className="token-alert">
          {t.scope === "pending" && (
            <p>尚未取得可信链上记录，以下为原业务请求或回执，不代表链上已执行。</p>
          )}
          {t.issues.map((i) => (
            <p key={i}>{business(i)}</p>
          ))}
        </div>
      )}
      <Section
        title="交易概况"
        action={
          <span className={"token-status " + (/失败|核实/.test(t.status) ? "attention" : "")}>
            {business(t.status)}
          </span>
        }
      >
        <div className="token-section-body">
          <Metrics
            items={[
              ...(t.events.some((e) => e.kind.includes("Token"))
                ? [["Token 数量", count(t.tokenAmount)] as [string, string]]
                : []),
              ...(t.events.some((e) => e.usdtMinor !== undefined || e.requestedMinor !== undefined)
                ? [
                    [
                      "实际 USDT 金额",
                      t.usdtMinor === undefined ? "待核实" : count(t.usdtMinor / 1e6, "USDT"),
                    ] as [string, string],
                  ]
                : []),
            ]}
          />
          <PiFields
            rows={[
              [
                t.scope === "pending" ? "原记录时间（UTC+8）" : "交易时间（UTC+8）",
                tokenEventTime(t.at),
              ],
              ["网络", t.chainId === 10 ? "OP Mainnet" : "网络尚未记录"],
              ...(t.hash ? [["交易 Hash", ref(t.hash)] as [string, ReactNode]] : []),
              ...contracts.map(
                (c) =>
                  [
                    c!.kind === "subscription"
                      ? "认购合约地址"
                      : c!.kind === "distribution"
                        ? "分配执行合约地址"
                        : "Token 合约地址",
                    ref(c!.address),
                  ] as [string, ReactNode],
              ),
            ]}
          />
          {t.type.includes("托管") && (
            <p className="token-scope-note">认购付款由认购合约托管，尚不属于企业实际到账。</p>
          )}
          {t.offeringIds.length > 1 && (
            <p className="token-scope-note">
              整笔交易 · {t.offeringIds.length} 轮发行，以下按事件展示各期归属。
            </p>
          )}
        </div>
      </Section>
      <Section title="实际交易结果">
        <div className="token-section-body">
          <div className="token-result-list">
            {t.events.map((e, i) => (
              <article className="token-result" key={e.kind + i}>
                <div>
                  <h3>
                    {e.kind === "Token Mint"
                      ? "投资者收到 Token"
                      : e.kind === "企业USDT到账"
                        ? "企业钱包到账"
                        : business(e.kind)}
                  </h3>
                  <span className="token-muted">
                    {e.offeringIds
                      .map((id) => business(state.offerings.find((o) => o.id === id)?.name || id))
                      .join(" / ")}
                  </span>
                </div>
                <div className="token-result-value">
                  <strong>
                    {e.verified
                      ? e.kind.includes("Token")
                        ? count(e.tokenAmount)
                        : e.usdtMinor === undefined
                          ? "—"
                          : count(e.usdtMinor / 1e6, "USDT")
                      : "待核实"}
                  </strong>
                  <span className="token-status">
                    {e.verified
                      ? "已确认"
                      : business(e.status) === "已确认"
                        ? "待核实"
                        : business(e.status)}
                  </span>
                </div>
                <div className="token-result-addresses">
                  {e.from && <span>转出 {ref(e.from)}</span>}
                  {e.to && <span>接收 {ref(e.to)}</span>}
                  {e.source === "distribution-payment" && (
                    <span>支付方式 · {paymentMethod(e.sourceId)}</span>
                  )}
                </div>
                {!e.verified && (
                  <p className="token-attention">
                    {business(e.reason || "尚无完整有效凭证，不计成功金额。")}
                    {e.requestedMinor !== undefined
                      ? " 申请金额 " + count(e.requestedMinor / 1e6, "USDT")
                      : e.tokenAmount !== undefined
                        ? " 原记录 " + count(e.tokenAmount)
                        : ""}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </Section>
      <Section title="关联业务">
        <div className="token-section-body">
          <div className="token-context-links">{primary.map(button)}</div>
          {!primary.length && <p className="token-muted">本次交易没有可直接查看的关联业务。</p>}
          {more.length > 0 && (
            <details className="token-evidence">
              <summary>更多关联记录</summary>
              <div className="token-related-list">
                {more.map((l) => (
                  <button
                    key={l.type + l.id}
                    className="token-link"
                    onClick={() => setDrawer({ type: l.type, id: l.id })}
                  >
                    {l.label} · {l.id}
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </Section>
      <details className="token-technical">
        <summary>更多交易与技术信息</summary>
        <PiFields
          rows={[
            ["确认时间（UTC+8）", tokenEventTime(t.confirmedAt)],
            ["业务核对", t.issues.length ? "存在待核实事项" : "现有测试来源已核对"],
          ]}
        />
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
                    ["当前登记状态", business(h.registration)],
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

        {t.events.map((e, i) => (
          <div className="token-evidence" key={i}>
            <h3>{business(e.kind)}</h3>
            <PiFields
              rows={[
                ["Hash", ref(e.hash)],
                ["Log Index", e.logIndex ?? "未记录"],
                ["区块", e.blockNumber ?? "未记录"],
                ["原任务 / Intent", ref(e.intentId)],
                ["原始业务来源", e.source + " / " + e.sourceId],
                ["确认时间（UTC+8）", tokenEventTime(e.confirmedAt)],
                ["事件核验", e.verified ? "已核验" : "未通过核验"],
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
              ["USDT 合约", ref(p.fundsEvidence?.tokenAddress)],
              ["同步状态", p.fundsEvidence?.syncStatus || "未记录"],
              ["最近同步（UTC+8）", tokenEventTime(p.fundsEvidence?.lastSyncedAt)],
              ["原退款意图", ref(p.refundEvidence?.refundIntentId)],
              ["退款授权", p.refundEvidence?.authorizationRef || "未记录"],
            ]}
          />
        ))}
        <p className="token-muted">
          测试环境凭证，不提供生产链上浏览器链接。真实服务 NOT VERIFIED。
        </p>
      </details>
    </div>
  );
}
