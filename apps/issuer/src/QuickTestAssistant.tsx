import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { testHostEnabled } from "./testHost";
import { jointTestEnabled } from "./jointTestState";
import { AppState, companyDemo, emptyState } from "./data";
import { refreshSandboxSale } from "./issuerModule02";
import { activeDemoIssuer, enterDemoIssuer } from "./IssuerDemoAccess";
import { ACCEPTANCE_TENANT, acceptanceSandbox } from './acceptanceSandbox';
import { cedarDemoState } from './cedarDemoState';
import { appendFinalClosureScenarios } from './finalClosureScenarios';
import { appendPostInvestmentScenarios } from './postInvestmentScenarios';
import { ISSUER_STORAGE_KEY, serializeIssuerState } from './issuerModule01';

const templates = [
  { form: 'asset-create', label: '填写资产资料', event: 'rwa-demo-fill-asset' },
  { form: 'instrument-create', label: '填写权益结构', event: 'rwa-demo-fill-instrument' },
  { form: 'offering-create', label: '填写发行方案', event: 'rwa-demo-fill-offering' },
];

export function TemplateAssistant({ form, onCreateAsset }: { form?: string; onCreateAsset?: () => void }) {
  const [open, setOpen] = useState(false);
  const template = templates.find(item => item.form === form);
  return (
    <div className="template-assistant" onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false);
    }}>
      {open && (
        <section className="quick-test-panel" aria-label="演示助手">
          <header>
            <strong>演示助手</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="关闭演示助手"><X size={16} /></button>
          </header>
          <p>支持住宅物业、企业借款债权和非上市企业普通股权。新建资产、权益结构或发行方案时，点击左下角即可填写当前表单。</p>
          {onCreateAsset && <div className="quick-test-actions">
            <button type="button" onClick={onCreateAsset}>前往创建资产</button>
          </div>}
        </section>
      )}
      <button className="quick-test-toggle" type="button"
        title={template?.label || '演示助手'}
        aria-label={template ? '演示助手 · ' + template.label : '演示助手'}
        aria-expanded={template ? undefined : open}
        onClick={() => {
          if (template) window.dispatchEvent(new Event(template.event));
          else setOpen(value => !value);
        }}>
        <Sparkles size={16} />
        <span>演示助手</span>
        {template && <span className="template-action">{template.label}</span>}
      </button>
    </div>
  );
}

type Props = {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  toast: (message: string) => void;
};

