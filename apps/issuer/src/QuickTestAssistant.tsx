import { useState } from "react";
import { testHostEnabled } from "./testHost";
import { jointTestEnabled } from "./jointTestState";
import { AppState, companyDemo } from "./data";
import { refreshSandboxSale } from "./issuerModule02";
import { activeDemoIssuer } from "./IssuerDemoAccess";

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
    if (!window.confirm('恢复当前演示场景？这会清除关联的 Issuer、V、M 演示操作记录。')) return;
    for (const key of Object.keys(localStorage)) if (/^(rwa-mock-|rwa-demo-balance:|rwa-demo-charge:|rwa-demo-credit:|rwa-demo-payment-outcome:|rwa-demo-claim-outcome:|rwa-v11-joint-|rwa-v11-demo-business-date)/.test(key)) localStorage.removeItem(key);
    const issuer = activeDemoIssuer();
    if (issuer) localStorage.removeItem(`rwa-v11-demo-issuer:${issuer}`);
    localStorage.removeItem('rwa-issuer-state-v4');
    location.reload();
  };

  return <div className="quick-test-assistant">
    {open && <section className="quick-test-panel" aria-label="演示助手">
      <header><div><strong>演示助手</strong><small>{state.company?.name || '新企业'}</small></div><button type="button" onClick={() => setOpen(false)} aria-label="关闭">×</button></header>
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
