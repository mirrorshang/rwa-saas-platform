import { useState } from "react";
import type { AppState } from "./data";
import { tokenContractInventory, tokenTransactions, tokenEventTime } from "./tokenManagementQuery";
import { PiEmpty, PiHeader, PiRef } from "./PostInvestmentUi";
import { inIssuerPeriod } from "./fundsSummary";
import "./tokenManagement.css";
export type TokenSurface = { type: string; id?: string; focus?: string };
type Props = {
  state: AppState;
  tab: string;
  setDrawer: (d: TokenSurface | null) => void;
  toast: (s: string) => void;
};
type Query = {
  search: string;
  rightsType: string;
  deployment: string;
  offering: string;
  contract: string;
  kind: string;
  status: string;
  from: string;
  to: string;
  scope: string;
  category: string;
};
const defaults: Query = {
  search: "",
  rightsType: "",
  deployment: "",
  offering: "",
  contract: "",
  kind: "",
  status: "",
  from: "",
  to: "",
  scope: "transaction",
  category: "",
};
const initial = (): Query => {
  const q = new URLSearchParams(window.location.search);
  return Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, q.get(k) || v])) as Query;
};
const amount = (n?: number, unit = "") =>
  n === undefined
    ? "待核实"
    : n.toLocaleString("zh-CN", { maximumFractionDigits: 6 }) + (unit ? " " + unit : "");
export const tokenBusinessText = (s: string) =>
  s
    .replace(/Sandbox\s*/g, "")
    .replace(/模拟/g, "")
    .replace(/Unknown/g, "结果待核实");
const category = (kind: string) =>
  /分配|收益支付|利息支付|股息支付|本金偿还/.test(kind)
    ? "投后分配"
    : /转让|锁仓|解锁|处置/.test(kind)
      ? "Token存续"
      : "发行认购";