export function QuickTestAssistant({ state, setState, toast }: Props) {
  const [open, setOpen] = useState(false);
  if (!testHostEnabled() || !jointTestEnabled(localStorage, window.location.hostname)) return null;

  const fillCompany = () => {
    setState(current => ({
      ...current,
      company: Object.fromEntries(Object.entries(companyDemo).map(([key, value]) => [
        key,
        current.company?.[key as keyof typeof companyDemo] || value,
      ])) as typeof companyDemo,
      kybStatus: current.kybStatus === "未创建" ? "草稿" : current.kybStatus,
      kybStep: Math.max(current.kybStep || 0, 1),
      kybFiles: current.kybFiles.length ? current.kybFiles : ["DEMO_Business_License.pdf", "DEMO_UBO_Declaration.pdf"],
    }));
    toast("已填入企业演示资料");
  };

  const setKyb = (status: AppState["kybStatus"]) => {
    setState(current => ({
      ...current,
      company: current.company || { ...companyDemo },
      kybStatus: status,
      kybStep: 5,
      kybApplication: current.kybApplication || "KYB-DEMO-260018",
      wallets: status === "已通过" && !current.wallets.length ? [{ id: 'WAL-DEMO-NEW', name: '企业 MPC 钱包', type: 'MPC 钱包', address: '0x1111111111111111111111111111111111111111', network: 'OP Mainnet', status: '已验证', isDefault: true }] : current.wallets,
    }));
    toast(`KYB 已切换为：${status}`);
  };

  const markFilesReady = () => {
    setState(current => ({
      ...current,
      assets: current.assets.map(asset => ({
        ...asset,
        files: asset.files?.map(file => ({ ...file, status: "可引用" as const })),
      })),
      instruments: current.instruments.map(instrument => ({
        ...instrument,
        files: instrument.files?.map(file => ({ ...file, status: "可引用" as const })),
        spv: instrument.spv ? {
          ...instrument.spv,
          registrationFile: { ...instrument.spv.registrationFile, status: "可引用" as const },
          assetAuthorityFile: { ...instrument.spv.assetAuthorityFile, status: "可引用" as const },
          rightsFile: { ...instrument.spv.rightsFile, status: "可引用" as const },
        } : undefined,
      })),
      offerings: current.offerings.map(offering => ({
        ...offering,
        disclosureFiles: offering.disclosureFiles?.map(file => ({ ...file, status: "可引用" as const })),
      })),
      mockEvidenceFiles: current.mockEvidenceFiles.map(file => ({ ...file, status: "可引用" as const })),
    }));
    toast("待处理文件已标记为可引用");
  };

  const verifyWallets = () => {
    const pending = state.wallets.some(wallet => wallet.status === "待验证" || wallet.status === "生成中");
    if (!pending) return toast("当前没有待处理钱包");
    setState(current => ({
      ...current,
      wallets: current.wallets.map(wallet =>
        wallet.status === "待验证" || wallet.status === "生成中" ? { ...wallet, status: "已验证" } : wallet,
      ),
    }));
    toast("待处理钱包已验证");
  };

  const setDate = (date: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    localStorage.setItem('rwa-v11-demo-business-date', date);
    setState(current => refreshSandboxSale(current, date));
    toast(`演示业务日期：${date}`);
  };
  const moveDate = (days: number) => {
    const date = new Date(`${state.sandboxClock || '2026-12-06'}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    setDate(date.toISOString().slice(0, 10));
  };
  const reset = () => {
    const issuer = activeDemoIssuer();
    if (!issuer) return toast('请先选择一个 Sandbox 演示账号');
    if (!window.confirm(`恢复当前 Issuer Sandbox 场景（${issuer}）？仅替换本账号的企业及业务演示记录；不会清除其他账号、旧工作区或 V/M 数据。恢复前会保留当前完整备份。`)) return;
    const raw = localStorage.getItem(ISSUER_STORAGE_KEY);
    const backup = `rwa-v11-issuer-backup:${issuer}:${Date.now()}`;
    try {
      if (raw) localStorage.setItem(backup, raw);
      const next = issuer === ACCEPTANCE_TENANT ? acceptanceSandbox() : issuer === 'cedar-demo' ? cedarDemoState() : structuredClone(emptyState);
      const saved = serializeIssuerState(next);
      localStorage.setItem(`rwa-v11-demo-issuer:${issuer}`, saved);
      localStorage.setItem(ISSUER_STORAGE_KEY, saved);
      if (next.sandboxClock) localStorage.setItem('rwa-v11-demo-business-date', next.sandboxClock);
      else localStorage.removeItem('rwa-v11-demo-business-date');
      sessionStorage.removeItem('rwa-issuer-detail-route');
      location.href = '/issuer';
    } catch { toast('恢复未完成；请检查浏览器存储空间。原始备份保留，不清除现有记录。'); }
  };

  return <div className="quick-test-assistant">
    {open && <section className="quick-test-panel" aria-label="演示助手">
      <header><div><strong>Sandbox · 演示助手</strong><small>{state.company?.name || '新企业'}</small></div><button type="button" onClick={() => setOpen(false)} aria-label="关闭演示助手">×</button></header>
      <div className="quick-test-section"><b>标准验收场景</b><p>仅为本地模拟；不产生真实支付、登记或链上操作。</p><button type="button" onClick={() => enterDemoIssuer(ACCEPTANCE_TENANT)}>切换 V1.1 标准验收数据</button><button type="button" onClick={() => { try { const next = appendFinalClosureScenarios(state); setState(next); toast(next === state ? '最终收口场景已存在，未重复添加' : '已增量添加最终收口场景，原记录保留'); } catch (error) { toast(error instanceof Error ? error.message : '添加未完成'); } }}>添加最终收口场景</button></div>
      <div className="quick-test-section"><button type="button" onClick={()=>{try{const next=appendPostInvestmentScenarios(state);setState(next);toast(next===state?'投后场景已存在，未重复添加':'已增量添加投后部分、全额、多期及缺源场景；历史记录保留');}catch(e){toast(String(e));}}}>添加 PI 投后场景</button><p>PIO-PART：5%+5%；PIO-MULTI-A/B：6%+4%；PIO-FULL：100%。登记日2026-12-12，收益证明PI-RENT-PROOF。新增交付缺完整链上资金证据，按待核实显示。</p></div>
      <div className="quick-test-section"><b>企业资料与审核</b><div className="quick-test-actions"><button type="button" onClick={fillCompany}>填充企业资料</button><button type="button" onClick={() => setKyb("审核中")}>审核中</button><button type="button" onClick={() => setKyb("待补件")}>待补件</button><button type="button" onClick={() => setKyb("已通过")}>KYB 通过</button></div></div>
      <div className="quick-test-section"><b>套餐</b><div className="quick-test-actions"><button type="button" onClick={() => { setState(current => ({ ...current, plan: "Free" })); toast("套餐已切换为 Free"); }}>Free</button><button type="button" onClick={() => { setState(current => ({ ...current, plan: "Standard", planEnd: "2027-11-13" })); toast("套餐已切换为 Standard"); }}>Standard</button></div></div>
      <div className="quick-test-section"><b>资料与钱包</b><div className="quick-test-actions"><button type="button" onClick={markFilesReady}>文件可引用</button><button type="button" onClick={verifyWallets}>钱包已验证</button></div></div>
      <div className="quick-test-section"><b>当前资产与权益表单</b><div className="quick-test-actions"><button type="button" onClick={() => window.dispatchEvent(new Event('rwa-demo-fill-asset'))}>填充当前资产模板</button><button type="button" onClick={() => window.dispatchEvent(new Event('rwa-demo-fill-instrument'))}>填充当前权益模板</button></div></div>
      <div className="quick-test-section"><b>当前发行表单</b><div className="quick-test-actions"><button type="button" onClick={() => window.dispatchEvent(new Event('rwa-demo-fill-offering'))}>填充发行方案</button></div></div>
      <div className="quick-test-section"><b>演示业务日期</b><div className="quick-test-fields"><input type="date" value={state.sandboxClock || '2026-12-06'} onChange={event => setDate(event.target.value)} onBlur={event => setDate(event.target.value)} /></div><div className="quick-test-actions"><button type="button" onClick={() => moveDate(1)}>前进一天</button><button type="button" onClick={() => moveDate(30)}>前进一个月</button><button type="button" onClick={() => setDate(new Date().toISOString().slice(0, 10))}>恢复今天</button></div></div>
      <div className="quick-test-section"><button type="button" onClick={reset}>恢复演示场景</button></div>
    </section>}
    <button className="quick-test-toggle" type="button" onClick={() => setOpen(value => !value)} aria-expanded={open}><span aria-hidden="true">✦</span><span>演示助手</span><span aria-hidden="true">{open ? "×" : "＋"}</span></button>
  </div>;
}
