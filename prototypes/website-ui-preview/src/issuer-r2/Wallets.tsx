import { useEffect, useState, type FormEvent } from 'react';
import { addOwnWallet, ensureBusiness, setDefaultWallet, unbindOwnWallet, useBusiness, type OwnWallet } from './data/business';

const statusText = { opening: '开通中', ready: '可用', failed: '开通异常', pending: '待验证', verified: '已验证', unbound: '已解绑' };
const dateText = (value: string | null) => value ? new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '—';
export function Wallets({ email, legacyAddress }: { email: string; legacyAddress: string | null }) {
  const data = useBusiness(email);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [confirmUnbind, setConfirmUnbind] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  useEffect(() => ensureBusiness(email, legacyAddress), [email, legacyAddress]);
  const active = data.ownWallets.filter(wallet => wallet.status !== 'unbound');
  const selectedWallet: OwnWallet | undefined = data.ownWallets.find(wallet => wallet.id === selected);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = addOwnWallet(email, name, address.trim());
    if (message) { setError(message); return; }
    setError(''); setFeedback('钱包地址已登记，完成控制权验证后即可使用。'); setName(''); setAddress(''); setAdding(false);
  };
  const chooseDefault = (id: string) => {
    const message = setDefaultWallet(email, id);
    if (message) setError(message);
    else { setError(''); setFeedback('默认钱包已更新，不影响已有发行的收款地址。'); }
  };
  const unbind = () => {
    if (!selectedWallet) return;
    const message = unbindOwnWallet(email, selectedWallet.id);
    if (message) setError(message);
    else { setError(''); setFeedback('自有钱包已解绑，历史记录仍保留。'); setSelected(null); }
    setConfirmUnbind(false);
  };
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); setFeedback('钱包地址已复制。'); }
    catch { setError('复制失败，请手动选择完整地址。'); }
  };
  return <div className="r2-business-stack">
    <section className="r2-business-card"><div className="r2-card-heading"><div><span className="r2-kicker">企业钱包</span><h2>钱包管理</h2><p>系统分配的企业钱包与已验证的自有钱包可用于发行方案选择。默认钱包只作为新方案的预选项。</p></div><button className="r2-primary" type="button" onClick={() => { setAdding(true); setError(''); }}>添加自有钱包</button></div>
      {data.mpcStatus === 'opening' && <p className="r2-info-banner">企业钱包正在开通。开通完成前不可用于发行收款。</p>}
      {data.mpcStatus === 'failed' && <p className="r2-error" role="alert">企业钱包开通异常。认证状态与 Free 权益不受影响，请联系支持处理。</p>}
      <div className="r2-wallet-list"><div className="r2-wallet-row"><div><strong>企业 MPC 钱包</strong><small>系统分配 · OP Mainnet</small></div><div><span className="r2-pill">{statusText[data.mpcStatus]}</span>{data.defaultWalletId === 'mpc' && <span className="r2-pill good">默认</span>}</div><code>{data.mpcStatus === 'ready' ? data.mpcAddress : '地址待开通'}</code><div className="r2-row-actions"><button type="button" onClick={() => setSelected('mpc')}>查看详情</button>{data.mpcStatus === 'ready' && data.defaultWalletId !== 'mpc' && <button type="button" onClick={() => chooseDefault('mpc')}>设为默认</button>}</div></div>
      {active.map(wallet => <div className="r2-wallet-row" key={wallet.id}><div><strong>{wallet.name || '自有钱包'}</strong><small>自有钱包 · OP Mainnet</small></div><div><span className="r2-pill">{statusText[wallet.status]}</span>{data.defaultWalletId === wallet.id && <span className="r2-pill good">默认</span>}</div><code>{wallet.address}</code><div className="r2-row-actions"><button type="button" onClick={() => setSelected(wallet.id)}>查看详情</button>{wallet.status === 'verified' && data.defaultWalletId !== wallet.id && <button type="button" onClick={() => chooseDefault(wallet.id)}>设为默认</button>}</div></div>)}</div>
      {!active.length && <p className="r2-muted">尚未添加自有钱包。</p>}
    </section>
    {data.ownWallets.some(wallet => wallet.status === 'unbound') && <section className="r2-business-card"><h3>历史绑定记录</h3><p className="r2-muted">已解绑的钱包保留地址与绑定事实，不再用于新的发行方案。</p>{data.ownWallets.filter(wallet => wallet.status === 'unbound').map(wallet => <div className="r2-history-row" key={wallet.id}><span>{wallet.name || '自有钱包'} · {wallet.address}</span><span>已解绑</span></div>)}</section>}
    {feedback && <p className="r2-notice" role="status">{feedback}</p>}{error && <p className="r2-error" role="alert">{error}</p>}
    {adding && <div className="r2-business-modal"><section role="dialog" aria-modal="true" aria-label="添加自有钱包"><h2>添加自有钱包</h2><p>请登记 OP Mainnet 的 EVM 地址。完成钱包控制权验证后，才能设置为默认钱包。</p><form onSubmit={submit}><label>钱包名称（选填）<input value={name} onChange={event => setName(event.target.value)} maxLength={50} /></label><label>钱包地址（必填）<input value={address} onChange={event => setAddress(event.target.value)} placeholder="0x…" autoComplete="off" /></label><div className="r2-modal-actions"><button className="r2-secondary" type="button" onClick={() => setAdding(false)}>取消</button><button className="r2-primary" type="submit">登记并等待验证</button></div></form>{error && <p className="r2-error" role="alert">{error}</p>}</section></div>}
    {selected && <div className="r2-business-modal"><section role="dialog" aria-modal="true" aria-label="钱包详情"><h2>{selected === 'mpc' ? '企业 MPC 钱包' : selectedWallet?.name || '自有钱包'}</h2><dl className="r2-detail-list"><div><dt>钱包类型</dt><dd>{selected === 'mpc' ? '系统分配 MPC' : '自有钱包'}</dd></div><div><dt>网络</dt><dd>OP Mainnet</dd></div><div><dt>验证状态</dt><dd>{selected === 'mpc' ? statusText[data.mpcStatus] : selectedWallet ? statusText[selectedWallet.status] : '—'}</dd></div><div><dt>完整地址</dt><dd className="r2-address">{selected === 'mpc' ? data.mpcAddress || '待开通' : selectedWallet?.address}</dd></div><div><dt>绑定时间</dt><dd>{selected === 'mpc' ? '系统开通后记录' : dateText(selectedWallet?.boundAt || null)}</dd></div><div><dt>默认钱包</dt><dd>{data.defaultWalletId === selected ? '是' : '否'}</dd></div></dl><div className="r2-modal-actions"><button className="r2-secondary" type="button" onClick={() => setSelected(null)}>关闭</button>{(selected === 'mpc' ? data.mpcAddress : selectedWallet?.address) && <button className="r2-secondary" type="button" onClick={() => void copy((selected === 'mpc' ? data.mpcAddress : selectedWallet?.address) || '')}>复制地址</button>}{selected !== 'mpc' && selectedWallet?.status !== 'unbound' && <button className="r2-danger" type="button" onClick={() => setConfirmUnbind(true)}>解绑钱包</button>}</div>{error && <p className="r2-error" role="alert">{error}</p>}</section></div>}
    {confirmUnbind && <div className="r2-business-modal top"><section role="alertdialog" aria-modal="true" aria-label="确认解绑钱包"><h2>确认解绑钱包？</h2><p>已关联有效发行、或当前为默认的钱包不能解绑。历史绑定事实将保留。</p><div className="r2-modal-actions"><button className="r2-secondary" type="button" onClick={() => setConfirmUnbind(false)}>取消</button><button className="r2-danger" type="button" onClick={unbind}>确认解绑</button></div></section></div>}
  </div>;
}