export function TokenManagement({ state, tab, setDrawer, toast }: Props) {
  const [draft, setDraft] = useState<Query>(initial),
    [query, setQuery] = useState<Query>(initial),
    [page, setPage] = useState(
      () => Number(new URLSearchParams(window.location.search).get("page")) || 1,
    );
  const contracts = tokenContractInventory(state),
    transactions = tokenTransactions(state),
    isContracts = tab === "合约管理";
  const update = (key: keyof Query, value: string) => setDraft((q) => ({ ...q, [key]: value }));
  const remember = (q: Query, p = 1) => {
    const params = new URLSearchParams();
    params.set("tab", isContracts ? "合约管理" : "交易记录");
    for (const [k, v] of Object.entries(q))
      if (v && v !== defaults[k as keyof Query]) params.set(k, v);
    if (p > 1) params.set("page", String(p));
    window.history.replaceState(window.history.state, "", "/token?" + params);
  };
  const selected = contracts.find((c) => c.id === query.contract),
    ids = selected ? new Set(selected.offerings.map((o) => o.id)) : undefined;
  const rows = contracts.filter(
    (c) =>
      (
        (state.assets.find((a) => a.id === c.offerings[0].assetId)?.name || "") +
        c.instrument?.name +
        c.offerings.map((o) => o.name).join(" ") +
        (c.contract?.address || "") +
        (c.contract?.symbol || "")
      )
        .toLowerCase()
        .includes(query.search.toLowerCase()) &&
      (!query.rightsType || c.instrument?.type === query.rightsType) &&
      (!query.deployment || c.status === query.deployment) &&
      (!query.offering || c.offerings.some((o) => o.id === query.offering)),
  );
  const txs = transactions.filter(
    (t) =>
      t.scope === query.scope &&
      (!query.contract || (!!selected && t.offeringIds.some((id) => ids?.has(id)))) &&
      (!query.offering || t.offeringIds.includes(query.offering)) &&
      (!query.kind || t.type === query.kind) &&
      (!query.status || t.status === query.status) &&
      (!query.category || category(t.type) === query.category) &&
      ((!query.from && !query.to) || inIssuerPeriod(t.at || "", query.from, query.to)) &&
      (t.hash + " " + t.sourceRefs.join(" ") + " " + JSON.stringify(t.events))
        .toLowerCase()
        .includes(query.search.toLowerCase()),
  );
  const total = isContracts ? rows.length : txs.length,
    pages = Math.max(1, Math.ceil(total / 12)),
    current = Math.min(Math.max(1, page), pages);
  const open = (surface: TokenSurface) => {
    remember(query, current);
    setDrawer(surface);
  };
  return (
    <div className="token-module">
      <PiHeader
        title={isContracts ? "合约管理" : "交易记录"}
        description={
          isContracts
            ? "查看权益Token、各期认购及投后分配的合约关系"
            : "查询发行、Token存续及投后分配的交易与业务结果"
        }
      />
      <div className="token-environment" role="note">
        测试环境<span>本页为只读查询；测试记录与缺源状态均按原始依据保留。</span>
      </div>
      <form
        className="token-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.from && draft.to && draft.from > draft.to)
            return toast("开始日期不得晚于结束日期");
          setQuery({ ...draft });
          setPage(1);
          remember(draft);
        }}
      >
        <input
          aria-label="Token关键词"
          value={draft.search}
          onChange={(e) => update("search", e.target.value)}
          placeholder={isContracts ? "资产、权益、Token或合约地址" : "Hash、订单、批次或原请求"}
        />
        {isContracts ? (
          <>
            <label>
              权益类型
              <select
                aria-label="Token权益类型"
                value={draft.rightsType}
                onChange={(e) => update("rightsType", e.target.value)}
              >
                <option value="">全部类型</option>
                {["收益参与权", "债权", "股权"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              部署状态
              <select
                aria-label="合约部署状态"
                value={draft.deployment}
                onChange={(e) => update("deployment", e.target.value)}
              >
                <option value="">全部状态</option>
                {[...new Set(contracts.map((c) => c.status))].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <>
            <label>
              项目 / 合约
              <select
                aria-label="交易合约范围"
                value={draft.contract}
                onChange={(e) => update("contract", e.target.value)}
              >
                <option value="">全部授权项目</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.instrument?.name || c.offerings[0].name} ·{" "}
                    {c.contract?.symbol || c.offerings[0].id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              交易类型
              <select
                aria-label="交易类型"
                value={draft.kind}
                onChange={(e) => update("kind", e.target.value)}
              >
                <option value="">全部类型</option>
                {[...new Set(transactions.map((t) => t.type))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              状态
              <select
                aria-label="交易状态"
                value={draft.status}
                onChange={(e) => update("status", e.target.value)}
              >
                <option value="">全部状态</option>
                {[...new Set(transactions.map((t) => t.status))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <details>
          <summary>更多筛选</summary>
          <div className="token-more-filters">
            <label>
              发行期次
              <select
                aria-label="Token发行期次"
                value={draft.offering}
                onChange={(e) => update("offering", e.target.value)}
              >
                <option value="">全部期次</option>
                {state.offerings.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            {!isContracts && (
              <>
                <label>
                  业务分类
                  <select
                    value={draft.category}
                    onChange={(e) => update("category", e.target.value)}
                  >
                    <option value="">全部分类</option>
                    {["发行认购", "Token存续", "投后分配"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label>
                  开始日期
                  <input
                    aria-label="交易开始日期"
                    type="date"
                    value={draft.from}
                    onChange={(e) => update("from", e.target.value)}
                  />
                </label>
                <label>
                  结束日期
                  <input
                    aria-label="交易结束日期"
                    type="date"
                    value={draft.to}
                    onChange={(e) => update("to", e.target.value)}
                  />
                </label>
              </>
            )}
          </div>
        </details>
        <span className="token-toolbar-buttons">
          <button className="btn primary" type="submit">
            查询
          </button>
          <button
            className="btn secondary"
            type="button"
            onClick={() => {
              setDraft({ ...defaults });
              setQuery({ ...defaults });
              setPage(1);
              remember({ ...defaults });
            }}
          >
            重置
          </button>
        </span>
      </form>
      {!isContracts && (
        <div className="token-query-switch" role="group" aria-label="交易记录范围">
          {[
            ["transaction", "已记录交易"],
            ["pending", "待处理与业务记录"],
          ].map(([v, label]) => (
            <button
              className={"btn " + (query.scope === v ? "primary" : "secondary")}
              key={v}
              onClick={() => {
                const q = { ...query, scope: v };
                setQuery(q);
                setDraft(q);
                setPage(1);
                remember(q);
              }}
            >
              {label}
            </button>
          ))}
          <span>
            {query.scope === "pending"
              ? "尚无可信Hash或网络的记录不作为已发生链上交易"
              : "按网络和Hash归组，一笔交易一行"}
          </span>
        </div>
      )}
      <div className="card table-card">
        <div className="table-wrap">
          <table className={isContracts ? "token-contract-table" : "token-transaction-table"}>
            <thead>
              <tr>
                {(isContracts
                  ? [
                      "资产 / 权益 Token",
                      "Token合约地址",
                      "累计发行数量",
                      "当前有效Token数量",
                      "关联发行期次",
                      "合约部署状态",
                      "操作",
                    ]
                  : [
                      "交易时间",
                      "关联项目及发行期次",
                      "交易类型",
                      "Token数量",
                      "USDT金额",
                      "交易Hash",
                      "交易状态",
                      "查看详情",
                    ]
                ).map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isContracts
                ? rows.slice((current - 1) * 12, current * 12).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <b>{c.contract?.name || c.instrument?.name || "权益引用待核实"}</b>
                        <small>
                          {state.assets.find((a) => a.id === c.offerings[0].assetId)?.name}
                        </small>
                        {c.contract?.symbol ? (
                          <small>{c.contract.symbol}</small>
                        ) : (
                          <small>{c.offerings[0].id} · 独立待核实引用</small>
                        )}
                      </td>
                      <td>
                        {c.contract?.address ? (
                          <PiRef value={c.contract.address} toast={toast} />
                        ) : (
                          <span>未记录</span>
                        )}
                      </td>
                      <td className="token-number">{amount(c.minted)}</td>
                      <td className="token-number">{amount(c.current)}</td>
                      <td>{c.offerings.length} 期</td>
                      <td>
                        <b className={/失败|核实/.test(c.status) ? "token-attention" : ""}>
                          {c.status}
                        </b>
                        {c.issues.length > 0 && <small>{c.issues[0]}</small>}
                      </td>
                      <td>
                        <div className="token-actions">
                          <button
                            className="btn secondary"
                            onClick={() => open({ type: "contract-detail", id: c.id })}
                          >
                            查看详情
                          </button>
                          <button
                            className="token-link"
                            onClick={() =>
                              setDrawer({
                                type: "token-transactions",
                                focus: new URLSearchParams({ contract: c.id }).toString(),
                              })
                            }
                          >
                            关联交易
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                : txs.slice((current - 1) * 12, current * 12).map((t) => (
                    <tr key={t.id}>
                      <td>
                        <time>{tokenEventTime(t.at)}</time>
                        <small>UTC+8{t.scope === "pending" ? " · 原记录时间" : ""}</small>
                      </td>
                      <td>
                        {t.offeringIds.map((id) => (
                          <div key={id}>
                            {state.offerings.find((o) => o.id === id)?.name || id}
                            <small>{id}</small>
                          </div>
                        ))}
                      </td>
                      <td>{t.type}</td>
                      <td className="token-number">
                        {t.events.some((e) => e.kind.includes("Token"))
                          ? amount(t.tokenAmount)
                          : "—"}
                      </td>
                      <td className="token-number">
                        {t.usdtMinor !== undefined ? (
                          amount(t.usdtMinor / 1e6)
                        ) : t.requestedMinor !== undefined ? (
                          <span>
                            {amount(t.requestedMinor / 1e6)}
                            <small>请求金额，非已付</small>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {t.hash ? <PiRef value={t.hash} toast={toast} /> : <span>未记录</span>}
                      </td>
                      <td>
                        <b className={/失败|核实/.test(t.status) ? "token-attention" : ""}>
                          {t.status}
                        </b>
                        {t.issues.length > 0 && <small>核对待关注</small>}
                      </td>
                      <td>
                        <button
                          className="btn secondary"
                          onClick={() => open({ type: "token-transaction-detail", id: t.id })}
                        >
                          查看详情
                        </button>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!total && (
            <PiEmpty
              text={
                isContracts
                  ? "没有匹配的合约；未创建部署任务的普通草稿不在此列示。"
                  : "当前范围暂无记录，请调整筛选或查看待处理与业务记录。"
              }
            />
          )}
        </div>
      </div>
      <div className="token-pagination">
        <span>共 {total} 条</span>
        <button
          className="btn secondary"
          disabled={current <= 1}
          onClick={() => {
            setPage(current - 1);
            remember(query, current - 1);
          }}
        >
          上一页
        </button>
        <span>
          {current} / {pages}
        </span>
        <button
          className="btn secondary"
          disabled={current >= pages}
          onClick={() => {
            setPage(current + 1);
            remember(query, current + 1);
          }}
        >
          下一页
        </button>
      </div>
    </div>
  );
}
