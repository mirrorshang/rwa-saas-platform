import { debtItems } from "./debtEntitlements.ts";
import { internalControlAllowed } from './testHost';
import { Fragment, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Coins as Token,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  FileText,
  Gauge,
  Globe2,
  HelpCircle,
  Home,
  Landmark,
  Layers3,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  PackageCheck,
  PanelLeftClose,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  Sparkles,
  TableProperties,
  Upload,
  UserRoundCheck,
  UsersRound,
  WalletCards,
  X,
  Zap,
} from "lucide-react";
import {
  AppState,
  Asset,
  BusinessFile,
  ExistingSpv,
  Instrument,
  Offering,
  ReturnDisclosure,
  categories,
  companyDemo,
  demoState,
  emptyState,
  formatU,
} from "./data";
import {
  ISSUER_STORAGE_KEY,
  confirmIssuerOffering,
  canEditInstrument,
  ensureProjects,
  loadIssuerState,
  nextNumericId,
  parseIssuerState,
  persistIssuerState,
  serializeIssuerState,
  type StorageIssue,
} from "./issuerModule01";
import { ACTUAL_365_FIXED, actual365MonthlyInterest } from "./actual365";
import { advanceSandboxIssuance, checkIssuanceReadiness, readinessFingerprint, refreshSandboxSale, resolveSandboxIssuance, retryFailedSandboxIssuance, sandboxBusinessDate, submitSandboxIssuance } from "./issuerModule02";
import { allocateMockOrder, approveMockInvestorKyc, createHolderSnapshot, createMockInvestor, createMockOrder, deliverMockTokens, equityOrderMoney, recordMockPayment, registerMockHolder } from "./issuerModule03";
import { confirmRentBatch, confirmRentReport, createRentBatch, createRentReport, fundClaimBatch, payMockDistributionLine, splitBySnapshot } from "./issuerModule04";
import { completeDebt, confirmDebtBatch, createDebtInterestBatch, createDebtPrincipalBatch, createDebtSchedule, disposeDebtTokens, settleDebtRegistry } from "./issuerModule05";
import { canonicalTokenMapping, isValidIsoDate, mappedUnitsPerToken, spvRoleOptions, spvRoles, v11InstrumentMissing } from "./v11Instrument";
import { instrumentCapacityView } from "./instrumentCapacityView";
import { assetDeleteIssue, deleteUnreferencedAsset, saveAssetVersion } from "./assetLifecycle";
import { deleteUnreferencedInstrument, instrumentDeleteIssue, saveInstrumentVersion } from "./instrumentLifecycle";
import { deleteUnreferencedOffering, effectiveOfferingStatus, offeringDeleteIssue } from "./offeringLifecycle";
import { checkDraftOfferingConditions, confirmAndLaunchSandboxOffering } from "./issuerOfferingLaunch";
import { receiptView, refundView } from "./fundsView";
import { holderRightsHistory } from "./holderHistory";
import { issuerWalletQr } from "./issuerWalletQr";
import { sandboxWalletBalance, setDefaultSandboxWallet, walletUnbindIssue, unbindUnusedSandboxWallet } from './sandboxWallet';
import { SandboxWalletTransfer } from './SandboxWalletTransfer';
import { OfferingLifecycleActions } from './OfferingLifecycleActions';
import { IssuerPortalDetail } from './IssuerPortalDetail';
import { effectiveOfferingPhase, effectiveOfferingEnd, offeringIsPaused, offeringPhaseLabels } from './offeringLifecycle';
import { conditionResultLabel } from './issuerOfferingLaunch';
import { issuerDate, issuerBusinessDay, issuerBusinessText, downloadCsv } from './issuerPresentation';
import { holderExportRows } from './holderExport';
import { canonicalFundPayments, fundsSummary, inIssuerPeriod, orderDisplayStatus } from './fundsSummary';
import { assetTemplates, closedLoopSubtype, type AssetTemplateName } from "./v11AssetTemplates";
import { DIRECT_EQUITY_SUBTYPE, calculateEquityDividend, equityAssetMissing, equityCapital, equityOfferingMissing, equityDisclosureFilesForTransaction, recordExternalEquityCapital, type EquityTerms, type EquityTransaction } from "./directEquity";
import { confirmEquityDividend, createEquityDividend, saveEquityDividendDraft, deleteEquityDividendDraft } from "./equityDividend";
import { publishEquityAnnouncement, saveEquityAnnouncement, type EquityAnnouncementType } from "./equityAnnouncement";
import { buildPublishedOfferingDisclosure, publicAssetFacts } from "./v11PublishedDisclosure";
import { authorizedPublicFile } from "./v11Disclosure";
import { formatResidentialMoney, normalizedResidentialDetails, residentialMoney, residentialMoneyFields, residentialMoneyIssue } from "./assetMoney";
import { assetValueBasis, assetValueDisplay } from "./assetValue";
import { amountCents, exactMinimumTokens, minimumSubscriptionIssue } from "./offeringAmount";
import { jointTestEnabled, publishJointState, submitJointListingApplication, syncJointClaimFunding, syncJointClaimRequests, syncJointIssuerOutcomes } from "./jointTestState";
import { confirmJointEquityPayment, syncJointOrders } from "./jointOrderSync";
import { submitKybApplication } from "./issuerKyb";
import { QuickTestAssistant } from "./QuickTestAssistant";
import { activeDemoIssuer, IssuerDemoAccess, leaveDemoIssuer } from "./IssuerDemoAccess";
import { demoHostEnabled } from "./testHost";

type ModuleId =
  | "dashboard"
  | "assets"
  | "portal"
  | "investors"
  | "funds"
  | "token"
  | "revenue"
  | "reports"
  | "company";
type Drawer = null | { type: string; id?: string; eventId?: string; newVersion?: boolean };

const nowLabel = () =>
  new Date().toLocaleString("zh-CN", { hour12: false }).replace(/\//g, "-").replace(/\s/g, " ");
const formatU6 = (amount: number) => `${new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 }).format(amount)} USDT`;
const paidDebtPrincipal = (state: AppState, offeringId: string, holderId?: string) => {
  const batches = state.distributions.filter(row => row.offeringId === offeringId && row.eventType === "债权本金");
  const paidMock = state.distributionPayments.filter(payment => payment.status === "已支付"
    && (!holderId || payment.holderId === holderId) && batches.some(batch => batch.id === payment.batchId && batch.calculationStatus))
    .reduce((sum, payment) => sum + payment.amount, 0);
  const legacy = batches.filter(batch => !batch.calculationStatus && batch.status === "支付完成")
    .flatMap(batch => batch.items || []).filter(line => line.status === "支付完成" && (!holderId || line.holderId === holderId))
    .reduce((sum, line) => sum + line.amount, 0);
  return paidMock + legacy;
};

const newActivity = (
  module: string,
  object: string,
  action: string,
  result = "成功",
): AppState["activities"][number] => ({
  id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  time: nowLabel(),
  module,
  object,
  action,
  result,
});

const visibleMessages = (state: AppState) =>
  state.messages.filter(
    (message) =>
      !(
        state.kybStatus === "已通过" &&
        message.target === "company" &&
        /创建企业|完成 KYB|欢迎使用/.test(`${message.title}${message.detail}`)
      ),
  );

const assetAgreedValueU = (asset: Asset) =>
  asset.subtype === "住宅物业"
    ? 0
    : asset.subtype === "单笔企业借款债权"
      ? Number(asset.details?.outstanding || asset.value || 0)
      : Number(asset.value || asset.details?.valuation || 0);

const assetAmountLabel = (asset: Asset) =>
  asset.subtype === "住宅物业"
    ? "资产约定价格"
    : asset.subtype === "单笔企业借款债权"
      ? "未偿本金"
      : "资产价值 / 规模";

const assetAmountDisplay = (asset: Asset) => {
  if (asset.subtype === "住宅物业") return formatResidentialMoney(asset, "agreedPrice");
  const amount = assetAgreedValueU(asset);
  return amount > 0 ? formatU(amount) : "未提供";
};

const assetAppraisalLabel = (asset: Asset) =>
  asset.subtype === "住宅物业"
    ? formatResidentialMoney(asset, "appraisal")
    : Number(asset.details?.valuation || asset.value || 0) > 0
      ? formatU(Number(asset.details?.valuation || asset.value))
      : "未提供";


const offeringRaised = (state: AppState, offeringId: string) => {
  const orderIds = state.orders
    .filter((order) => order.offeringId === offeringId)
    .map((order) => order.id);
  return state.payments
    .filter((payment) => orderIds.includes(payment.orderId) && payment.status === "最终匹配")
    .reduce((sum, payment) => sum + payment.received, 0);
};

const operationRows = (state: AppState): AppState["activities"] => [
  ...state.activities,
  ...state.mockEvents.map((event) => ({
    id: `MOCK-${event.id}`,
    time: event.time,
    module: "业务事件",
    object: event.detail.match(/ORD-[A-Z0-9-]+/)?.[0] || event.offeringId,
    action: event.type.replace(/Mock\s*|模拟/g, ""),
    result: event.result === "Sandbox Mock" ? "已记录" : event.result,
  })),
];

type InitialRoute = { module: ModuleId; tab: string; workspace: Drawer };

function parseRoute(): InitialRoute {
  const parts = window.location.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const detailRoutes: Record<string, { module: ModuleId; tab: string; type: string }> = {
    assets: { module: "assets", tab: "资产管理", type: "asset-detail" },
    instruments: { module: "assets", tab: "权益结构", type: "instrument-detail" },
    offerings: { module: "assets", tab: "发行管理", type: "offering-detail" },
    "issuance-readiness": { module: "assets", tab: "发行管理", type: "offering-detail" },
  };
  const detail = detailRoutes[parts[0]];
  if (detail && parts[1]) {
    return {
      module: detail.module,
      tab: detail.tab,
      workspace: { type: detail.type, id: parts[1] },
    };
  }
  if (!parts.length) {
    try {
      const restored = JSON.parse(
        sessionStorage.getItem("rwa-issuer-detail-route") || "null",
      ) as InitialRoute | null;
      if (restored?.workspace?.type.endsWith("-detail") && restored.workspace.id) return restored;
    } catch {
      sessionStorage.removeItem("rwa-issuer-detail-route");
    }
  }
  const matched = nav.find((item) => item.id === parts[0]);
  const routeModule = matched?.id || "dashboard";
  const queryTab = new URLSearchParams(window.location.search).get("tab");
  if (routeModule === "funds" && queryTab === "募集款结算")
    window.history.replaceState({}, "", "/funds?tab=" + encodeURIComponent("收款与对账") + "&notice=legacy-settlement-removed");
  if (routeModule === "investors" && queryTab === "投资者管理")
    window.history.replaceState({}, "", "/investors?tab=" + encodeURIComponent("认购订单") + "&notice=investor-list-removed");
  return {
    module: routeModule,
    tab: routeModule === "funds" && queryTab === "募集款结算" ? "收款与对账"
      : routeModule === "investors" && queryTab === "投资者管理" ? "认购订单" : queryTab || tabDefaults[routeModule],
    workspace: null,
  };
}

function routeFor(module: ModuleId, tab = tabDefaults[module]) {
  const query = tab && tab !== tabDefaults[module] ? `?tab=${encodeURIComponent(tab)}` : "";
  return module === "dashboard" ? "/" : `/${module}${query}`;
}

function detailRoute(surface: NonNullable<Drawer>) {
  const base =
    surface.type === "asset-detail"
      ? "assets"
      : surface.type === "instrument-detail"
        ? "instruments"
        : surface.type === "offering-detail"
          ? "offerings"
          : surface.type === "issuance-readiness"
            ? "issuance-readiness"
          : "";
  return base && surface.id ? `/${base}/${encodeURIComponent(surface.id)}` : "";
}

const requiredFileReady = (files: BusinessFile[] | undefined, categories: string[]) =>
  categories.every((category) =>
    files?.some((file) => file.category === category && file.status === "可引用"),
  );

function assetMissing(asset: Asset, state: AppState): string[] {
  const details = asset.details || {};
  if (asset.subtype === DIRECT_EQUITY_SUBTYPE) return equityAssetMissing(asset, state.company, state.sandboxClock);
  if (asset.assetSchemaVersion === 2 && !closedLoopSubtype(asset.subtype)) return ["该资产模板尚未完成认购、登记与投后闭环，仅可保存资料草稿"];
  if (asset.subtype === "住宅物业") {
    const fields: [string, string][] = [
      ["address", "物业地址"],
      ["propertyLayout", "户型"],
      ["area", "建筑面积"],
      ["use", "住宅用途"],
      ["occupancy", "当前使用状态"],
      ["owner", "登记权利人"],
      ["rightNature", "权利性质"],
      ["relation", "与发行企业关系"],
      ["appraisalDate", "评估日期"],
      ["appraiser", "估值机构"],
      ["leaseStart", "租约开始日期"],
      ["leaseEnd", "租约结束日期"],
      ["operator", "运营方"],
    ];
    const missing = fields.filter(([key]) => !details[key]).map(([, label]) => label);
    if (Number(details.area) <= 0) missing.push("建筑面积必须大于 0");
    for (const kind of ["agreedPrice", "appraisal", "monthlyRent", "netRent"] as const) {
      const issue = residentialMoneyIssue(asset, kind, kind !== "netRent");
      if (issue) missing.push(issue);
    }
    if (
      details.leaseStart &&
      details.leaseEnd &&
      new Date(String(details.leaseStart)) >= new Date(String(details.leaseEnd))
    )
      missing.push("租约结束日期必须晚于开始日期");
    if (!requiredFileReady(asset.files, ["权属证明", "估值依据", "租赁合同"])) {
      missing.push("权属、估值及租赁合同文件须可引用");
    }
    return missing;
  }
  if (asset.subtype === "单笔企业借款债权") {
    const fields: [string, string][] = [
      ["contractNumber", "合同编号"],
      ["signedDate", "合同签订日"],
      ["creditor", "当前债权权利人"],
      ["debtor", "债务人"],
      ["principal", "合同本金"],
      ["outstanding", "未偿本金"],
      ...(asset.assetSchemaVersion === 2 ? [["outstandingCheckedAt", "未偿余额核对时点"]] as [string, string][] : []),
      ["annualRate", "合同利率"],
      ["interestStart", "起息日"],
      ["maturity", "底层合同到期日"],
      ["repayment", "还本方式"],
      ["performance", "履约状态"],
      ["valuation", "债权估值"],
      ["valuationDate", "估值基准日"],
    ];
    const missing = fields.filter(([key]) => !details[key]).map(([, label]) => label);
    if (Number(details.outstanding) > Number(details.principal)) {
      missing.push("未偿本金不得超过合同本金");
    }
    if (Number(details.principal) <= 0) missing.push("合同本金必须大于 0");
    if (Number(details.outstanding) <= 0) missing.push("未偿本金必须大于 0");
    if (Number(details.annualRate) <= 0) missing.push("合同年利率必须大于 0");
    if (
      details.interestStart &&
      details.maturity &&
      new Date(String(details.interestStart)) >= new Date(String(details.maturity))
    )
      missing.push("底层合同到期日必须晚于起息日");
    if (details.performance === "已清偿") missing.push("已清偿债权不能作为当前发行资产");
    if (!requiredFileReady(asset.files, ["借款合同", "债权证明", "余额证明", "估值依据"])) {
      missing.push("借款合同、债权、余额及估值文件须可引用");
    }
    return missing;
  }
  return asset.name && asset.value > 0 ? [] : ["资产名称与规模"];
}

function instrumentMissing(instrument: Instrument, asset?: Asset): string[] {
  return v11InstrumentMissing(instrument, asset);
}

const nav: { id: ModuleId; label: string; icon: typeof Home; tabs?: string[] }[] = [
  { id: "dashboard", label: "工作台首页", icon: LayoutDashboard },
  { id: "assets", label: "资产与发行", icon: Landmark, tabs: ["资产管理", "权益结构", "发行管理"] },
  { id: "portal", label: "投资者门户", icon: Globe2 },
  {
    id: "investors",
    label: "投资者与认购",
    icon: UsersRound,
    tabs: ["认购订单", "持有人管理", "RWA 股东名册"],
  },
  {
    id: "funds",
    label: "资金与结算",
    icon: CircleDollarSign,
    tabs: ["收款与对账", "退款与异常"],
  },
  {
    id: "token",
    label: "Token 管理",
    icon: Token,
    tabs: ["合约管理", "Token 操作", "链上记录与对账"],
  },
  {
    id: "revenue",
    label: "收益与分配",
    icon: BarChart3,
    tabs: ["存续管理", "收益分配", "到期与退出"],
  },
  { id: "reports", label: "数据与报表", icon: TableProperties, tabs: ["业务报表", "操作记录"] },
  {
    id: "company",
    label: "企业管理",
    icon: Building2,
    tabs: ["企业资料与 KYB", "钱包管理", "套餐订阅"],
  },
];

const tabDefaults: Record<ModuleId, string> = {
  dashboard: "",
  assets: "资产管理",
  portal: "",
  investors: "认购订单",
  funds: "收款与对账",
  token: "合约管理",
  revenue: "存续管理",
  reports: "业务报表",
  company: "企业资料与 KYB",
};

function Status({ value }: { value: string }) {
  const tone = /异常|失败|未通过|到期|差异|Unknown|暂停|暂不可发行/.test(value)
    ? "danger"
    : /Ready|已通过|有效|完成|最终|一致|认购中|Standard|已验证|可用/.test(value)
      ? "success"
      : /待|处理中|审核|核验|草稿|Draft|宽限|未起算/.test(value)
        ? "warning"
        : "neutral";
  return (
    <span className={`status ${tone}`}>
      <i />
      {value}
    </span>
  );
}

function Button({
  children,
  variant = "primary",
  onClick,
  disabled,
  type = "button",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      className={`btn ${variant} ${className}`}
      onClick={onClick}
      disabled={disabled}
      type={type}
    >
      {children}
    </button>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="header-actions">{actions}</div>}
    </header>
  );
}

function Empty({
  icon: Icon = Database,
  title,
  text,
  action,
}: {
  icon?: typeof Database;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={22} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

function Toolbar({
  search,
  setSearch,
  filter,
  setFilter,
  filters = [],
  action,
}: {
  search: string;
  setSearch: (v: string) => void;
  filter?: string;
  setFilter?: (v: string) => void;
  filters?: string[];
  action?: React.ReactNode;
}) {
  return (
    <div className="toolbar">
      <label className="search">
        <Search size={16} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索名称或编号"
        />
      </label>
      {setFilter && (
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>全部状态</option>
          {filters.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      )}
      <div className="toolbar-spacer" />
      {action}
    </div>
  );
}

function Restricted({ state, goKyb }: { state: AppState; goKyb: () => void }) {
  const step = state.company ? (state.kybStatus === "已通过" ? 3 : 2) : 1;
  return (
    <div className="restricted">
      <div className="restricted-visual">
        <ShieldCheck size={38} />
        <div className="orbit o1" />
        <div className="orbit o2" />
      </div>
      <div className="eyebrow">企业准入</div>
      <h2>{state.company ? "完成企业认证后继续" : "先建立您的企业工作空间"}</h2>
      <p>
        为保护业务数据，资产发行及运营模块需在企业 KYB 通过后启用。您仍可查看全部导航和当前进度。
      </p>
      <div className="stepper compact">
        {["创建企业", "提交 KYB", "启用 Free"].map((x, i) => (
          <div className={i + 1 < step ? "done" : i + 1 === step ? "active" : ""} key={x}>
            <span>{i + 1 < step ? <Check size={14} /> : i + 1}</span>
            <b>{x}</b>
          </div>
        ))}
      </div>
      <Button onClick={goKyb}>
        {state.company ? "继续 KYB 认证" : "创建并认证企业"}
        <ArrowRight size={16} />
      </Button>
    </div>
  );
}

function App() {
  const initialRoute = parseRoute();
  const [initialLoad] = useState(() => loadIssuerState(localStorage, emptyState));
  const lastStoredRaw = useRef<string | null>(initialLoad.source === "v4" ? initialLoad.readRaw || null : null);
  const [state, setState] = useState<AppState>(() => refreshSandboxSale(initialLoad.state, localStorage.getItem('rwa-v11-demo-business-date') || initialLoad.state.sandboxClock || sandboxBusinessDate(new Date().toISOString())));
  const [storageIssue, setStorageIssue] = useState<StorageIssue | undefined>(initialLoad.issue);
  const [importError, setImportError] = useState("");
  const [module, setModule] = useState<ModuleId>(initialRoute.module);
  const [tab, setTab] = useState(initialRoute.tab);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [workspace, setWorkspace] = useState<Drawer>(initialRoute.workspace);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    if (storageIssue) return;
    const result = persistIssuerState(localStorage, state, lastStoredRaw.current);
    if (result.error) {
      let raw = "";
      try { raw = localStorage.getItem(ISSUER_STORAGE_KEY) || localStorage.getItem("rwa-issuer-state-v3") || ""; } catch { /* 读取也不可用 */ }
      setStorageIssue({ source: "write", raw, reasons: [result.error] });
    } else {
      lastStoredRaw.current = result.raw || serializeIssuerState(state);
      if (jointTestEnabled(localStorage, window.location.hostname)) publishJointState(localStorage, state);
    }
  }, [state, storageIssue]);
  useEffect(() => {
    if (!jointTestEnabled(localStorage, window.location.hostname)) return;
    const update = () => setState(current => jointTestEnabled(localStorage, window.location.hostname)
      ? syncJointClaimRequests(syncJointClaimFunding(syncJointOrders(syncJointIssuerOutcomes(
          localStorage.getItem('rwa-v11-demo-business-date') && localStorage.getItem('rwa-v11-demo-business-date') !== current.sandboxClock
            ? refreshSandboxSale(current, localStorage.getItem('rwa-v11-demo-business-date')!) : current, localStorage), localStorage), localStorage), localStorage)
      : current);
    update();
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);
  useEffect(() => {
    if (!tab) setTab(tabDefaults[module]);
  }, [module, tab]);
  useEffect(() => {
    const restoreRoute = () => {
      const route = parseRoute();
      setModule(route.module);
      setTab(route.tab);
      setWorkspace(route.workspace);
      setDrawer(null);
    };
    window.addEventListener("popstate", restoreRoute);
    return () => window.removeEventListener("popstate", restoreRoute);
  }, []);
  useEffect(() => {
    if (workspace?.type.endsWith("-detail") && workspace.id) {
      sessionStorage.setItem(
        "rwa-issuer-detail-route",
        JSON.stringify({ module, tab, workspace } satisfies InitialRoute),
      );
    }
  }, [module, tab, workspace]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const go = (id: ModuleId, nextTab?: string, replace = false) => {
    const targetTab = id === "funds" && nextTab === "募集款结算" ? "收款与对账"
      : id === "investors" && nextTab === "投资者管理" ? "认购订单" : nextTab ?? tabDefaults[id];
    setModule(id);
    setTab(targetTab);
    setMobileNav(false);
    setAccountOpen(false);
    setMessagesOpen(false);
    setDrawer(null);
    setWorkspace(null);
    sessionStorage.removeItem("rwa-issuer-detail-route");
    window.history[replace ? "replaceState" : "pushState"]({}, "", routeFor(id, targetTab));
  };
  const openSurface = (surface: Drawer) => {
    if (!surface) {
      setDrawer(null);
      return;
    }
    if (surface.type === "issuance-readiness") surface = { type: "offering-detail", id: surface.id };
    const pageTypes = [
      "asset-create",
      "asset-edit",
      "instrument-create",
      "offering-create",
      "offering-edit",
      "distribution-create",
    ];
    if (pageTypes.includes(surface.type) || surface.type.endsWith("-detail") || surface.type === "issuance-readiness") {
      setWorkspace(surface);
      setDrawer(null);
      const url = detailRoute(surface);
      if (url) window.history.pushState({}, "", url);
    } else {
      setDrawer(surface);
    }
  };
  const closeWorkspace = () => {
    if (workspace?.type === "issuance-readiness" && workspace.id) {
      openSurface({ type: "offering-detail", id: workspace.id });
      return;
    }
    if (workspace?.type === "asset-detail" || workspace?.type === "asset-edit") {
      go("assets", "资产管理");
      return;
    }
    if (workspace?.type === "instrument-detail") {
      go("assets", "权益结构");
      return;
    }
    if (
      workspace?.type === "offering-detail" ||
      workspace?.type === "offering-edit" ||
      workspace?.type === "offering-create"
    ) {
      go("assets", "发行管理");
      return;
    }
    if (workspace?.type === "distribution-detail" || workspace?.type === "distribution-create") {
      go("revenue", "收益分配");
      return;
    }
    setWorkspace(null);
  };
  const unread = visibleMessages(state).filter((m) => !m.read).length;
  const restricted = state.kybStatus !== "已通过";
  const activeMeta = nav.find((n) => n.id === module)!;
  const demoAccount = activeDemoIssuer();

  if (window.location.pathname === '/test-controls/issuer') {
    if (!internalControlAllowed()) return <main><h1>页面不可用</h1></main>;
    return <><DemoConsole state={state} setState={setState} close={() => window.parent.postMessage({type:'rwa-close-controls'},location.origin)} go={go} toast={setToast} />{toast && <p role="status" className="toast">{toast}</p>}</>;
  }
  if (storageIssue) {
    const exportOriginal = () => {
      const blob = new Blob([storageIssue.raw], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `issuer-original-${storageIssue.source}.json`;
      link.click();
      URL.revokeObjectURL(url);
    };
    return (
      <main className="business-workspace" style={{ maxWidth: 780, margin: "64px auto" }}>
        <PageHeader eyebrow="DATA RECOVERY" title="账户资料需要核对" description="原始记录已保留，当前暂不能办理业务。请导出记录并联系支持核对；取得修复后的资料文件后再导入。" />
        <div className="card" style={{ padding: 24 }}>
          <p>来源：{storageIssue.source}</p>
          {storageIssue.reasons.map((reason, index) => <p key={index}>· {reason}</p>)}
          {importError && <p className="banner danger">导入失败：{importError}</p>}
          <div className="control-row">
            <Button onClick={exportOriginal} disabled={!storageIssue.raw}>下载原始数据</Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>重新读取资料</Button>
            <label className="field">
              <span>导入修复后的数据</span>
              <input type="file" accept=".json,application/json" onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  const raw = await file.text();
                  let source: "v3" | "v4" = "v3";
                  try { source = JSON.parse(raw)?.schemaVersion === 4 ? "v4" : "v3"; } catch { /* 交由统一解析器报告 */ }
                  const result = parseIssuerState(raw, source, emptyState);
                  if (result.issue) { setImportError(result.issue.reasons.join("；")); return; }
                  if (storageIssue.raw) {
                    const backupKey = `rwa-issuer-recovery-backup-${Date.now()}-${crypto.randomUUID()}`;
                    localStorage.setItem(backupKey, storageIssue.raw);
                  }
                  setImportError("");
                  try { lastStoredRaw.current = localStorage.getItem(ISSUER_STORAGE_KEY); } catch { lastStoredRaw.current = null; }
                  setState(result.state);
                  setStorageIssue(undefined);
                } catch (error) { setImportError(String(error)); }
              }} />
            </label>
          </div>
          <p className="body-copy">原始记录将继续保留；请保存导出文件，交由支持人员核对。</p>
        </div>
      </main>
    );
  }

  return (
    <div className={`app ${collapsed ? "collapsed" : ""}`}>
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Layers3 size={20} />
          </div>
          <div>
            <strong>
              RWA<span>OS</span>
            </strong>
            <small>Issuer workspace</small>
          </div>
        </div>
        <button className="collapse" onClick={() => setCollapsed(!collapsed)}>
          <PanelLeftClose size={17} />
        </button>
        <nav>
          <div className="nav-label">业务工作区</div>
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id}>
                <button
                  className={`nav-item ${module === item.id ? "active" : ""}`}
                  onClick={() => go(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {item.tabs && <ChevronRight className="nav-chevron" size={14} />}
                </button>
                {module === item.id && item.tabs && !collapsed && (
                  <div className="subnav">
                    {item.tabs.map((t) => (
                      <button
                        className={tab === t ? "active" : ""}
                        key={t}
                        onClick={() => go(item.id, t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      <main>
        <div className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)}>
            <Menu size={20} />
          </button>
          <div className="crumb">
            <span>RWA Issuer</span>
            <ChevronRight size={13} />
            <b>{activeMeta.label}</b>
            {tab && (
              <>
                <ChevronRight size={13} />
                <b>{tab}</b>
              </>
            )}
          </div>
          <div className="topbar-actions">
            <button className="icon-btn help" onClick={() => setToast("请在企业管理核对 KYB、套餐和钱包；在资产与发行查看资料缺项。原任务结果未知时，请核对原记录，不要重复提交。")}>帮助</button>
            <button className="icon-btn notification" aria-expanded={messagesOpen} onClick={() => { setAccountOpen(false); setMessagesOpen(!messagesOpen); }}>
              消息
              {unread > 0 && <em>{unread}</em>}
            </button>
            <div className="account-control">
              <button className="account-trigger" aria-expanded={accountOpen} aria-haspopup="menu" onClick={() => { setMessagesOpen(false); setAccountOpen(!accountOpen); }}>
                <span className="account-trigger-copy"><b>{state.company?.name || "尚未创建企业"}</b><small>{demoAccount?.includes("@") ? demoAccount : "企业管理员 · 演示账号"}</small></span>
                <ChevronDown size={14} />
              </button>
              {accountOpen && <div className="account-menu" role="menu">
                <div className="account-menu-identity"><b>{state.company?.name || "尚未创建企业"}</b><small>{demoAccount?.includes("@") ? demoAccount : "演示企业账号"} · 企业管理员</small></div>
                <button role="menuitem" onClick={leaveDemoIssuer}>退出演示企业</button>
              </div>}
            </div>
            <button className="icon-btn account-exit" onClick={leaveDemoIssuer}>退出</button>
          </div>
          {messagesOpen && (
            <Messages
              state={state}
              setState={setState}
              go={go}
              close={() => setMessagesOpen(false)}
            />
          )}
        </div>
        <div className={`page ${workspace ? "has-workspace" : ""}`}>
          {workspace ? (
            <WorkspaceRouter
              workspace={workspace}
              state={state}
              setState={setState}
              close={closeWorkspace}
              openSurface={openSurface}
              go={go}
              toast={setToast}
            />
          ) : (
            <>
              {module === "dashboard" && (
                <Dashboard state={state} go={go} />
              )}
              {module !== "dashboard" && restricted && module !== "company" ? (
                <Restricted state={state} goKyb={() => go("company", "企业资料与 KYB")} />
              ) : (
                <>
                  {module === "assets" && (
                    <AssetsPage
                      key={tab}
                      state={state}
                      tab={tab}
                      setState={setState}
                      setDrawer={openSurface}
                      toast={setToast}
                    />
                  )}
                  {module === "portal" && (
                    <PortalPage
                      state={state}
                      setState={setState}
                      setDrawer={openSurface}
                      toast={setToast}
                    />
                  )}
                  {module === "investors" && (
                    <InvestorsPage key={tab} state={state} tab={tab} setDrawer={openSurface} />
                  )}
                  {module === "funds" && (
                    <FundsPage key={tab} state={state} tab={tab} setDrawer={openSurface} toast={setToast} />
                  )}
                  {module === "token" && (
                    <TokenPage state={state} tab={tab} setDrawer={openSurface} toast={setToast} />
                  )}
                  {module === "revenue" && (
                    <RevenuePage
                      state={state}
                      tab={tab}
                      setState={setState}
                      setDrawer={openSurface}
                      toast={setToast}
                    />
                  )}
                  {module === "reports" && <ReportsPage state={state} tab={tab} />}
                  {module === "company" && (
                    <CompanyPage
                      state={state}
                      tab={tab}
                      setState={setState}
                      setDrawer={openSurface}
                      toast={setToast}
                    />
                  )}
                </>
              )}
            </>
          )}
        </div>
      </main>
      {drawer && (
        <DrawerPanel
          drawer={drawer}
          state={state}
          setState={setState}
          setDrawer={openSurface}
          close={() => setDrawer(null)}
          go={go}
          toast={setToast}
        />
      )}
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
      <QuickTestAssistant state={state} setState={setState} toast={setToast} />
      {mobileNav && <div className="backdrop mobile" onClick={() => setMobileNav(false)} />}
    </div>
  );
}

function WorkspaceRouter({
  workspace,
  state,
  setState,
  close,
  openSurface,
  go,
  toast,
}: {
  workspace: NonNullable<Drawer>;
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  openSurface: (surface: Drawer) => void;
  go: (module: ModuleId, tab?: string) => void;
  toast: (message: string) => void;
}) {
  const titles: Record<string, [string, string]> = {
    "asset-create": ["创建资产", "选择资产模板并建立权属、估值和业务资料"],
    "asset-edit": ["编辑资产资料", "修改后重新运行资料检查；历史发行引用不会被覆盖"],
    "instrument-create": ["配置权益结构", "定义投资者取得的法律权利、现金流与 Token 映射"],
    "offering-create": ["创建发行方案", "配置本期发行参数、认购规则、钱包与披露资料"],
    "offering-edit": ["编辑发行方案", "保留 Asset 与 Instrument 固定引用，仅修改未确认草稿参数"],
    "distribution-create": ["创建债权应付批次", "按固定付息计划或到期本金分别建立批次"],
  };
  const meta = titles[workspace.type];
  const returnToList = () => {
    if (
      ["asset-edit", "offering-edit"].includes(workspace.type) &&
      !confirm("离开编辑页面将放弃尚未保存的修改，确认返回列表？")
    )
      return;
    close();
  };
  if (!meta) {
    return (
      <div className="business-workspace detail-workspace">
        <DrawerPanel
          inline
          drawer={workspace}
          state={state}
          setState={setState}
          setDrawer={openSurface}
          close={close}
          go={go}
          toast={toast}
        />
      </div>
    );
  }
  return (
    <div className="business-workspace">
      <div className="workspace-header">
        <button onClick={returnToList}>
          <ArrowLeft size={17} />
          返回列表
        </button>
        <div>
          <div className="eyebrow">业务工作区</div>
          <h1>{meta[0]}</h1>
          <p>{meta[1]}</p>
        </div>
      </div>
      <div className="workspace-form">
        {workspace.type === "asset-create" && (
          <CreateAsset state={state} setState={setState} close={close} toast={toast} />
        )}
        {workspace.type === "asset-edit" && (
          <CreateAsset
            state={state}
            setState={setState}
            close={close}
            toast={toast}
            existing={state.assets.find((asset) => asset.id === workspace.id)}
          />
        )}
        {workspace.type === "instrument-create" && (
          <CreateInstrument state={state} setState={setState} close={close} toast={toast} preferredAssetId={workspace.id} existing={state.instruments.find(item => item.id === workspace.id)} newVersion={workspace.newVersion} />
        )}
        {workspace.type === "offering-create" && (
          <CreateOffering state={state} setState={setState} close={close} toast={toast} preferredAssetId={workspace.id} />
        )}
        {workspace.type === "offering-edit" && (
          <CreateOffering
            state={state}
            setState={setState}
            close={close}
            toast={toast}
            existing={state.offerings.find((offering) => offering.id === workspace.id)}
          />
        )}
        {workspace.type === "distribution-create" && (
          <CreateDebtBatch state={state} setState={setState} close={close} toast={toast} kind="interest" />
        )}
      </div>
    </div>
  );
}

function Dashboard({
  state,
  go,
}: {
  state: AppState;
  go: (m: ModuleId, t?: string) => void;
}) {
  if (!state.company)
    return (
      <div>
        <div className="welcome-top">
          <span>企业管理员</span>
          <Status value="已登录" />
        </div>
        <section className="onboarding-hero">
          <div className="hero-copy">
            <div className="eyebrow">RWA ISSUANCE WORKSPACE</div>
            <h1>
              把真实世界资产，转化为
              <br />
              <em>清晰、可控的发行流程</em>
            </h1>
            <p>从企业认证到资产准备、发行、资金对账与存续管理，在一个工作区建立完整业务链路。</p>
            <div className="hero-actions">
              <Button onClick={() => go("company", "企业资料与 KYB")}>
                创建并认证企业 <ArrowRight size={16} />
              </Button>

            </div>
            <div className="trust-row">
              <span>
                <ShieldCheck size={15} />
                五步 KYB
              </span>
              <span>
                <LockKeyhole size={15} />
                进度可追踪
              </span>
              <span>
                <Activity size={15} />
                全链路可追溯
              </span>
            </div>
          </div>
          <div className="hero-orb">
            <div className="orb-core">
              <Layers3 size={34} />
            </div>
            <div className="ring r1">
              <i />
              <i />
              <i />
            </div>
            <div className="ring r2">
              <i />
              <i />
            </div>
            <div className="float-card fc1">
              <WalletCards size={18} />
              <span>
                资金对账<small>独立状态</small>
              </span>
            </div>
            <div className="float-card fc2">
              <Token size={18} />
              <span>
                Token 交付<small>独立状态</small>
              </span>
            </div>
            <div className="float-card fc3">
              <FileText size={18} />
              <span>
                权益结构<small>精确映射</small>
              </span>
            </div>
          </div>
        </section>
        <div className="onboarding-grid">
          <div className="card journey-card">
            <div className="card-title">
              <span>
                <Gauge size={18} />
                开始您的发行旅程
              </span>
              <small>0 / 4</small>
            </div>
            {[
              ["01", "创建企业工作空间", "填写企业基本资料，约 2 分钟"],
              ["02", "完成企业 KYB", "五步提交，支持补件与重提"],
              ["03", "准备首项资产", "选择适用的资产资料模板"],
              ["04", "配置权益与 Offering", "精确拆分 Token 授权容量"],
            ].map((x, i) => (
              <button
                key={x[0]}
                onClick={() => (i < 2 ? go("company", "企业资料与 KYB") : go("assets"))}
              >
                <span>{x[0]}</span>
                <div>
                  <b>{x[1]}</b>
                  <small>{x[2]}</small>
                </div>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
          <div className="card account-card">
            <div className="card-title">
              <span>
                <UserRoundCheck size={18} />
                当前账户
              </span>
              <Status value="待创建企业" />
            </div>
            <div className="account-email">
              <div>企</div>
              <div>
                <small>当前身份</small>
                <b>企业管理员</b>
              </div>
            </div>
            <div className="info-note">
              <AlertCircle size={17} />
              <p>
                <b>为什么需要企业认证？</b>
                <br />
                企业 KYB 是进入资产准备与发行模块的必要前置步骤。请先提交资料并等待审核结果。
              </p>
            </div>
          </div>
        </div>
      </div>
    );

  const raised = fundsSummary(state, {}).escrowMinor / 1_000_000;
  const matchedPayments = canonicalFundPayments(state).filter((payment) => receiptView({...state,payments:canonicalFundPayments(state)},payment).escrowStatus === '已托管（最终确认）');
  const maxMatchedPayment = Math.max(...matchedPayments.map((payment) => payment.received), 0);
  const completion = state.assets.length
    ? Math.round(
        (state.assets.filter((a) => a.status === "Ready").length / state.assets.length) * 100,
      )
    : 0;
  return (
    <div>
      <PageHeader
        eyebrow={new Date().toLocaleDateString("zh-CN")}
        title={`早上好，${state.company.name}`}
        description="这里是企业发行与运营的证据化摘要。每项数字都可回到对应业务记录。"
        actions={
          <>

            <Button onClick={() => go("assets", "发行管理")}>
              <Plus size={16} />
              新建 Offering
            </Button>
          </>
        }
      />
      {state.plan !== "Standard" && (
        <div className="banner warning">
          <AlertCircle size={18} />
          <div>
            <b>
              {state.plan === "Free"
                ? "当前为 Free：可准备企业资料与资产草稿"
                : `Standard ${state.plan}：历史数据已转为只读`}
            </b>
            <p>Free 套餐可准备企业资料与资产草稿；完成 KYB 并开通 Standard 后，方可使用发行及投资者门户功能。</p>
          </div>
          <button onClick={() => go("company", "套餐订阅")}>
            查看套餐 <ArrowRight size={14} />
          </button>
        </div>
      )}
      <div className="metric-grid">
        <div className="metric">
          <div className="metric-icon cyan">
            <Landmark size={19} />
          </div>
          <span>资产总数</span>
          <strong>{state.assets.length}</strong>
          <small>
            <b>{state.assets.filter((a) => a.status === "Ready").length}</b> 项已 Ready ·{" "}
            {completion}%
          </small>
        </div>
        <div className="metric">
          <div className="metric-icon purple">
            <Zap size={19} />
          </div>
          <span>进行中 Offering</span>
          <strong>
            {
              state.offerings.filter((o) => ['Confirmed','Published','Active','Settling'].includes(effectiveOfferingPhase(o)))
                .length
            }
          </strong>
          <small>共 {state.offerings.length} 个发行期次</small>
        </div>
        <div className="metric">
          <div className="metric-icon green">
            <CircleDollarSign size={19} />
          </div>
          <span>最终托管匹配金额</span>
          <strong>{formatU(raised)}</strong>
          <small>付款匹配不等于企业钱包到账</small>
        </div>
        <div className="metric">
          <div className="metric-icon amber">
            <UsersRound size={19} />
          </div>
          <span>有效持有人</span>
          <strong>{state.holders.filter((h) => h.registration === "登记有效").length}</strong>
          <small>
            {state.holders.filter((h) => h.reconciliation.includes("差异")).length} 项差异待处理
          </small>
        </div>
      </div>
      <div className="dashboard-layout">
        <div className="card overview-card">
          <div className="card-title">
            <span>发行运营概览</span>
            <small>与“最终托管匹配金额”使用同一付款数据源</small>
          </div>
          {matchedPayments.length ? (
            <>
              <div className="chart">
                <div className="y-labels">
                  <span>{formatU(maxMatchedPayment)}</span>
                  <span>{formatU(maxMatchedPayment / 2)}</span>
                  <span>0 USDT</span>
                </div>
                <div className="bars">
                  {matchedPayments.slice(-6).map((payment) => (
                    <div key={payment.id}>
                      <i
                        style={{
                          height: `${maxMatchedPayment ? Math.max(8, (payment.received / maxMatchedPayment) * 100) : 0}%`,
                        }}
                        title={`${payment.id} · ${formatU(payment.received)}`}
                      />
                      <span>{payment.time.slice(5, 10) || payment.id.slice(-4)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="chart-legend">
                <span>
                  <i className="blue" />
                  最终托管匹配 · 共 {formatU(raised)}
                </span>
              </div>
            </>
          ) : (
            <Empty
              title="暂无确认到账数据"
              text="尚无可统计的到账记录。请先在收款与对账中核对原付款结果。"
            />
          )}
        </div>
        <div className="card task-card">
          <div className="card-title">
            <span>需要关注</span>
            <b>
              {visibleMessages(state).filter((m) => !m.read).length +
                state.orders.filter((o) => o.status === "异常").length}
            </b>
          </div>
          {state.orders
            .filter((o) => o.status === "异常")
            .map((o) => (
              <button key={o.id} onClick={() => go("funds", "退款与异常")}>
                <span className="task-icon danger">
                  <AlertCircle size={17} />
                </span>
                <div>
                  <b>付款金额需要核对</b>
                  <small>{o.id} · 金额不符</small>
                </div>
                <ChevronRight size={15} />
              </button>
            ))}
          {state.tokens
            .filter((t) => t.status === "处理中")
            .map((t) => (
              <button key={t.id} onClick={() => go("token", "Token 操作")}>
                <span className="task-icon warning">
                  <RefreshCcw size={17} />
                </span>
                <div>
                  <b>Token 交付处理中</b>
                  <small>{t.orderId} · 等待最终性</small>
                </div>
                <ChevronRight size={15} />
              </button>
            ))}
          {state.distributions
            .filter((d) => d.status === "待注资")
            .map((d) => (
              <button key={d.id} onClick={() => go("revenue", "收益分配")}>
                <span className="task-icon cyan">
                  <CreditCard size={17} />
                </span>
                <div>
                  <b>收益批次待注资</b>
                  <small>
                    {d.period} · {formatU(d.gross)}
                  </small>
                </div>
                <ChevronRight size={15} />
              </button>
            ))}
          {!state.orders.some((o) => o.status === "异常") &&
            !state.tokens.some((t) => t.status === "处理中") &&
            !state.distributions.some((d) => d.status === "待注资") && (
              <Empty
                title="暂无运营待办"
                text="当前没有异常订单、处理中 Token 或待注资收益批次。"
              />
            )}
        </div>
      </div>
      <div className="card recent">
        <div className="card-title">
          <span>最近动态</span>
          <button onClick={() => go("reports", "操作记录")}>
            全部记录 <ArrowRight size={14} />
          </button>
        </div>
        {state.activities.slice(0, 4).map((a) => (
          <div className="activity-row" key={a.id}>
            <span className="activity-dot" />
            <div>
              <b>{a.action}</b>
              <small>
                {a.module} · {a.object}
              </small>
            </div>
            <Status value={a.result} />
            <time>{a.time}</time>
          </div>
        ))}
      </div>
    </div>
  );
}

function AssetsPage({
  state,
  tab,
  setState,
  setDrawer,
  toast,
}: {
  state: AppState;
  tab: string;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  setDrawer: (d: Drawer) => void;
  toast: (s: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("全部状态");
  const [instrumentFilter, setInstrumentFilter] = useState(() => new URLSearchParams(window.location.search).get("instrument") || "");
  if (tab === "资产管理") {
    const rows = state.assets.filter(
      (a) =>
        (a.name + a.code + a.subtype).toLowerCase().includes(search.toLowerCase()) &&
        (filter === "全部状态" || a.status === filter),
    );
    return (
      <div>
        <PageHeader
          eyebrow="ASSET CATALOG"
          title="资产管理"
          description="以独立资产档案沉淀权属、估值、相关方与版本证据。"
          actions={
            <Button onClick={() => setDrawer({ type: "asset-create" })}>
              <Plus size={16} />
              创建资产
            </Button>
          }
        />
        <div className="summary-strip">
          <span>
            <b>{state.assets.length}</b> 全部资产
          </span>
          <span>
            <b>{state.assets.filter((a) => a.status === "Ready").length}</b> Ready
          </span>
          <button onClick={() => setDrawer({ type: "catalog" })}>
            查看 7×23 分类目录 <ArrowRight size={14} />
          </button>
        </div>
        <div className="card table-card">
          <Toolbar
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            filters={["Draft", "Preparing", "Ready", "Restricted", "Archived"]}
          />
          {rows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>资产</th>
                    <th>分类</th>
                     <th>资产价值</th>
                    <th>资料状态</th>
                    <th>权益结构</th>
                    <th>Offering</th>
                    <th>最近更新</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const ins = state.instruments.find((i) => i.assetId === a.id);
                    const count = state.offerings.filter((o) => o.assetId === a.id).length;
                    return (
                      <tr key={a.id} onClick={() => setDrawer({ type: "asset-detail", id: a.id })}>
                        <td>
                          <b>{a.name}</b>
                          <small>{a.code}</small>
                        </td>
                        <td>
                          {a.category}
                          <small>{a.subtype}</small>
                        </td>
                        <td>
                           <b>{assetValueDisplay(a)}</b>
                           <small>{assetValueBasis(a)}</small>
                        </td>
                        <td>
                          <Status value={a.status} />
                        </td>
                        <td>
                          {ins ? (
                            <Status value={ins.status} />
                          ) : (
                            <span className="muted">未配置</span>
                          )}
                        </td>
                        <td>{count} 个期次</td>
                        <td>{a.updated}</td>
                        <td>
                          <ChevronRight size={15} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="没有匹配的资产" text="调整关键词或状态筛选，或创建一项新资产。" />
          )}
        </div>
      </div>
    );
  }
  if (tab === "权益结构") {
    const rows = state.instruments.filter(
      (i) =>
        (i.name + i.id + i.type).toLowerCase().includes(search.toLowerCase()) &&
        (filter === "全部状态" || i.status === filter),
    );
    return (
      <div>
        <PageHeader
          eyebrow="INSTRUMENTS"
          title="权益结构"
          description="每项 Asset 仅保留一套当前有效 Instrument；历史 Offering 始终引用冻结版本。"
          actions={
            <Button onClick={() => setDrawer({ type: "instrument-create" })}>
              <Plus size={16} />
              配置权益结构
            </Button>
          }
        />
        <div className="info-bar">
          <ShieldCheck size={17} />
          <span>
            <b>精确映射守卫已启用</b> Token 份数必须与法定权益总量精确对应，共享容量不可重复占用。
          </span>
        </div>
        <div className="card table-card">
          <Toolbar
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            filters={["Draft", "Preparing", "Ready", "Active", "Suspended", "Terminating", "Terminated"]}
          />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>权益结构</th>
                  <th>所属资产</th>
                  <th>类型 / 版本</th>
                  <th>权益授权总量</th>
                  <th>Token 容量</th>
                  <th>占用 / 剩余</th>
                  <th>状态</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const a = state.assets.find((a) => a.id === i.assetId);
                  return (
                    <tr
                      key={i.id}
                      onClick={() => setDrawer({ type: "instrument-detail", id: i.id })}
                    >
                      <td>
                        <b>{i.name}</b>
                        <small>{i.id}</small>
                      </td>
                      <td>{a?.name}</td>
                      <td>
                        {i.type}
                        <small>{i.version} · 当前有效</small>
                      </td>
                      <td>
                        <b>{i.totalRights.toLocaleString()}</b>
                        <small>{i.unit}</small>
                      </td>
                      <td>{i.tokenCap.toLocaleString()} Token</td>
                      <td>
                        <div className="capacity">
                          <span style={{ width: `${(i.used / i.tokenCap) * 100}%` }} />
                        </div>
                        <small>
                          {i.used.toLocaleString()} / {(i.tokenCap - i.used).toLocaleString()}
                        </small>
                      </td>
                      <td>
                        <Status value={i.status} />
                      </td>
                      <td>
                        <ChevronRight size={15} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!rows.length && (
              <Empty
                title="暂无权益结构"
                text="当前没有 Instrument。请先准备 Asset，再配置法律条款、经济条款和精确 Token 映射。"
              />
            )}
          </div>
        </div>
      </div>
    );
  }
  const rows = state.offerings.filter(
    (o) =>
      (o.name + o.id).toLowerCase().includes(search.toLowerCase()) &&
      (!instrumentFilter || o.instrumentId === instrumentFilter) &&
      (filter === "全部状态" || (filter==='已暂停'?offeringIsPaused(o):offeringPhaseLabels[effectiveOfferingPhase(o)]===filter)),
  );
  return (
    <div>
      <PageHeader
        eyebrow="OFFERINGS"
        title="发行管理"
        description="创建独立发行期次，绑定确定的资产、权益版本、容量与收款钱包。"
        actions={
          <>
            <Button onClick={() => setDrawer({ type: "offering-create" })}>
              <Plus size={16} />
              新建 Offering
            </Button>
          </>
        }
      />
      {instrumentFilter && <div className="info-note">当前只显示权益结构 {state.instruments.find(row => row.id === instrumentFilter)?.name || instrumentFilter} 的发行期次。<button onClick={() => {
        setInstrumentFilter("");
        const url = new URL(window.location.href);
        url.searchParams.delete("instrument");
        window.history.replaceState({}, "", url.pathname + url.search);
      }}>查看全部发行</button></div>}
      <div className="card table-card">
        <Toolbar
          search={search}
          setSearch={setSearch}
          filter={filter}
          setFilter={setFilter}
          filters={["草稿", "已确认", "已发布", "认购中", "已暂停", "已结束", "结算中", "已完成"]}
        />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>发行期次</th>
                <th>关联资产 / 权益结构</th>
                <th>发行 Token 数量</th>
                <th>每 Token 价格 / 募集目标</th>
                <th>已匹配金额 / 剩余目标</th>
                <th>认购时间</th>
                <th>认购状态</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const a = state.assets.find((a) => a.id === o.assetId);
                const i = state.instruments.find((i) => i.id === o.instrumentId);
                const orderIds = state.orders
                  .filter((order) => order.offeringId === o.id)
                  .map((order) => order.id);
                const raised = state.payments
                  .filter(
                    (payment) =>
                      orderIds.includes(payment.orderId) && payment.status === "最终匹配",
                  )
                  .reduce((sum, payment) => sum + payment.received, 0);
                const target = o.tokens * o.price;
                return (
                  <tr key={o.id} onClick={() => setDrawer({ type: "offering-detail", id: o.id })}>
                    <td>
                      <b>{o.name}</b>
                      <small>
                        {o.id} · {o.round}
                      </small>
                    </td>
                    <td>
                      {a?.name || "关联资产未找到"}
                      <small>
                        {i ? `${i.name} · ${i.type} · ${i.version}` : "关联权益结构未找到"}
                      </small>
                    </td>
                    <td>
                      <b>{o.tokens.toLocaleString()}</b>
                      <small>Token</small>
                    </td>
                    <td>
                      {formatU(o.price)}
                      <small>{o.equity?.transaction === "existing_share_transfer" ? "转让总额" : "募集目标"} {formatU(target)}</small>
                    </td>
                    <td>
                      <b>{formatU(raised)}</b>
                      <small>剩余 {formatU(Math.max(0, target - raised))}</small>
                    </td>
                    <td>
                      {o.start}
                      <small>至 {effectiveOfferingEnd(o)} · UTC+8{o.effectiveEnd ? '（已调整，详情查看留痕）' : ''}</small>
                    </td>
                    <td>
                      <Status value={effectiveOfferingStatus(o)} />
                    </td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <Empty
              title="暂无发行方案"
              text="当前没有 Offering。需先让 Asset 与 Instrument 达到 Ready，再创建发行草稿。"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function PortalPage({
  state,
  setState,
  setDrawer,
  toast,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  setDrawer: (d: Drawer) => void;
  toast: (s: string) => void;
}) {
  const [form, setForm] = useState({ ...state.portal });
  const [dirty, setDirty] = useState(false);
  const valid =
    /^(?!-)(?!.*--)[a-z0-9-]{3,32}(?<!-)$/.test(form.slug) &&
    !["admin", "api", "login", "support", "system"].includes(form.slug);
  const standard = state.plan === "Standard";
  const save = () => {
    if (!standard) return toast("开通 Standard 后可保存投资者门户配置");
    if (!form.name || !valid) return toast("请检查必填字段和 URL 前缀");
    setState((s) => ({ ...s, portal: { ...form, saved: true } }));
    setDirty(false);
    toast("门户配置已保存");
  };
  return (
    <div>
      <PageHeader
        eyebrow="INVESTOR PORTAL"
        title="投资者门户"
        description="配置企业展示信息与平台域名下的专属站点，并进入只读投资者视角预览。"
        actions={
          <Button variant="secondary" onClick={() => setDrawer({ type: "portal-preview" })}>
            <ExternalLink size={16} />
            打开完整预览
          </Button>
        }
      />
      {!standard && (
        <div className="banner warning">
          <LockKeyhole size={18} />
          <div>
            <b>Free 套餐</b>
            <p>
              Free 套餐可准备企业资料与资产草稿；完成 KYB 并开通 Standard 后，方可保存投资者门户配置。
            </p>
          </div>
        </div>
      )}
      <div className="portal-layout">
        <div className="card form-card">
          <div className="section-heading">
            <div>
              <h3>网站配置</h3>
              <p>品牌信息用于本企业的投资者门户预览。</p>
            </div>
            <Status value={state.portal.saved ? "配置已保存" : "未创建"} />
          </div>
          <div className="logo-upload">
            <div className="logo-preview">{form.logo || "星"}</div>
            <div>
              <b>企业 Logo</b>
              <small>PNG、JPG 或 SVG，建议 1:1</small>
              <Button
                variant="secondary"
                onClick={() => {
                  setForm({ ...form, logo: form.logo ? "" : "星" });
                  setDirty(true);
                }}
              >
                <Upload size={15} />
                {form.logo ? "移除" : "选择文件"}
              </Button>
            </div>
          </div>
          <label className="field">
            <span>网站展示名称 *</span>
            <input
              value={form.name}
              placeholder="例如：星河资产投资者门户"
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setDirty(true);
              }}
            />
          </label>
          <label className="field">
            <span>企业专属 URL 前缀 *</span>
            <div className="url-field">
              <input
                value={form.slug}
                placeholder="galaxy-assets"
                onChange={(e) => {
                  setForm({ ...form, slug: e.target.value.toLowerCase() });
                  setDirty(true);
                }}
              />
              <em>.issuer.example</em>
            </div>
            <small className={form.slug && !valid ? "error" : ""}>
              {form.slug
                ? valid
                  ? "地址格式有效；实际域名以服务开通结果为准"
                  : "需为 3–32 位小写字母、数字或中划线，且不可使用保留词"
                : "仅支持平台统一域名，不是自定义顶级域名"}
            </small>
          </label>
          <div className="form-actions">
            <Button
              variant="ghost"
              disabled={!dirty}
              onClick={() => {
                setForm({ ...state.portal });
                setDirty(false);
              }}
            >
              取消修改
            </Button>
            <Button disabled={!dirty} onClick={save}>
              保存配置
            </Button>
          </div>
        </div>
        <div className="card preview-mini">
          <div className="browser-bar">
            <i />
            <i />
            <i />
            <span>{form.slug || "your-company"}.issuer.example</span>
          </div>
          <div className="mini-site">
            <div className="mini-nav">
              <b>{form.logo || "星"}</b>
              <span>{form.name || "您的企业门户"}</span>
              <small>发行项目　关于企业</small>
            </div>
            <div className="mini-hero">
              <span>REAL-WORLD ASSET ACCESS</span>
              <h2>
                发现透明、可追溯的
                <br />
                真实资产机会
              </h2>
              <p>当前门户预览仅用于核对公开信息，不构成投资建议或认购邀请。</p>
            </div>
            <div className="mini-cards">
              {state.offerings
                .filter((o) => ["认购中", "待开始"].includes(o.status))
                .slice(0, 2)
                .map((o) => (
                  <div key={o.id}>
                    <small>{o.status}</small>
                    <b>{o.name}</b>
                    <span>
                      {o.equity?.transaction === "existing_share_transfer" ? "转让总额" : "募集目标"} {formatU(o.tokens * o.price)} · 已匹配{" "}
                      {formatU(offeringRaised(state, o.id))}
                    </span>
                  </div>
                ))}
            </div>
          </div>
          <button className="preview-link" onClick={() => setDrawer({ type: "portal-preview" })}>
            进入投资者视角完整预览 <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function InvestorsPage({
  state,
  tab,
  setDrawer,
}: {
  state: AppState;
  tab: string;
  setDrawer: (d: Drawer) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("全部状态");
  const [offeringFilter, setOfferingFilter] = useState(() => new URLSearchParams(window.location.search).get('offering') || "全部 Offering");
  const [assetFilter, setAssetFilter] = useState("全部资产");
  const [instrumentFilter, setInstrumentFilter] = useState("全部权益结构");
  const [rightsTypeFilter, setRightsTypeFilter] = useState("全部权益类型");
  if (tab === "RWA 股东名册") return (
    <div>
      <PageHeader eyebrow="EQUITY REGISTER" title="RWA 股东名册" description="仅记录平台实际完成登记的普通股。企业完整法定股东名册由企业或有权登记机构维护。" />
      {state.assets.filter(asset => asset.subtype === DIRECT_EQUITY_SUBTYPE).map(asset => {
        const capital = equityCapital(state, asset.id, state.sandboxClock);
        const registered = state.holders.filter(holder => state.offerings.some(offering => offering.id === holder.offeringId && offering.assetId === asset.id && offering.equity) && holder.registration === "登记有效");
        return <div className="card p-5" key={asset.id}>
          <h3>{asset.name}</h3>
          {capital ? <div className="detail-grid">
            <D label="企业当前总股本" value={`${capital.issued.toLocaleString()} 股`} />
            <D label="RWA 已登记股份" value={`${capital.registered.toLocaleString()} 股`} />
            <D label="非平台管理股份" value={`${capital.external.toLocaleString()} 股`} />
            <D label="RWA 股份占比" value={`${(capital.registered / capital.issued * 100).toFixed(4)}%`} />
            <D label="股本核对日期" value={capital.checkedAt} />
            <D label="股本及名册依据" value={`${capital.evidence.name} · v${capital.evidence.version || 1}`} />
          </div> : <div className="banner warning">股本与登记来源待核实；请核对资产详情中的总股本和股东名册证明。</div>}
          <div className="control-row"><Button variant="secondary" onClick={() => setDrawer({ type: "asset-detail", id: asset.id })}>查看股本及名册依据</Button><Button onClick={() => setDrawer({ type: "equity-capital-update", id: asset.id })}>更新股本信息</Button></div>
          {asset.capitalVersions && <div className="table-wrap"><table><thead><tr><th>股本版本有效日</th><th>当日已发行总股数</th><th>内部名册及股本证明</th></tr></thead><tbody>{asset.capitalVersions.map(version => <tr key={version.checkedAt}><td>{version.checkedAt}</td><td>{version.issuedShares.toLocaleString()} 股</td><td>{version.evidence.name} · v{version.evidence.version || 1}</td></tr>)}</tbody></table></div>}
          <div className="table-wrap"><table><thead><tr><th>平台股东</th><th>已登记股数</th><th>企业持股比例</th><th>来源渠道</th><th>登记日期</th><th>来源订单及状态</th></tr></thead><tbody>
            {registered.map(holder => { const investor = state.investors.find(row => row.id === holder.investorId); const channel = investor?.requestKey?.startsWith("joint:/m:") ? "M" : investor?.requestKey?.startsWith("joint:/v/") ? "V" : "Issuer"; return <tr key={holder.id} onClick={() => setDrawer({ type: "holder-detail", id: holder.id })}>
              <td>{investor?.name || holder.investorId}</td><td>{holder.rights.toLocaleString()} 股</td><td>{capital ? `${(holder.rights / capital.issued * 100).toFixed(6)}%` : "待核实"}</td><td>{channel}</td><td>{holder.effectiveAt?.slice(0, 10) || "待核实"}</td><td>{holder.orderId} · {holder.registration}</td>
            </tr>; })}
          </tbody></table>{!registered.length && <Empty title="暂无 RWA 股东登记" text="有效认购完成配售及股东登记后，股份才会计入本名册。" />}</div>
        </div>;
      })}
      {!state.assets.some(asset => asset.subtype === DIRECT_EQUITY_SUBTYPE) && <Empty title="暂无普通股资产" text="请先在资产管理创建企业直接持股普通股资产。" />}
    </div>
  );
  if (tab === "认购订单") {
    const rows = state.orders.filter(
      (o) =>
        (o.id + state.investors.find((i) => i.id === o.investorId)?.name)
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (filter === "全部状态" || (filter === '异常' ? o.status === '异常' || ['失败','Unknown','金额不符'].includes(o.payment) : orderDisplayStatus(o) === filter)) &&
        (offeringFilter === "全部 Offering" || o.offeringId === offeringFilter),
    );
    return (
      <div>
        <PageHeader
          eyebrow="SUBSCRIPTIONS"
          title="认购订单"
          description="按订单追踪付款托管、配售、有效登记、Mint、Token 交付与企业实际到账；各阶段独立核实。"
          actions={
            <Button variant="secondary" onClick={() => downloadCsv('已完成订单-当前筛选.csv', [['订单编号','投资者编号','Offering','申请Token','实配Token','报价USDT','托管USDT','企业到账USDT','退款USDT','整体状态'], ...rows.filter(o=>o.status==='已完成').flatMap(o=>{const p=state.payments.find(p=>p.orderId===o.id),v=p&&receiptView(state,p);return v?.receivedAmountMinor ? [[o.id,o.investorId,o.offeringId,o.requested,o.confirmed,o.amount,v.evidence!.escrowAmountMinor/1e6,v.receivedAmountMinor/1e6,refundView(p!).refundedAmountMinor/1e6,orderDisplayStatus(o)]] : [];})])}>
              <Upload size={16} />
              导出当前筛选已完成订单 CSV
            </Button>
          }
        />
        {new URLSearchParams(window.location.search).get("notice") === "investor-list-removed" &&
          <div className="banner warning">独立投资者管理页面已取消；请在订单和持有人记录中查看授权的脱敏信息。</div>}
        <div className="info-bar"><ShieldCheck size={17} /><span>历史订单的 KYC 时点快照缺失时显示未记录；当前 KYC 状态不回填历史。旧 Mock 的付款匹配和 Token 最终交付不证明企业到账。</span></div>
        <div className="card table-card">
          <Toolbar
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            filters={["待付款", "付款失败", "付款结果待核实", "付款金额异常", "待配售", "待登记", "待交付", "已完成", "异常"]}
          />
          <label>Offering <select value={offeringFilter} onChange={event => setOfferingFilter(event.target.value)}><option>全部 Offering</option>{state.offerings.map(offering => <option key={offering.id} value={offering.id}>{offering.name}</option>)}</select></label>
          <div className="table-wrap orders-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>订单 / 下单时间</th>
                  <th>投资者（脱敏）</th>
                  <th>Asset / Offering</th>
                  <th>申请 / 实配</th>
                  <th>报价 / 已核实托管</th>
                  <th>订单状态</th>
                  <th>付款 / 托管</th>
                  <th>配售 / 登记</th>
                  <th>Mint / 交付</th>
                  <th>企业到账</th>
                  <th>退款</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => {
                  const inv = state.investors.find((i) => i.id === o.investorId);
                  const off = state.offerings.find((x) => x.id === o.offeringId);
                  const payment = state.payments.find(row => row.orderId === o.id);
                  const view = payment ? receiptView(state, payment) : null;
                  const refund = payment ? refundView(payment) : null;
                  return (
                    <tr key={o.id} onClick={() => setDrawer({ type: "order-detail", id: o.id })}>
                      <td>
                        <b>{o.id}</b>
                        <small>{o.created}</small>
                      </td>
                      <td>{inv?.name || "待核实"}<small>{o.investorId}</small></td>
                      <td>
                        {off?.name}
                        <small>{state.assets.find(asset => asset.id === off?.assetId)?.name || "资产待核实"} · {o.offeringId}</small>
                      </td>
                      <td>
                        {o.requested.toLocaleString()} / {view?.allocation?.quantity.toLocaleString() || "待核实"}
                        <small>Token</small>
                      </td>
                      <td>
                        <b>{formatU(o.amount)}</b>
                        <small>{view?.escrowStatus === "已托管（最终确认）" ? formatU(view.evidence!.escrowAmountMinor / 1_000_000) : "托管金额待核实"}</small>
                      </td>
                      <td>
                        <Status value={o.status === "已完成" && view?.receiptStatus !== "企业实际到账" ? "待核实" : orderDisplayStatus(o)} />
                        {o.status === "已完成" && view?.receiptStatus !== "企业实际到账" && <small>旧 Mock 状态：已完成</small>}
                      </td>
                      <td>
                        <Status value={payment?.status || "未付款"} /><small>{view?.escrowStatus || "待核实"}</small>
                      </td>
                      <td>
                        {view?.allocationStatus || "待核实"}<small>{view?.registrationStatus || "待核实"}</small>
                      </td>
                      <td>{view?.mintStatus || "待核实"}<small>{o.delivery}</small></td>
                      <td><Status value={view?.receiptStatus || "待核实"} />{view?.receivedAmountMinor? <small>{formatU6(view.receivedAmountMinor/1e6)}</small>:null}</td>
                      <td>{refund?.status || "无记录"}{view?.allocation&&view.evidence&&<small>未配售差额 {formatU6(Math.max(0,view.evidence.escrowAmountMinor-view.allocation.quantity*(view.offering?.confirmationSnapshot?.offeringTerms.price||o.quotedPrice||0)*1e6)/1e6)}</small>}</td>
                      <td>
                        <ChevronRight size={15} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!rows.length && (
              <Empty
                title="暂无认购订单"
                text="当前没有投资者认购记录。请先确认并发布 Offering，再从投资者门户完成认购。"
              />
            )}
          </div>
        </div>
      </div>
    );
  }
  const rows = state.holders.filter(
    (h) => {
      const offering = state.offerings.find(row => row.id === h.offeringId);
      const instrument = offering?.confirmationSnapshot?.instrument || state.instruments.find(row => row.id === offering?.instrumentId);
      return (h.id + state.investors.find((i) => i.id === h.investorId)?.name)
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "全部状态" || h.registration === (filter === "已清偿" ? "模拟已清偿" : filter)) &&
      (offeringFilter === "全部 Offering" || h.offeringId === offeringFilter) &&
      (assetFilter === "全部资产" || offering?.assetId === assetFilter) &&
      (instrumentFilter === "全部权益结构" || instrument?.id === instrumentFilter) &&
      (rightsTypeFilter === "全部权益类型" || instrument?.type === rightsTypeFilter);
    },
  );
  return (
    <div>
      <PageHeader
        eyebrow="HOLDER REGISTER"
        title="持有人管理"
        description="按权益类型查看平台登记的权益、Token 表示和 Record Date 历史快照；不以 Token 余额推断法律或合同权益。"
        actions={
          <Button variant="secondary" onClick={()=>downloadCsv('issuer-holders-filtered.csv',holderExportRows(state,rows))} disabled={!rows.length}>导出当前筛选持有人 CSV</Button>
        }
      />
      <div className="metric-grid small"><div className="metric"><span>当前筛选持有人</span><strong>{rows.length}</strong></div><div className="metric"><span>登记有效</span><strong>{rows.filter(row => row.registration === "登记有效").length}</strong></div><div className="metric"><span>关联 Record Date 快照</span><strong>{state.holderSnapshots.filter(snapshot => rows.some(row => snapshot.lines.some(line => line.holderId === row.id))).length}</strong></div></div>
      <div className="card table-card">
        <Toolbar
          search={search}
          setSearch={setSearch}
          filter={filter}
          setFilter={setFilter}
          filters={["登记有效", "登记处理中", "已清偿"]}
        />
        <div className="control-row">
          <label>资产 <select value={assetFilter} onChange={event => setAssetFilter(event.target.value)}><option>全部资产</option>{state.assets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label>
          <label>权益结构 <select value={instrumentFilter} onChange={event => setInstrumentFilter(event.target.value)}><option>全部权益结构</option>{state.instruments.map(instrument => <option key={instrument.id} value={instrument.id}>{instrument.name}</option>)}</select></label>
          <label>Offering <select value={offeringFilter} onChange={event => setOfferingFilter(event.target.value)}><option>全部 Offering</option>{state.offerings.map(offering => <option key={offering.id} value={offering.id}>{offering.name}</option>)}</select></label>
          <label>权益类型 <select value={rightsTypeFilter} onChange={event => setRightsTypeFilter(event.target.value)}><option>全部权益类型</option>{["收益参与权", "股权", "债权"].map(type => <option key={type}>{type}</option>)}</select></label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>持有人</th>
                <th>Asset / Offering</th>
                <th>权益类型 / 结构</th>
                <th>登记权益</th>
                <th>Token 持有</th>
                <th>法定登记</th>
                <th>最近权益变动</th>
                <th>对账</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((h) => {
                const inv = state.investors.find((i) => i.id === h.investorId);
                const off = state.offerings.find((o) => o.id === h.offeringId);
                const instrument = off?.confirmationSnapshot?.instrument || state.instruments.find(row => row.id === off?.instrumentId);
                const unit = instrument?.type === "股权" ? "股" : instrument?.type === "债权" ? "USDT 名义本金" : instrument?.mappingSchemaVersion === 3 ? "% 收益参与比例" : instrument?.unit || "权益单位";
                return (
                  <tr key={h.id} onClick={() => setDrawer({ type: "holder-detail", id: h.id })}>
                    <td>
                      <b>{inv?.name || "持有人待核实"}</b>
                      <small>{h.investorId} · {h.id}</small>
                    </td>
                    <td>
                      {off?.name}
                      <small>{h.offeringId}</small>
                    </td>
                    <td>
                      {instrument?.type || "类型待核实"}<small>{instrument?.name || "权益结构待核实"} · {instrument?.version || "版本未记录"}</small>
                    </td>
                    <td>
                      <b>{h.rights.toLocaleString()}</b>
                      <small>{unit}</small>
                    </td>
                    <td>
                      <b>{h.tokens.toLocaleString()}</b>
                      <small>Token</small>
                    </td>
                    <td>
                      <Status value={h.registration === "模拟已清偿" ? "已清偿" : h.registration} />
                    </td>
                    <td>
                      {issuerDate(holderRightsHistory(state,h).entries.at(-1)?.at || h.settledAt || h.effectiveAt)}
                    </td>
                    <td>
                      <Status value={h.reconciliation} />
                    </td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <Empty
              title="暂无持有人记录"
              text="认购订单完成付款匹配与配售后，还需完成法定登记才会形成持有人记录。"
            />
          )}
        </div>
      </div>
      <div className="info-bar"><ShieldCheck size={17} /><span>Record Date 快照：{state.holderSnapshots.length} 份；仅纳入登记生效且日期不晚于 Record Date 的持有人。快照一经固定不随当前名单变化。</span></div>
      {state.holderSnapshots.length > 0 && <div className="card p-5"><h3>已固定的持有人快照</h3>{state.holderSnapshots.map(snapshot => <p key={snapshot.id} className="body-copy">{snapshot.id} · {snapshot.offeringId} · Record Date {snapshot.recordDate} · {snapshot.lines.length} 人 · 权益合计 {snapshot.lines.reduce((sum, line) => sum + line.rights, 0).toLocaleString()}</p>)}</div>}
    </div>
  );
}

function FundsPage({
  state,
  tab,
  setDrawer,
  toast,
}: {
  state: AppState;
  tab: string;
  setDrawer: (d: Drawer) => void;
  toast: (s: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [offeringFilter, setOfferingFilter] = useState("全部 Offering");
  const [fundStatusFilter, setFundStatusFilter] = useState("全部资金状态");
  const [refundStatusFilter, setRefundStatusFilter] = useState("全部退款状态");
  const [registrationFilter, setRegistrationFilter] = useState('全部登记状态');
  const [deliveryFilter, setDeliveryFilter] = useState('全部交付状态');
  const [syncFilter, setSyncFilter] = useState('全部同步状态');
  const [exceptionFilter, setExceptionFilter] = useState('全部异常类型');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const inPeriod = (at: string) => inIssuerPeriod(at,fromDate,toDate);
  const canonicalState={...state,payments:canonicalFundPayments(state)};
  const totals=fundsSummary(state,{offeringId:offeringFilter==='全部 Offering'?undefined:offeringFilter,from:fromDate,to:toDate});
  const fundRows = canonicalState.payments.map(payment => ({ payment, view: receiptView(canonicalState, payment) }))
    .filter(({ payment, view }) =>
      (payment.id + payment.orderId + (view.offering?.name || "") + (view.offering?.id || "") + (payment.intentId || '') + (payment.fundsEvidence?.escrowTxHash || '') + (payment.fundsEvidence?.deliveryTxHash || '') + (payment.refundEvidence?.refundIntentId || '') + (payment.refundEvidence?.txHash || '')).toLowerCase().includes(search.toLowerCase())
      && (offeringFilter === "全部 Offering" || view.offering?.id === offeringFilter))
    .sort((a,b) => b.payment.time.localeCompare(a.payment.time));
  const receiptRows = fundRows.filter(({ view, payment }) => (fundStatusFilter === '企业已到账' ? inPeriod(view.evidence?.deliveryConfirmedAt || '') : inPeriod(payment.time) || inPeriod(view.evidence?.deliveryConfirmedAt || ''))
    && (registrationFilter === '全部登记状态' || view.registrationStatus === registrationFilter)
    && (deliveryFilter === '全部交付状态' || view.mintStatus === deliveryFilter)
    && (syncFilter === '全部同步状态' || (view.evidence?.syncStatus || '待核实') === syncFilter)
    && (fundStatusFilter === "全部资金状态"
    || (fundStatusFilter === "已核实托管" && view.escrowStatus === "已托管（最终确认）")
    || (fundStatusFilter === "企业已到账" && view.receiptStatus === "企业实际到账")
    || (fundStatusFilter === "待核实" && view.receiptStatus === "待核实")));
  const exceptionRows = fundRows.filter(({ payment }) => payment.refundEvidence || !["最终匹配", "待付款"].includes(payment.status))
    .filter(({ payment }) => inPeriod(payment.refundEvidence?.lastUpdatedAt || payment.time)
      && (exceptionFilter === '全部异常类型' || refundView(payment).exceptionSource === exceptionFilter)
      && (refundStatusFilter === "全部退款状态" || refundView(payment).status === refundStatusFilter));
  const statsRows = canonicalState.payments.map(payment => ({payment,view:receiptView(canonicalState,payment)})).filter(({view}) => offeringFilter === '全部 Offering' || view.offering?.id === offeringFilter);
  const pendingEscrow = totals.pendingMinor;
  if (tab === "收款与对账")
    return (
      <div>
        <PageHeader
          eyebrow="FUNDS & RECONCILIATION"
          title="收款与对账"
          description="只读查看付款托管、配售、登记、Mint 与企业实际到账。付款匹配不代表企业到账。"
        />
        {new URLSearchParams(window.location.search).get("notice") === "legacy-settlement-removed" &&
          <div className="banner warning">V1.1 已取消募集款结算，认购款在有效登记后自动释放；请在收款与对账查看资金进度。</div>}
        <div className="info-bar"><ShieldCheck size={17} /><span>仅有同交易 Mint 和最终确认的 USDT Transfer 证据，才计入企业到账；缺少权威链上证据时显示待核实。日期按 UTC+8 事件发生时间；当前待处理托管为余额快照，不回推历史。统计随 Offering 和日期筛选，表格可叠加状态筛选。</span></div>
        {totals.issues.map(issue=><div className="banner warning" key={issue}>{issue}</div>)}
        <div className="metric-grid small"><div className="metric"><span>实际配售金额</span><strong>{formatU6(totals.allocatedMinor/1e6)}</strong><small>按配售发生时间</small></div><div className="metric"><span>最终退款金额</span><strong>{formatU6(totals.refundedMinor/1e6)}</strong><small>按退款最终记录时间</small></div><div className="metric"><span>独立外部钱包转入</span><strong>{formatU6(totals.externalMinor/1e6)}</strong><small>本企业钱包 · 独立于 Offering 认购款</small></div></div>
        <div className="metric-grid small">
          <div className="metric">
            <span>已托管并匹配金额</span>
            <strong>{formatU6(totals.escrowMinor/1e6)}</strong><small>所选期间累计 · Sandbox</small>
          </div>
          <div className="metric">
            <span>待处理托管金额</span>
            <strong>{pendingEscrow === undefined ? '待核实' : formatU(pendingEscrow/1_000_000)}</strong><small>当前快照 · {state.sandboxEscrowBalances?.asOf ? `${issuerDate(state.sandboxEscrowBalances.asOf)}（UTC+8）` : '无托管账本来源'}</small>
          </div>
          <div className="metric">
            <span>企业实际到账（已核实）</span>
            <strong>{formatU6(totals.receivedMinor/1e6)}</strong><small>按实际到账发生时间 · 最终 Transfer</small>
          </div>
          <div className="metric">
            <span>待核查异常</span>
            <strong>{statsRows.filter(row => inPeriod(row.payment.time) && (['失败','Unknown','金额不符'].includes(row.payment.status) || ['延迟','异常'].includes(row.view.evidence?.syncStatus || '') || ['unknown','failed'].includes(row.payment.refundEvidence?.status || ''))).length}</strong><small>所选期间 · 需核查付款、退款或同步</small>
          </div>
        </div>
        <div className="card table-card">
          <Toolbar search={search} setSearch={setSearch} />
          <div className="fund-filter-grid">
          <label>Offering <select value={offeringFilter} onChange={event => setOfferingFilter(event.target.value)}><option>全部 Offering</option>{state.offerings.map(offering => <option key={offering.id} value={offering.id}>{offering.name}</option>)}</select></label>
          <label>资金状态 <select value={fundStatusFilter} onChange={event => setFundStatusFilter(event.target.value)}>{["全部资金状态", "已核实托管", "企业已到账", "待核实"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>登记状态<select value={registrationFilter} onChange={e=>setRegistrationFilter(e.target.value)}>{['全部登记状态','登记有效','待核实'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>交付状态<select value={deliveryFilter} onChange={e=>setDeliveryFilter(e.target.value)}>{['全部交付状态','已最终确认','待交付','待核实'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>同步状态<select value={syncFilter} onChange={e=>setSyncFilter(e.target.value)}>{['全部同步状态','已同步','延迟','异常','待核实'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>开始日期<input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} /></label><label>结束日期<input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} /></label>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>付款 / 订单</th>
                  <th>Offering</th>
                  <th>托管 / 匹配</th>
                  <th>配售 / 登记</th>
                  <th>Mint</th>
                  <th>企业到账</th>
                  <th>同步时间</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {receiptRows.map(({ payment: p, view }) => (
                    <tr key={p.id} onClick={() => setDrawer({ type: "payment-detail", id: p.id })}>
                      <td>
                        <b>{p.id}</b>
                        <small>{p.orderId}</small>
                      </td>
                      <td>{view.offering?.name || "待核实"}<small>{view.offering?.id || "—"}</small></td>
                      <td><Status value={view.escrowStatus} /><small>匹配：{view.paymentStatus}</small></td>
                      <td>{view.allocationStatus}<small>{view.registrationStatus}</small></td>
                      <td><Status value={view.mintStatus} /></td>
                      <td><Status value={view.receiptStatus} />{view.receivedAmountMinor > 0 && <small>{formatU(view.receivedAmountMinor / 1_000_000)}</small>}</td>
                      <td>{/T.*Z$/.test(view.lastSyncedAt) ? new Date(view.lastSyncedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}) : view.lastSyncedAt}</td>
                      <td>
                        <ChevronRight size={15} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!receiptRows.length && (
              <Empty
                title="暂无收款记录"
                text="当前没有投资者付款。请先核对认购订单及付款请求，待收款结果完成核实后在此查看。"
              />
            )}
          </div>
        </div>
      </div>
    );
  if (tab === "退款与异常")
    return (
      <div>
        <PageHeader
          eyebrow="REFUNDS & EXCEPTIONS"
          title="退款与异常"
          description="只读追踪原付款、异常与平台授权退款。结果待核实时查询原任务，不重复提交。"
        />
        <div className="info-bar"><ShieldCheck size={17} /><span>退款由平台授权服务执行；Issuer 不可发起、批准、重试或手工确认退款。无权威退款交易证据时不显示退款成功。</span></div>
        <div className="card table-card">
          <Toolbar search={search} setSearch={setSearch} />
          <div className="fund-filter-grid">
          <label>Offering <select value={offeringFilter} onChange={event => setOfferingFilter(event.target.value)}><option>全部 Offering</option>{state.offerings.map(offering => <option key={offering.id} value={offering.id}>{offering.name}</option>)}</select></label>
          <label>退款状态 <select value={refundStatusFilter} onChange={event => setRefundStatusFilter(event.target.value)}>{["全部退款状态", "待核实", "待平台授权", "退款处理中", "退款结果待核实", "退款失败", "退款成功（最终确认）"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>异常类型<select value={exceptionFilter} onChange={e=>setExceptionFilter(e.target.value)}><option>全部异常类型</option>{[...new Set(fundRows.map(r=>refundView(r.payment).exceptionSource))].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>开始日期<input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} /></label><label>结束日期<input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} /></label>
          </div>
          <div className="metric-grid small"><div className="metric"><span>待核实 / 异常</span><strong>{exceptionRows.filter(row => ["待核实", "退款结果待核实"].includes(refundView(row.payment).status)).length}</strong></div><div className="metric"><span>待平台授权</span><strong>{exceptionRows.filter(row => refundView(row.payment).status === "待平台授权").length}</strong></div><div className="metric"><span>退款处理中</span><strong>{exceptionRows.filter(row => refundView(row.payment).status === "退款处理中").length}</strong></div><div className="metric"><span>已核实退款金额</span><strong>{formatU(exceptionRows.reduce((sum, row) => sum + refundView(row.payment).refundedAmountMinor, 0) / 1_000_000)}</strong></div></div>
          {exceptionRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>原付款 / 订单</th>
                    <th>Offering</th>
                    <th>异常来源</th>
                    <th>原托管金额</th>
                    <th>退款意图 / 授权</th>
                    <th>退款资格</th>
                    <th>退款状态</th>
                    <th>已核实退款</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {exceptionRows.map(({ payment: p, view }) => (
                      <tr
                        key={p.id}
                        onClick={() => setDrawer({ type: "payment-detail", id: p.id })}
                      >
                        <td>
                          <b>{p.id}</b>
                          <small>{p.orderId}</small>
                        </td>
                        <td>{view.offering?.name || "待核实"}</td>
                        <td>
                          <Status value={refundView(p).exceptionSource} />
                        </td>
                        <td>{view.escrowStatus === "已托管（最终确认）" ? formatU(view.evidence!.escrowAmountMinor / 1_000_000) : "待核实"}</td>
                        <td>{refundView(p).intentId}<small>{refundView(p).authorization}</small></td>
                        <td>{refundView(p).eligibility}</td>
                        <td><Status value={refundView(p).status} /></td>
                        <td>{refundView(p).refundedAmountMinor ? formatU(refundView(p).refundedAmountMinor / 1_000_000) : "—"}</td>
                        <td>
                          <ChevronRight size={15} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="暂无退款或异常" text="异常付款、迟到账与退款记录会显示在这里。" />
          )}
        </div>
      </div>
    );
  return <div className="banner warning">V1.1 已取消募集款结算。请在「收款与对账」查看只读资金进度。</div>;
}

function TokenPage({
  state,
  tab,
  setDrawer,
  toast,
}: {
  state: AppState;
  tab: string;
  setDrawer: (d: Drawer) => void;
  toast: (s: string) => void;
}) {
  if (tab === "合约管理")
    return (
      <div>
        <PageHeader
          eyebrow="TOKEN CONTRACTS"
          title="合约管理"
          description="Token 部署网络与投资者 USDT 付款网络相互独立。请从具体发行详情提交发行任务，并在此核对合约状态。"
        />
        <div className="contract-grid">
          {state.offerings.map((o, i) => {
            const ins = state.instruments.find((x) => x.id === o.instrumentId);
            return (
              <div className="card contract" key={o.id}>
                <div className="contract-top">
                  <div className="token-symbol">{["BJO", "BJ2", "NWH", "YHD"][i] || "RWA"}</div>
                  <Status value={o.contractStatus?.replace(/^模拟/, "") || "未申请"} />
                </div>
                <h3>{o.name} Token</h3>
                <p>
                  {o.id} · {ins?.id}
                </p>
                <div className="contract-stats">
                  <span>
                    <small>标准</small>
                    <b>ERC-3643</b>
                  </span>
                  <span>
                    <small>授权总量</small>
                    <b>{o.tokens.toLocaleString()}</b>
                  </span>
                  <span>
                    <small>部署网络</small>
                    <b>{o.contractStatus === "模拟已部署" ? state.payments.some(p => p.fundsEvidence?.environment === 'Sandbox' && p.fundsEvidence.chainId === 10 && state.orders.find(order => order.id === p.orderId)?.offeringId === o.id) ? 'OP Mainnet · Sandbox' : '网络待核实' : "尚未部署"}</b>
                  </span>
                  <span>
                    <small>已交付</small>
                    <b>
                      {state.tokens
                        .filter((t) => t.offeringId === o.id && t.operation === 'Mint / 交付' && ['最终确认','模拟确认'].includes(t.status))
                        .reduce((n, t) => n + t.amount, 0)
                        .toLocaleString()}
                    </b>
                  </span>
                </div>
                <button onClick={() => setDrawer({ type: "offering-detail", id: o.id })}>
                  查看关联发行 <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
          {!state.offerings.length && (
            <Empty
              icon={Token}
              title="暂无 Token 合约记录"
              text="当前没有 Offering。请先准备资产、权益与发行方案，通过发行确认后再提交发行任务。"
            />
          )}
        </div>
      </div>
    );
  if (tab === "Token 操作")
    return (
      <div>
        <PageHeader
          eyebrow="CONTROLLED OPERATIONS"
          title="Token 操作"
          description="Mint、交付、Burn 与限制操作分别核对订单、付款、配售和容量；相关结果在此按原业务来源查看。"
        />
        <div className="card table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>操作记录</th>
                  <th>类型</th>
                  <th>业务来源</th>
                  <th>Token 数量</th>
                  <th>执行状态</th>
                  <th>事件时间</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {state.tokens.map((t) => (
                  <tr key={t.id} onClick={() => setDrawer({ type: "token-detail", id: t.id })}>
                    <td>
                      <b>{t.id}</b>
                      <small>{t.tx}</small>
                    </td>
                    <td>{t.operation.replace(/模拟/g, "")}</td>
                    <td>
                      {t.orderId}
                      <small>{t.offeringId}</small>
                    </td>
                    <td>
                      <b>{t.amount.toLocaleString()}</b>
                    </td>
                    <td>
                      <Status value={t.status} />
                    </td>
                    <td>{t.time}</td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!state.tokens.length && (
              <Empty
                icon={Token}
                title="暂无 Token 操作"
                text="当前没有 Mint 或交付记录。请先完成认购、付款核实和配售，并从关联订单核对交付结果。"
              />
            )}
          </div>
        </div>
      </div>
    );
  return (
    <div>
      <PageHeader
        eyebrow="ON-CHAIN RECONCILIATION"
        title="链上记录与对账"
        description="将业务指令、网络结果和持有人登记差异放在同一视图中，分别核对各阶段状态。"
      />
      <div className="info-bar">
        <AlertCircle size={17} />
        <span>交易引用与网络结果尚待核验。链上服务暂未开放，请勿将当前记录作为到账或交付凭证。</span>
      </div>
      <div className="card table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>交易 / Intent</th>
                <th>来源</th>
                <th>网络</th>
                <th>最终性</th>
                <th>登记 / Token 对账</th>
                <th>结果</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {state.tokens.map((t) => {
                const h = state.holders.find((h) => h.orderId === t.orderId);
                return (
                  <tr key={t.id}>
                    <td>
                      <b>{t.tx}</b>
                      <small>{t.id}</small>
                    </td>
                    <td>{t.orderId}</td>
                    <td>
                      {state.payments.some(p => p.fundsEvidence?.environment === 'Sandbox' && p.fundsEvidence.chainId === 10 && p.orderId === t.orderId) ? 'OP Mainnet · Sandbox' : '网络待核实'}<small>Token 网络</small>
                    </td>
                    <td>
                      <Status value={t.status} />
                    </td>
                    <td>
                      {h ? `${h.rights.toLocaleString()} / ${h.tokens.toLocaleString()}` : "待登记"}
                    </td>
                    <td>
                      <Status value={h?.reconciliation || "待确认"} />
                    </td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!state.tokens.length && (
            <Empty
              title="暂无链上对账记录"
              text="Token 操作取得网络最终性记录后，才能与法定登记和持有人余额进行对账。"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function RevenuePage({
  state,
  tab,
  setState,
  setDrawer,
  toast,
}: {
  state: AppState;
  tab: string;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  setDrawer: (d: Drawer) => void;
  toast: (s: string) => void;
}) {
  const startDistribution = () => {
    if (state.plan !== "Standard")
      return toast(
        `当前套餐为 ${state.plan}：Free 可准备 Asset / Instrument / Offering，但不能进行收益运营`,
      );
    setDrawer({ type: tab === "存续管理" ? "rent-report-create" : "rent-batch-create" });
  };
  if (tab === "存续管理")
    return (
      <div>
        <PageHeader
          eyebrow="LIFECYCLE"
          title="存续管理"
          description="按权益类型管理应披露事项、实际收益上报与到期提醒；预期年化不参与实际计算。"
          actions={
            <><Button variant="secondary" onClick={() => setDrawer({ type: "equity-dividend-create" })}>创建股息分配</Button><Button onClick={startDistribution}>
              <Plus size={16} />
              上报住宅净租金
            </Button></>
          }
        />
        <div className="lifecycle-grid">
          {state.offerings
            .filter((o) => o.status !== "草稿")
            .map((o) => {
              const ins = state.instruments.find((i) => i.id === o.instrumentId);
              return (
                <div className="card lifecycle" key={o.id}>
                  <div>
                    <Status value={o.status} />
                    <span>{ins?.type}</span>
                  </div>
                  <h3>{o.name}</h3>
                  <p>
                    {ins?.type === "债权"
                      ? `${ins.terms?.frequency || "付息频率未设置"} · ${ins.terms?.repayment || "还本方式未设置"}`
                      : ins?.type === "股权"
                        ? "合法股息 · 依公司决议"
                        : `租金收益参与 · ${ins?.terms?.frequency || "频率未设置"}`}
                  </p>
                  {o.equity && <div className="detail-grid"><D label="已登记 RWA 股份" value={`${state.holders.filter(holder => holder.offeringId === o.id && holder.registration === "登记有效").reduce((sum, holder) => sum + holder.rights, 0).toLocaleString()} 股`} /><D label="平台股东" value={`${new Set(state.holders.filter(holder => holder.offeringId === o.id && holder.registration === "登记有效").map(holder => holder.investorId)).size} 名`} /><D label="最近股息" value={state.distributions.filter(row => row.eventType === "股息分配" && row.equityDividend?.assetId === o.assetId).at(-1)?.period || "暂无"} /></div>}
                  {!o.equity && <><div className="progress-row">
                    <span>存续进度</span>
                    <b>{o.status === "已结束" ? "68%" : "24%"}</b>
                  </div>
                  <div className="thin-progress">
                    <i style={{ width: o.status === "已结束" ? "68%" : "24%" }} />
                  </div></>}
                  {o.equity && <button onClick={() => setDrawer({ type: "equity-dividend-create", id: o.assetId })}>创建股息分配 <ArrowRight size={14} /></button>}
                  {o.equity && <button onClick={() => setDrawer({ type: "equity-announcement-create", id: o.assetId })}>发布公告 <ArrowRight size={14} /></button>}
                  <button onClick={() => setDrawer({ type: "offering-detail", id: o.id })}>
                    查看存续详情 <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          {!state.offerings.some((offering) => offering.status !== "草稿") && (
            <Empty
              title="暂无存续项目"
              text="当前没有已确认的 Offering。完成发行确认后，项目期限、收益事件和到期事项会显示在这里。"
            />
          )}
        </div>
        <div className="card table-card"><h3 className="p-5">住宅租金上报</h3><div className="table-wrap"><table><thead><tr><th>上报编号</th><th>Offering／周期</th><th>Record Date</th><th>可分配净额</th><th>证明</th><th>状态／下一步</th></tr></thead><tbody>{state.rentReports.map(report => <tr key={report.id}><td>{report.id}</td><td>{report.offeringId} · {report.period}</td><td>{report.recordDate}</td><td>{formatU(report.netU)}</td><td>{report.proofFile.name} · {report.proofFile.status}</td><td><Status value={report.status} /> {report.status === "待确认" && <Button variant="secondary" onClick={() => setState(current => { const result = confirmRentReport(current, report.id, new Date().toISOString()); queueMicrotask(() => toast(result.error || (result.changed ? "租金上报已确认；可创建分配批次" : "该上报已确认"))); return result.state; })}>确认租金上报</Button>}{report.status === "资料待扫描" && <small>下一步：等待证明文件核验</small>}</td></tr>)}</tbody></table>{!state.rentReports.length && <Empty title="暂无住宅租金上报" text="先上传实际租金收入证明并上报本期可分配净额。" />}</div></div>
        {state.equityAnnouncements.length > 0 && <div className="card table-card"><h3 className="p-5">企业公告</h3><div className="table-wrap"><table><thead><tr><th>类型</th><th>标题</th><th>受众</th><th>状态</th><th>发布时间 / 操作</th></tr></thead><tbody>{state.equityAnnouncements.map(notice=><tr key={notice.id}><td>{notice.type}</td><td>{notice.title}</td><td>{notice.audience==='registered'?'已登记股东':'公开'}</td><td>{notice.status==='published'?'已发布':'草稿'}</td><td>{notice.publishedAt?.slice(0,10)||'—'}{notice.status==='draft'&&<Button variant="secondary" onClick={()=>setDrawer({type:'equity-announcement-create',id:notice.id})}>继续编辑</Button>}</td></tr>)}</tbody></table></div></div>}
        <DebtLifecyclePanel state={state} setState={setState} setDrawer={setDrawer} toast={toast} />
      </div>
    );
  if (tab === "收益分配")
    return (
      <div>
        <PageHeader
          eyebrow="DISTRIBUTIONS"
          title="收益分配"
          description="以 Record Date 法定名册和实际有效权益数量为依据，核对每名持有人的分配金额。"
          actions={
            <><Button variant="secondary" onClick={() => setDrawer({ type: "equity-dividend-create" })}>创建股息分配</Button><Button onClick={startDistribution}>
              <Plus size={16} />
              创建住宅租金批次
            </Button></>
          }
        />
        {state.rentReports.filter(report => report.status === '已确认').map(report => {
          const snapshot = state.holderSnapshots.find(row => row.offeringId === report.offeringId && row.recordDate === report.recordDate);
          return <div className="card p-5" key={report.id}><strong>{state.offerings.find(row => row.id === report.offeringId)?.name} · {report.period}</strong>
            <p className="body-copy">Record Date {report.recordDate} · {snapshot ? `持有人快照 ${snapshot.id} 已固定` : '待固定持有人快照'}</p>
            {!snapshot && <Button variant="secondary" disabled={Boolean(state.sandboxClock && state.sandboxClock < report.recordDate)} onClick={() => setState(current => {
              const result = createHolderSnapshot(current, report.offeringId, report.recordDate, new Date().toISOString());
              queueMicrotask(() => toast(result.error || 'Record Date 持有人快照已固定'));
              return result.state;
            })}>固定 Record Date 快照</Button>}</div>;
        })}
        <div className="card table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>分配批次</th>
                  <th>Offering / 周期</th>
                  <th>Record Date</th>
                  <th>收益总额</th>
                  <th>收款人数</th>
                  <th>注资 / 支付状态</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {state.distributions.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setDrawer({ type: "distribution-detail", id: d.id })}
                  >
                    <td>
                      <b>{d.id}</b>
                      <small>{d.eventType || "历史收益"} · 分配批次</small>
                    </td>
                    <td>
                      {state.offerings.find((o) => o.id === d.offeringId)?.name}
                      <small>{d.period}</small>
                    </td>
                    <td>{d.recordDate}</td>
                    <td>
                      <b>{formatU6(d.gross)}</b>
                    </td>
                    <td>{d.recipients} 名</td>
                    <td>
                      <Status value={d.status} />{d.paymentStatus && <small>支付：{d.paymentStatus}</small>}
                    </td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!state.distributions.length && (
              <Empty
                title="暂无收益分配批次"
                text="需先有已确认 Offering、有效法定持有人和 Record Date 快照；租金批次还需实际收入证明。"
              />
            )}
          </div>
        </div>
      </div>
    );
  return (
    <div>
      <PageHeader
        eyebrow="MATURITY & EXIT"
        title="到期与退出"
        description="分别呈现债权还本、股权退出与收益权到期，不把 Burn 自动视为法律义务履行。"
      />
      <div className="card table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>权益 / Offering</th>
                <th>退出类型</th>
                <th>预计到期</th>
                <th>原始本金 / 权益</th>
                <th>已偿还本金</th>
                <th>剩余未偿本金</th>
                <th>授权状态</th>
                <th>资金执行</th>
                <th>Token 处置</th>
              </tr>
            </thead>
            <tbody>
              {state.offerings.map((o) => {
                const ins = state.instruments.find((i) => i.id === o.instrumentId);
                const originalPrincipal =
                  ins?.type === "债权"
                    ? Number(ins.terms?.principal || ins.totalRights || 0)
                    : 0;
                const paidPrincipal =
                  ins?.type === "债权"
                    ? paidDebtPrincipal(state, o.id)
                    : 0;
                const outstandingPrincipal = Math.max(0, originalPrincipal - paidPrincipal);
                const principalStatus =
                  ins?.type !== "债权"
                    ? "按权益条款"
                    : outstandingPrincipal === 0 && originalPrincipal > 0
                      ? "已结清"
                      : paidPrincipal > 0
                        ? "部分偿还"
                        : "未开始";
                return (
                  <tr key={o.id}>
                    <td>
                      <b>{o.name}</b>
                      <small>{ins?.type}</small>
                    </td>
                    <td>{ins?.type === "债权" ? "到期还本付息" : "权益退出 / 续期"}</td>
                    <td>{String(ins?.terms?.maturityDate || "权益到期日未设置")}</td>
                    <td>
                      {ins?.type === "债权"
                        ? formatU(originalPrincipal)
                        : `${ins?.totalRights.toLocaleString()} ${ins?.unit}`}
                    </td>
                    <td>{ins?.type === "债权" ? formatU(paidPrincipal) : "—"}</td>
                    <td>
                      {ins?.type === "债权" ? (
                        <b>{formatU(outstandingPrincipal)}</b>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <Status value={principalStatus} />
                    </td>
                    <td>
                      {ins?.type === "债权" ? principalStatus : "未开始"}
                    </td>
                    <td>{ins?.type === "债权" ? state.debtCompletions.some(row => row.offeringId === o.id)
                      ? "清偿完成" : state.tokens.some(row => row.offeringId === o.id && row.operation === "到期模拟处置")
                        ? "已处置" : "待处置" : "未开始"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DebtMaturityPanel state={state} setState={setState} setDrawer={setDrawer} toast={toast} />
    </div>
  );
}

function DebtLifecyclePanel({ state, setState, setDrawer, toast }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>;
  setDrawer: (d: Drawer) => void; toast: (s: string) => void;
}) {
  const fixSnapshot = (offeringId: string, recordDate: string) => setState(current => {
    const result = createHolderSnapshot(current, offeringId, recordDate, new Date().toISOString());
    queueMicrotask(() => toast(result.error || (result.changed ? "Record Date 持有人快照已固定" : "该日期快照已有记录")));
    return result.state;
  });
  const debts = state.offerings.filter(offering => state.instruments.some(instrument =>
    instrument.id === offering.instrumentId && instrument.type === "债权"));
  if (!debts.length) return null;
  return <div className="card table-card mt-5">
    <h3 className="p-5">债权月度付息计划 · Actual/365 Fixed</h3>
    {debts.map(offering => {
      const schedule = state.debtSchedules.find(row => row.offeringId === offering.id);
      const events = state.debtInterestEvents.filter(row => row.offeringId === offering.id);
      return <div key={offering.id} className="p-5">
        <p className="body-copy"><b>{offering.id} · {offering.name}</b> · 当前：{schedule ? `固定计划 ${schedule.id}，${events.length} 期` : "未生成付息计划"}；下一步：{schedule ? "按应付日固定快照并创建月息批次" : "生成固定计划"}</p>
        {!schedule && <Button variant="secondary" onClick={() => setState(current => {
          const result = createDebtSchedule(current, offering.id, new Date().toISOString());
          queueMicrotask(() => toast(result.error || (result.changed ? "债权付息计划已生成；每期应付事件可查询" : "计划已有记录")));
          return result.state;
        })}>生成债权付息计划</Button>}
        {schedule && <div className="table-wrap"><table><thead><tr><th>周期／计息天数</th><th>应付日／Record Date</th><th>应付利息</th><th>快照</th><th>批次／支付</th><th>下一步</th></tr></thead><tbody>
          {events.map(event => {
            const batch = state.distributions.find(row => row.interestEventId === event.id);
            const snapshot = state.holderSnapshots.find(row => row.offeringId === offering.id && row.recordDate === event.recordDate);
            return <tr key={event.id}><td>{event.period} · {event.days} 天</td><td>{event.dueDate}<small>Record Date {event.recordDate}</small></td>
              <td>{formatU6(event.amount)}</td><td>{snapshot?.id || <Button variant="secondary" disabled={state.sandboxClock < event.recordDate} onClick={() => fixSnapshot(offering.id, event.recordDate)}>固定 Record Date 快照</Button>}</td><td>{batch ? `${batch.id} · ${batch.status} · ${batch.paymentStatus || "未发起"}` : "尚无批次"}</td>
              <td>{batch ? <Button variant="secondary" onClick={() => setDrawer({ type: "distribution-detail", id: batch.id })}>查看批次</Button>
                : <Button variant="secondary" onClick={() => setDrawer({ type: "debt-interest-create", id: offering.id, eventId: event.id })}>创建月息批次</Button>}</td></tr>;
          })}
        </tbody></table></div>}
      </div>;
    })}
  </div>;
}

function DebtMaturityPanel({ state, setState, setDrawer, toast }: { state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; setDrawer: (d: Drawer) => void; toast: (s: string) => void }) {
  const [disposalPreview, setDisposalPreview] = useState<{ offeringId: string; holders: { id: string; tokens: number; registration: string }[] }>();
  const debts = state.debtSchedules;
  if (!debts.length) return null;
  return <div className="card table-card mt-5 p-5">
    <h3>独立本金偿还与清偿</h3>
    {debts.map(schedule => {
      const batch = state.distributions.find(row => row.offeringId === schedule.offeringId && row.eventType === "债权本金" && row.debtScheduleId === schedule.id);
      const completion = state.debtCompletions.find(row => row.offeringId === schedule.offeringId);
      const settled = state.holders.filter(row => row.offeringId === schedule.offeringId && row.registration === "模拟已清偿");
      const disposed = state.tokens.filter(row => row.offeringId === schedule.offeringId && row.operation === "到期模拟处置");
      return <div key={schedule.id} className="body-copy mt-4">
        <b>{schedule.offeringId}</b> · 到期 {schedule.maturityDate} · 本金 {formatU6(schedule.principal)} · 本金批次 {batch ? `${batch.id}／${batch.status}／${batch.paymentStatus || "未发起"}` : "未创建"} · 名册已更新 {settled.length} 人 · Token 已处置 {disposed.length} 笔 · {completion ? "清偿完成" : "尚有未结事项"}
        <div className="control-row">{!state.holderSnapshots.some(row => row.offeringId === schedule.offeringId && row.recordDate === schedule.maturityDate) && <Button variant="secondary" disabled={state.sandboxClock < schedule.maturityDate} onClick={() => setState(current => {
          const result = createHolderSnapshot(current, schedule.offeringId, schedule.maturityDate, new Date().toISOString());
          queueMicrotask(() => toast(result.error || (result.changed ? "到期日持有人快照已固定" : "该日期快照已有记录")));
          return result.state;
        })}>固定到期日持有人快照</Button>}{!batch ? <Button variant="secondary" onClick={() => setDrawer({ type: "debt-principal-create", id: schedule.offeringId })}>创建到期本金偿还批次</Button>
          : <Button variant="secondary" onClick={() => setDrawer({ type: "distribution-detail", id: batch.id })}>查看本金批次</Button>}</div>
        <div className="control-row"><Button variant="secondary" disabled={Boolean(completion) || settled.length > 0} onClick={() => setState(current => { const result = settleDebtRegistry(current, schedule.offeringId); queueMicrotask(() => toast(result.error || "本息已核对，名册清偿已更新")); return result.state; })}>核对并更新清偿名册</Button><Button variant="secondary" disabled={!settled.length || Boolean(completion) || disposed.length > 0} onClick={() => setDisposalPreview({ offeringId: schedule.offeringId, holders: state.holders.filter(h => h.offeringId === schedule.offeringId).map(h => ({ id: h.id, tokens: h.tokens, registration: h.registration })) })}>核对 Token 处置</Button><Button variant="secondary" disabled={Boolean(completion) || !disposed.length} onClick={() => setState(current => { const result = completeDebt(current, schedule.offeringId, current.sandboxClock); queueMicrotask(() => toast(result.error || "清偿已完成")); return result.state; })}>确认清偿完成</Button></div>
        {!completion && <small>下一步：付清全部月息与本金，核对名册更新、Token 处置和清偿确认。{state.sandboxClock < schedule.maturityDate ? `当前业务日期 ${state.sandboxClock} 早于到期日。` : ""}</small>}
      </div>;
    })}
    {disposalPreview && <section role="dialog" aria-label="核对到期 Token 处置" className="card p-5"><h3>核对到期 Token 处置</h3><p>{disposalPreview.offeringId} · 以下操作仅记录 Sandbox 处置结果。</p>{disposalPreview.holders.map(h => <p key={h.id}>{h.id} · {h.registration} · {h.tokens} Token</p>)}<Button onClick={() => { const preview = disposalPreview; setState(current => { const holders = current.holders.filter(h => h.offeringId === preview.offeringId).map(h => ({ id: h.id, tokens: h.tokens, registration: h.registration })); if (JSON.stringify(holders) !== JSON.stringify(preview.holders)) { queueMicrotask(() => toast("名册已变化，请重新核对处置数量")); return current; } const result = disposeDebtTokens(current, preview.offeringId, current.sandboxClock); queueMicrotask(() => { toast(result.error || "Token 处置已记录；原持有人和历史快照保留"); if (result.changed) setDisposalPreview(undefined); }); return result.state; }); }}>确认处置所列 Token</Button><Button variant="secondary" onClick={() => setDisposalPreview(undefined)}>取消</Button></section>}
    <p className="body-copy">本金偿还单独核对，不计入累计收益。资金服务暂未开放，清偿结果须以有效付款凭证为准。</p>
  </div>;
}

function ReportsPage({ state, tab }: { state: AppState; tab: string }) {
  const [search, setSearch] = useState("");
  if (tab === "操作记录")
    return (
      <div>
        <PageHeader
          eyebrow="AUDIT LOG"
          title="操作记录"
          description="记录草稿保存、编辑、检查、确认和关键企业操作；纯浏览、筛选和取消不会写入记录。"
          actions={
            <Button variant="secondary">
              <Upload size={16} />
              导出脱敏记录
            </Button>
          }
        />
        <div className="info-bar">
          <ShieldCheck size={17} />
          <span>
            请核对操作记录的业务来源与处理结果；正式审计凭证以相关服务记录为准。
          </span>
        </div>
        <div className="card table-card">
          <Toolbar search={search} setSearch={setSearch} />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>时间</th>
                  <th>模块</th>
                  <th>业务对象</th>
                  <th>动作</th>
                  <th>结果</th>
                  <th>来源</th>
                </tr>
              </thead>
              <tbody>
                {operationRows(state)
                  .filter((a) => (a.object + a.module + a.action).includes(search))
                  .map((a) => (
                    <tr key={a.id}>
                      <td>{a.time}</td>
                      <td>{a.module}</td>
                      <td>
                        <b>{a.object}</b>
                      </td>
                      <td>{a.action}</td>
                      <td>
                        <Status value={a.result} />
                      </td>
                      <td>
                        业务操作人员
                        <small>
                          {a.id.startsWith("MOCK-")
                            ? "业务事件"
                            : /^ACT-0\d+$/.test(a.id)
                              ? "初始记录"
                              : "业务操作"}
                        </small>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!operationRows(state).length && (
              <Empty
                title="暂无操作记录"
                text="保存企业、资产、权益或 Offering 草稿，或执行检查与确认后，记录会出现在这里。"
              />
            )}
          </div>
        </div>
      </div>
    );
  const raised = state.payments
    .filter((p) => p.status === "最终匹配")
    .reduce((n, p) => n + p.received, 0);
  const categoryColors = ["#2856c7", "#6d54c7", "#d58a2d", "#2f8b69", "#8b5d48"];
  const categoryCounts = Object.entries(
    state.assets.reduce<Record<string, number>>((counts, asset) => {
      counts[asset.category] = (counts[asset.category] || 0) + 1;
      return counts;
    }, {}),
  );
  let categoryCursor = 0;
  const categoryGradient = categoryCounts.length
    ? `conic-gradient(${categoryCounts
        .map(([, count], index) => {
          const start = categoryCursor;
          categoryCursor += (count / state.assets.length) * 100;
          return `${categoryColors[index % categoryColors.length]} ${start}% ${categoryCursor}%`;
        })
        .join(",")})`
    : "#edf0f4";
  const orderCount = state.orders.length;
  const funnelRows = [
    ["提交订单", orderCount],
    ["付款最终匹配", state.payments.filter((p) => p.status === "最终匹配").length],
    ["完成配售", state.holders.length],
    ["Token 最终交付", state.tokens.filter((t) => t.operation === 'Mint / 交付' && ['最终确认','模拟确认'].includes(t.status)).length],
  ] as const;
  return (
    <div>
      <PageHeader
        eyebrow="BUSINESS INTELLIGENCE"
        title="业务报表"
        description="基于当前企业业务记录聚合，不创建第二份账本。"
        actions={
          <Button variant="secondary">
            <Upload size={16} />
            导出脱敏报表
          </Button>
        }
      />
      <div className="report-filters">
        <select>
          <option>全部 Asset</option>
          {state.assets.map((a) => (
            <option key={a.id}>{a.name}</option>
          ))}
        </select>
        <select>
          <option>全部 Offering</option>
          {state.offerings.map((o) => (
            <option key={o.id}>{o.name}</option>
          ))}
        </select>
        <select>
          <option>最近 12 个月</option>
        </select>
      </div>
      <div className="metric-grid">
        <div className="metric">
          <span>USDT 债权规模（不含住宅历史原币价格）</span>
          <strong>
            {formatU(state.assets.filter((asset) => asset.subtype === "单笔企业借款债权").reduce((n, asset) => n + assetAgreedValueU(asset), 0))}
          </strong>
          <small>{state.assets.filter((asset) => asset.subtype === "单笔企业借款债权").length} 项债权资产 · 不等于第三方评估</small>
        </div>
        <div className="metric">
          <span>目标募资总额</span>
          <strong>{formatU(state.offerings.filter(o => o.equity?.transaction !== "existing_share_transfer").reduce((n, o) => n + o.tokens * o.price, 0))}</strong>
          <small>不含老股转让款</small>
        </div>
        <div className="metric">
          <span>最终匹配资金（含老股转让款）</span>
          <strong>{formatU(raised)}</strong>
          <small>有付款证据</small>
        </div>
        <div className="metric">
          <span>已交付 Token</span>
          <strong>
            {state.tokens
              .filter((t) => t.operation === 'Mint / 交付' && ['最终确认','模拟确认'].includes(t.status))
              .reduce((n, t) => n + t.amount, 0)
              .toLocaleString()}
          </strong>
          <small>包含明确标记的 Sandbox 模拟交付</small>
        </div>
      </div>
      <div className="report-grid">
        <div className="card donut-card">
          <div className="card-title">
            <span>资产类别分布</span>
          </div>
          <div className="donut" style={{ background: categoryGradient }}>
            <div>
              <b>{state.assets.length}</b>
              <small>资产</small>
            </div>
          </div>
          <div className="donut-legend">
            {categoryCounts.map(([category, count], index) => (
              <span key={category}>
                <i style={{ background: categoryColors[index % categoryColors.length] }} />
                {category}{" "}
                <b>{state.assets.length ? Math.round((count / state.assets.length) * 100) : 0}%</b>
              </span>
            ))}
          </div>
        </div>
        <div className="card funnel">
          <div className="card-title">
            <span>认购转化漏斗</span>
          </div>
          {funnelRows.map((x) => (
            <div className="funnel-row" key={String(x[0])}>
              <span>{x[0]}</span>
              <div>
                <i
                  style={{
                    width: `${orderCount ? Math.min(100, (Number(x[1]) / orderCount) * 100) : 0}%`,
                  }}
                />
              </div>
              <b>{x[1]}</b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CompanyPage({
  state,
  tab,
  setState,
  setDrawer,
  toast,
}: {
  state: AppState;
  tab: string;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  setDrawer: (d: Drawer) => void;
  toast: (s: string) => void;
}) {
  if (tab === "企业资料与 KYB") return <Kyb state={state} setState={setState} toast={toast} />;
  if (tab === "钱包管理")
    return (
      <div>
        <PageHeader
          eyebrow="TREASURY WALLETS"
          title="钱包管理"
          description="管理企业 MPC 钱包和自有钱包，查看验证状态与默认设置。"
          actions={
            <Button onClick={() => setDrawer({ type: "wallet-create" })}>
              <Plus size={16} />
              绑定自有钱包
            </Button>
          }
        />
        <div className="info-bar">
          <ShieldCheck size={17} />
          <span>每个 Offering 固定引用选定的钱包。切换企业默认钱包不会改写历史 Offering。</span>
        </div>
        <div className="metric-grid small">
          <div className="metric"><span>已绑定钱包</span><strong>{state.wallets.length}</strong></div>
          <div className="metric"><span>已验证钱包</span><strong>{state.wallets.filter(wallet => wallet.status === "已验证").length}</strong></div>
          <div className="metric"><span>USDT 余额</span><strong>{state.sandboxWalletLedger ? formatU6(state.wallets.reduce((sum,w) => sum + (sandboxWalletBalance(state,w.id) || 0),0) / 1_000_000) : '待核实'}</strong><small>{state.sandboxWalletLedger ? 'Sandbox 本地演示账本；非真实余额' : '缺少可信链上余额来源'}</small></div>
          <div className="metric"><span>已核实认购款自动入账</span><strong>{formatU(state.payments.reduce((sum, payment) => sum + receiptView(state, payment).receivedAmountMinor, 0) / 1_000_000)}</strong></div>
        </div>
        <div className="wallet-grid">
          {state.wallets.map((w) => (
            <div className="card wallet-card" key={w.id}>
              <div className="wallet-head">
                <div className="wallet-icon">
                  <WalletCards size={20} />
                </div>
                <div>
                  <b>{w.name}</b>
                  <small>{w.type.replace(/（模拟）|原型/g, "")}</small>
                </div>
                {w.isDefault && <span className="default">默认</span>}
              </div>
              <div className="address">
                {w.address.slice(0, 10)}••••{w.address.slice(-8)}
                <button aria-label="复制钱包地址" onClick={() => {
                  if (!navigator.clipboard?.writeText) { toast("当前浏览器无法复制，请手动选择地址"); return; }
                  void navigator.clipboard.writeText(w.address)
                    .then(() => toast("钱包地址已复制"))
                    .catch(() => toast("复制失败，请手动选择地址"));
                }}>
                  <Copy size={14} />
                </button>
              </div>
              <div className="wallet-meta">
                <span>
                  <small>网络</small>
                  <b>{w.network}</b>
                </span>
                <span>
                  <small>验证状态</small>
                  <Status value={w.status} />
                </span>
                <span><small>USDT 余额</small><b>{sandboxWalletBalance(state,w.id) === undefined ? '待核实' : formatU6(sandboxWalletBalance(state,w.id)! / 1_000_000) + ' · Sandbox'}</b></span>
              </div>
              <div className="wallet-actions">
                <Button
                  variant="ghost"
                  onClick={() => setDrawer({ type: "wallet-detail", id: w.id })}
                >
                  查看详情
                </Button>
                {!w.isDefault && (
                  <Button
                    variant="secondary"
                    disabled={w.status !== '已验证' || w.network !== 'OP Mainnet'}
                    onClick={() => {
                      setState(s=>{const r=setDefaultSandboxWallet(s,w.id);queueMicrotask(()=>toast(r.error||'默认钱包已切换，不影响现有 Offering'));return r.error?s:{...r.state,activities:[newActivity('企业管理',w.id,'设为企业默认钱包'),...s.activities]};});
                    }}
                  >
                    设为默认
                  </Button>
                )}
              </div>
            </div>
          ))}
          {!state.wallets.length && (
            <Empty
              icon={WalletCards}
              title="尚无企业钱包"
              text="KYB 通过后可查看平台钱包分配状态，或绑定自有钱包。"
              action={
                <Button onClick={() => setDrawer({ type: "wallet-create" })}>绑定自有钱包</Button>
              }
            />
          )}
        </div>
      </div>
    );
  return <Subscription state={state} setState={setState} />;
}

function Kyb({
  state,
  setState,
  toast,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  toast: (s: string) => void;
}) {
  const [step, setStep] = useState(state.kybStep || 1);
  const [company, setCompany] = useState(
    state.company || {
      name: "",
      type: "有限公司",
      country: "",
      registration: "",
      address: "",
      website: "",
      industry: "房地产",
      description: "",
      representative: "",
      contact: "",
      email: "",
    },
  );
  const [checks, setChecks] = useState([false, false]);
  useEffect(() => {
    if (state.company) setCompany(state.company);
  }, [state.company]);
  const labels = ["企业基本信息", "企业业务信息", "关联人员", "证明材料", "预览确认"];
  const save = (msg = "草稿已保存") => {
    setState((s) => ({
      ...s,
      company: { ...company },
      kybStatus: s.kybStatus === "未创建" ? "草稿" : s.kybStatus,
      kybStep: step,
      activities: [
        newActivity("企业管理", company.registration || "企业草稿", "保存企业 / KYB 草稿"),
        ...s.activities,
      ],
    }));
    toast(msg);
  };
  const next = () => {
    if (
      step === 1 &&
      (!company.name || !company.country || !company.registration || !company.address)
    )
      return toast("请完成本步骤所有必填字段");
    if (step === 2 && (!company.industry || !company.description))
      return toast("请填写行业与主营业务简介");
    if (step === 3 && (!company.representative || !company.contact || !company.email))
      return toast("请至少填写一位授权代表和业务联系人");
    if (step === 4 && state.kybFiles.length === 0) return toast("请上传企业注册证明");
    save("进度已自动保存");
    setStep(Math.min(5, step + 1));
  };
  const submit = () => {
    setState((s) => {
      const result = submitKybApplication(s, company, checks, `KYB-DEMO-${Date.now()}`);
      queueMicrotask(() => toast(result.error || "KYB 申请已提交，请等待审核结果"));
      let reviewed = result.state;
      if (result.changed && demoHostEnabled()) {
        const at = new Date().toISOString();
        const outcome = (rows: unknown[]) => ({ getItem: (key: string) => key === 'rwa-v11-joint-issuer-outcomes' ? JSON.stringify(rows) : null });
        reviewed = syncJointIssuerOutcomes(reviewed, outcome([{ id: `demo-kyb-${reviewed.kybApplication}-${at}`, action: 'kyb', targetId: reviewed.kybApplication, result: 'approved', at }]));
        const wallet = reviewed.wallets.find(item => item.status === '生成中');
        if (wallet) reviewed = syncJointIssuerOutcomes(reviewed, outcome([{ id: `demo-wallet-${wallet.id}`, action: 'wallet', targetId: wallet.id, result: 'ready', at }]));
        queueMicrotask(() => toast('演示 KYB 已通过，企业 MPC 钱包已就绪'));
      }
      return result.changed ? { ...reviewed, activities: [
        newActivity("企业管理", company.registration, "提交 KYB 申请", "审核中"), ...s.activities,
      ] } : s;
    });
  };
  if (state.kybStatus === "已通过")
    return (
      <div>
        <PageHeader
          eyebrow="COMPANY & KYB"
          title="企业资料与 KYB"
          description="查看企业主体资料、认证状态与已提交版本。"
        />
        <div className="kyb-approved">
          <div className="approved-icon">
            <ShieldCheck size={32} />
          </div>
          <div>
            <div className="eyebrow">KYB STATUS</div>
            <h2>{state.company?.name}</h2>
            <p>
              当前记录显示认证已通过，套餐为 {state.plan}。正式认证结果请以审核服务记录为准。
            </p>
            <div className="approved-meta">
              <span>
                <small>申请编号</small>
                <b>{state.kybApplication?.replace(/^KYB-DEMO-/, "KYB-")}</b>
              </span>
              <span>
                <small>注册国家 / 地区</small>
                <b>{state.company?.country}</b>
              </span>
              <span>
                <small>注册编号</small>
                <b>{state.company?.registration.startsWith("DEMO-") ? "登记编号待核实" : state.company?.registration}</b>
              </span>
              <span>
                <small>认证状态</small>
                <Status value="已通过" />
              </span>
            </div>
          </div>
        </div>
        <div className="card submitted">
          <div className="card-title">
            <span>已提交资料摘要</span>
            <Button variant="secondary" disabled>更正版本服务暂未开放</Button>
          </div>
          <div className="detail-grid">
            <span>
              <small>企业类型</small>
              <b>{state.company?.type}</b>
            </span>
            <span>
              <small>所属行业</small>
              <b>{state.company?.industry}</b>
            </span>
            <span>
              <small>授权代表</small>
              <b>{state.company?.representative}</b>
            </span>
            <span>
              <small>业务联系人</small>
              <b>{state.company?.contact}</b>
            </span>
            <span>
              <small>注册地址</small>
              <b>{state.company?.address}</b>
            </span>
            <span>
              <small>证明材料</small>
              <b>{state.kybFiles.length} 份</b>
            </span>
          </div>
        </div>
      </div>
    );
  if (state.kybStatus === "审核中") return (
    <div>
      <PageHeader eyebrow="COMPANY & KYB" title="企业认证审核中" description="申请已提交，审核期间保留原申请及资料；如需补充材料，审核结果会说明下一步。" />
      <Section title="已提交申请">
        <div className="detail-grid">
          <D label="申请编号" value={state.kybApplication.replace(/^KYB-DEMO-/, "KYB-")} />
          <D label="企业名称" value={state.company?.name || "—"} />
          <D label="注册国家 / 地区" value={state.company?.country || "—"} />
          <D label="注册编号" value={state.company?.registration || "—"} />
          <D label="联系人邮箱" value={state.company?.email || "—"} />
          <D label="证明材料" value={`${state.kybFiles.length} 份`} />
        </div>
        <Button disabled>审核中，等待结果</Button>
      </Section>
    </div>
  );
  return (
    <div>
      <PageHeader
        eyebrow="COMPANY ONBOARDING"
        title={state.company ? "继续企业认证" : "创建并认证企业"}
        description="五步完成企业 KYB；草稿自动保存在当前浏览器，可随时返回修改。"
      />
      {["待补件", "未通过", "审核中"].includes(state.kybStatus) && (
        <div className={`banner ${state.kybStatus === "未通过" ? "danger" : "warning"}`}>
          <AlertCircle size={18} />
          <div>
            <b>当前申请：{state.kybStatus}</b>
            <p>
              {state.kybStatus === "待补件"
                ? "请补充股权控制资料并重新提交。"
                : state.kybStatus === "未通过"
                  ? "登记信息与证明材料不一致，请更正后重新提交。"
                  : "申请已提交，请等待审核结果。"}
            </p>
          </div>
          {state.kybApplication && <span>{state.kybApplication.replace(/^KYB-DEMO-/, "KYB-")}</span>}
        </div>
      )}
      <div className="kyb-layout">
        <div className="kyb-steps">
          {labels.map((l, i) => (
            <button
              key={l}
              className={step === i + 1 ? "active" : step > i + 1 ? "done" : ""}
              onClick={() => setStep(i + 1)}
            >
              <span>{step > i + 1 ? <Check size={14} /> : i + 1}</span>
              <div>
                <small>步骤 {i + 1}</small>
                <b>{l}</b>
              </div>
            </button>
          ))}
        </div>
        <div className="card kyb-form">
          <div className="step-title">
            <span>0{step}</span>
            <div>
              <h2>{labels[step - 1]}</h2>
              <p>
                {
                  [
                    "确认企业法定登记信息。",
                    "描述主营业务及监管情况。",
                    "识别授权代表、联系人和最终控制人。",
                    "选择企业证明材料。审核服务暂未开放，资料提交后仍须等待有效审核结果。",
                    "核对全部资料并完成授权声明。",
                  ][step - 1]
                }
              </p>
            </div>
          </div>
          {step === 1 && (
            <div className="fields two">
              <label className="field">
                <span>法定企业名称 *</span>
                <input
                  value={company.name}
                  onChange={(e) => setCompany({ ...company, name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>企业类型 *</span>
                <select
                  value={company.type}
                  onChange={(e) => setCompany({ ...company, type: e.target.value })}
                >
                  <option>有限公司</option>
                  <option>有限责任公司</option>
                  <option>股份公司</option>
                  <option>合伙</option>
                  <option>基金或投资主体</option>
                  <option>其他</option>
                </select>
              </label>
              <label className="field">
                <span>注册国家 / 地区 *</span>
                <input
                  value={company.country}
                  onChange={(e) => setCompany({ ...company, country: e.target.value })}
                />
              </label>
              <label className="field">
                <span>注册编号 *</span>
                <input
                  value={company.registration}
                  onChange={(e) => setCompany({ ...company, registration: e.target.value })}
                />
              </label>
              <label className="field full">
                <span>注册地址 *</span>
                <input
                  value={company.address}
                  onChange={(e) => setCompany({ ...company, address: e.target.value })}
                />
              </label>
              <label className="field full">
                <span>企业官网（选填）</span>
                <input
                  value={company.website}
                  onChange={(e) => setCompany({ ...company, website: e.target.value })}
                />
              </label>
            </div>
          )}
          {step === 2 && (
            <div className="fields">
              <label className="field">
                <span>所属行业 *</span>
                <select
                  value={company.industry}
                  onChange={(e) => setCompany({ ...company, industry: e.target.value })}
                >
                  <option>房地产</option>
                  <option>房地产与资产管理</option>
                  <option>金融投资</option>
                  <option>贸易供应链</option>
                  <option>能源基础设施</option>
                  <option>科技专业服务</option>
                  <option>工业制造</option>
                  <option>其他</option>
                </select>
              </label>
              <label className="field">
                <span>主营业务简介 *</span>
                <textarea
                  rows={5}
                  value={company.description}
                  onChange={(e) => setCompany({ ...company, description: e.target.value })}
                />
              </label>
              <label className="field">
                <span>是否从事受监管金融业务 *</span>
                <select>
                  <option>否</option>
                  <option>是</option>
                  <option>不确定</option>
                </select>
              </label>
            </div>
          )}
          {step === 3 && (
            <div className="fields two">
              <label className="field">
                <span>授权代表姓名 / 职务 *</span>
                <input
                  value={company.representative}
                  onChange={(e) => setCompany({ ...company, representative: e.target.value })}
                />
              </label>
              <label className="field">
                <span>授权依据 *</span>
                <select>
                  <option>董事会决议</option>
                  <option>公司章程</option>
                  <option>授权委托书</option>
                </select>
              </label>
              <label className="field">
                <span>业务联系人 *</span>
                <input
                  value={company.contact}
                  onChange={(e) => setCompany({ ...company, contact: e.target.value })}
                />
              </label>
              <label className="field">
                <span>联系人邮箱 *</span>
                <input
                  value={company.email}
                  onChange={(e) => setCompany({ ...company, email: e.target.value })}
                />
              </label>
              <label className="field full">
                <span>UBO 识别方式 *</span>
                <div className="segmented">
                  <button className="active">持股控制</button>
                  <button>其他控制</button>
                  <button>无法识别</button>
                </div>
              </label>
              <label className="field">
                <span>UBO 自然人</span>
                <input placeholder="请输入最终受益人姓名" />
              </label>
              <label className="field">
                <span>持股比例</span>
                <input defaultValue="62%" />
              </label>
            </div>
          )}
          {step === 4 && (
            <div>
              <label className="upload-zone">
                <Upload size={23} />
                <b>选择证明材料</b>
                <p>PDF、PNG 或 JPG · 不会上传云端或进行真实扫描</p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const names = Array.from(e.target.files || []).map((file) => file.name);
                    setState((s) => ({ ...s, kybFiles: [...new Set([...s.kybFiles, ...names])] }));
                  }}
                />
              </label>
              <div className="file-list">
                {state.kybFiles.map((f, i) => (
                  <div key={f}>
                    <FileText size={18} />
                    <span>
                      <b>{f}</b>
                      <small>
                        {i === 0 ? "企业注册证明 · 必需" : "关联证明材料 · 可选"} · 文件信息
                      </small>
                    </span>
                    <Status value="已选择" />
                    <button
                      onClick={() =>
                        setState((s) => ({ ...s, kybFiles: s.kybFiles.filter((x) => x !== f) }))
                      }
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {step === 5 && (
            <div className="review">
              <div className="review-section">
                <h3>企业与业务</h3>
                <div className="detail-grid">
                  <span>
                    <small>法定名称</small>
                    <b>{company.name || "未填写"}</b>
                  </span>
                  <span>
                    <small>注册地 / 编号</small>
                    <b>
                      {company.country} · {company.registration}
                    </b>
                  </span>
                  <span>
                    <small>行业</small>
                    <b>{company.industry}</b>
                  </span>
                  <span>
                    <small>企业类型</small>
                    <b>{company.type}</b>
                  </span>
                </div>
              </div>
              <div className="review-section">
                <h3>人员与材料</h3>
                <div className="detail-grid">
                  <span>
                    <small>授权代表</small>
                    <b>{company.representative || "未填写"}</b>
                  </span>
                  <span>
                    <small>业务联系人</small>
                    <b>{company.contact || "未填写"}</b>
                  </span>
                  <span>
                    <small>证明材料</small>
                    <b>{state.kybFiles.length} 份</b>
                  </span>
                  <span>
                    <small>数据保存</small>
                    <b>仅当前浏览器</b>
                  </span>
                </div>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={checks[0]}
                  onChange={(e) => setChecks([e.target.checked, checks[1]])}
                />
                <span>我已核对以上资料，并知悉审核服务暂未开放，资料记录不代表认证通过。</span>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={checks[1]}
                  onChange={(e) => setChecks([checks[0], e.target.checked])}
                />
                <span>我确认已获得代表该企业提交本申请的合法授权。</span>
              </label>
            </div>
          )}
          <div className="kyb-actions">
            <Button variant="ghost" onClick={() => save()}>
              保存草稿
            </Button>
            <div>
              {step > 1 && (
                <Button variant="secondary" onClick={() => setStep(step - 1)}>
                  <ArrowLeft size={15} />
                  上一步
                </Button>
              )}
              {step < 5 ? (
                <Button onClick={next}>
                  保存并继续
                  <ArrowRight size={15} />
                </Button>
              ) : (
                <Button onClick={submit}>
                  提交认证申请
                  <ShieldCheck size={15} />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Subscription({ state, setState }: { state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const demo = demoHostEnabled();
  const subscribe = () => setState(current => {
    if (!demo || current.kybStatus !== '已通过' || !current.company || current.plan === 'Standard') return current;
    const at = new Date().toISOString();
    return syncJointIssuerOutcomes(current, { getItem: key => key === 'rwa-v11-joint-issuer-outcomes' ? JSON.stringify([{
      id: `demo-plan-${current.company?.registration}`, action: 'plan', targetId: current.company?.registration,
      expectedPlan: current.plan, result: 'standard', at,
    }]) : null });
  });
  return (
    <div>
      <PageHeader
        eyebrow="PLANS & BILLING"
        title="套餐订阅"
        description={demo ? "查看当前套餐与可用范围；演示订阅自动完成模拟付款。" : "查看当前套餐与可用范围。订阅服务尚未接入，当前页面不会产生扣款。"}
      />
      <div className="current-plan">
        <div>
          <span>当前套餐</span>
          <h2>{state.plan}</h2>
          <p>
            {state.plan === "Free"
              ? "企业资料与资产草稿准备"
              : `有效期至 ${state.planEnd || "—"} · 不会自动扣款`}
          </p>
        </div>
        <Status value={state.plan} />
      </div>
      <div className="plan-grid">
        <div className="card plan">
          <span>FREE</span>
          <h3>免费开始</h3>
          <p>完成企业认证，建立可审阅的发行准备资料。</p>
          {["资产与发行方案草稿", "资料预览", "文件与版本记录"].map(
            (x) => (
              <div className="feature" key={x}>
                <Check size={15} />
                {x}
              </div>
            ),
          )}
          <Button variant="secondary" disabled>
            {state.plan === 'Free' ? '当前套餐' : '免费方案'}
          </Button>
        </div>
        <div className="card plan featured">
          <div className="popular">推荐</div>
          <span>STANDARD</span>
          <h3>完整业务服务</h3>
          <p>{demo ? "演示订阅成功后开放发行及投后能力。" : "开放发行及投后相关能力。当前订阅服务尚未接入。"}</p>
          {["企业门户配置与预览", "投资者 / 订单 / 资金联动", "Token 与收益记录"].map(
            (x) => (
              <div className="feature" key={x}>
                <Check size={15} />
                {x}
              </div>
            ),
          )}
          <Button disabled={!demo || state.plan === 'Standard' || state.kybStatus !== '已通过'} onClick={subscribe}>
            {state.plan === "Standard" ? "已激活 Standard" : demo ? state.kybStatus !== '已通过' ? '请先完成 KYB' : '模拟订阅 Standard' : "订阅服务暂未开放"}
            <ArrowRight size={15} />
          </Button>
        </div>
      </div>
      <div className="card history">
        <div className="card-title">
          <span>订阅历史</span>
        </div>
        <div className="history-row">
          <span className="history-icon">
            <CreditCard size={17} />
          </span>
          <div>
            <b>{state.plan === "Standard" ? "Standard 已激活" : "Free 套餐已激活"}</b>
            <small>
              {state.plan === "Standard"
                ? `有效期至 ${state.planEnd}`
                : "KYB 通过后自动启用"}
            </small>
          </div>
          <Status value="已确认" />
        </div>
      </div>
    </div>
  );
}

function Messages({
  state,
  setState,
  go,
  close,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  go: (m: ModuleId, t?: string) => void;
  close: () => void;
}) {
  return (
    <div className="messages-pop">
      <div className="pop-head">
        <b>消息通知</b>
        <button
          onClick={() =>
            setState((s) => ({ ...s, messages: s.messages.map((m) => ({ ...m, read: true })) }))
          }
        >
          全部标为已读
        </button>
      </div>
      {visibleMessages(state).map((m) => (
        <button
          className={!m.read ? "unread" : ""}
          key={m.id}
          onClick={() => {
            setState((s) => ({
              ...s,
              messages: s.messages.map((x) => (x.id === m.id ? { ...x, read: true } : x)),
            }));
            go(m.target as ModuleId);
            close();
          }}
        >
          <i />
          <div>
            <b>{m.title}</b>
            <p>{m.detail}</p>
          </div>
          <ChevronRight size={14} />
        </button>
      ))}
      {!visibleMessages(state).length && (
        <div className="pop-empty">当前没有与企业状态相关的未处理通知。</div>
      )}
      <small className="pop-foot">已读仅代表查看，不等于业务处理完成或法定送达。</small>
    </div>
  );
}

function DemoConsole({
  state,
  setState,
  close,
  go,
  toast,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  go: (m: ModuleId, t?: string) => void;
  toast: (s: string) => void;
}) {
  const [selectedOfferingId, setSelectedOfferingId] = useState(
    state.offerings.find((offering) => offering.confirmed)?.id || state.offerings[0]?.id || "",
  );
  const [sandboxResult, setSandboxResult] = useState<"success" | "failed" | "unknown">("success");
  const [sandboxDate, setSandboxDate] = useState(state.sandboxClock || sandboxBusinessDate(new Date().toISOString()));
  const [sandboxFailureReason, setSandboxFailureReason] = useState("Sandbox 模拟合约部署返回失败（测试注入）");
  const [paymentOutcome, setPaymentOutcome] = useState<"success" | "failed" | "unknown">("success");
  const [paymentAttempt, setPaymentAttempt] = useState("1");
  const [snapshotDate, setSnapshotDate] = useState("2026-12-31");
  const [selectedPayoutBatchId, setSelectedPayoutBatchId] = useState("");
  const [selectedPayoutHolderId, setSelectedPayoutHolderId] = useState("");
  const [distributionOutcome, setDistributionOutcome] = useState<"success" | "failed" | "unknown">("success");
  const [distributionAttempt, setDistributionAttempt] = useState("1");
  const executeSandboxTask = () => {
    setState((current) => {
      const result = advanceSandboxIssuance(current, selectedOfferingId, new Date().toISOString());
      queueMicrotask(() => toast(result.error || "原 Sandbox 发行任务进入执行中"));
      return result.state;
    });
  };
  const settleSandboxTask = () => {
    setState((current) => {
      const result = resolveSandboxIssuance(current, selectedOfferingId, sandboxResult, new Date().toISOString(), sandboxFailureReason);
      queueMicrotask(() => toast(result.error || (sandboxResult === "success" ? "Sandbox 模拟发行已核验并生成唯一发布快照" : sandboxResult === "unknown" ? "原任务结果 Unknown；请查询原任务" : "原任务模拟执行失败，未发布")));
      return result.state;
    });
  };
  const load = (mode: "free" | "standard" | "operations" | "exception") => {
    setState(ensureProjects(demoState(mode)));
    toast("演示场景已载入并保存到本地");
  };
  const setKyb = (status: AppState["kybStatus"]) => {
    setState((s) => ({
      ...s,
      company: s.company || { ...companyDemo },
      kybStatus: status,
      kybStep: 5,
      kybApplication: s.kybApplication || "KYB-DEMO-260018",
      plan: status === "已通过" ? "Free" : s.plan,
      wallets:
        status === "已通过" && s.wallets.length === 0 ? demoState("free").wallets : s.wallets,
    }));
    toast(`KYB 已切换为：${status}`);
  };
  const importCaseTemplates = (kind: "residential" | "debt" | "both") => {
    const includeResidential = kind !== "debt";
    const includeDebt = kind !== "residential";
    setState((s) => {
      const currentEntity = s.company?.name || companyDemo.name;
      const wallet =
        s.wallets.find((item) => item.status.includes("已验证")) ||
        ({
          id: "WAL-CASE-01",
          name: "双案例企业结算钱包",
          type: "MPC 钱包（模拟）",
          address: "0x1111111111111111111111111111111111111111",
          network: "OP Mainnet",
          status: "已验证",
          isDefault: true,
        } as const);
      const residentialAsset: Asset = {
        id: "AST-CASE-RES-001",
        name: "北京朝阳住宅租金收益项目",
        code: "AST-DEMO-RES-001",
        category: "房地产",
        subtype: "住宅物业",
        value: 250000,
        status: "Ready",
        updated: "刚刚",
        location: "中国北京市朝阳区",
        address: "北京市朝阳区建国路虚构测试小区1号楼1201室",
        details: {
          address: "北京市朝阳区建国路虚构测试小区1号楼1201室",
          propertyLayout: "两室一厅一卫",
          area: 80,
          use: "普通住宅",
          occupancy: "已出租",
          owner: currentEntity,
          rightNature: "所有权（仅演示，尚未经核验）",
          relation: "同一主体",
          agreedPriceCny: 2000000,
          appraisalCny: 1900000,
          appraisalDate: "2026-10-31",
          appraiser: "北京示例不动产评估有限公司（虚构）",
          monthlyRentCny: 8000,
          frequency: "按月",
          leaseStart: "2026-10-01",
          leaseEnd: "2027-09-30",
          operator: currentEntity,
        },
        files: [
          ["DEMO_Property_Ownership.pdf", "权属证明"],
          ["DEMO_Property_Appraisal.pdf", "估值依据"],
          ["DEMO_Rental_Agreement.pdf", "租赁合同"],
        ].map(([name, category], index) => ({
          id: `FILE-RES-${index + 1}`,
          name,
          category,
          status: "可引用",
        })),
        missing: [],
      };
      const debtAsset: Asset = {
        id: "AST-CASE-DEBT-001",
        name: "华北物流企业借款债权",
        code: "AST-DEMO-DEBT-001",
        category: "债权与应收款",
        subtype: "单笔企业借款债权",
        value: 400000,
        status: "Ready",
        updated: "刚刚",
        location: "中国北京市朝阳区",
        details: {
          contractNumber: "DEMO-LOAN-2026-001",
          signedDate: "2026-10-01",
          creditor: currentEntity,
          debtor: "华北物流科技有限公司（示例）",
          principal: 400000,
          outstanding: 400000,
          annualRate: 12,
          interestStart: "2026-12-01",
          maturity: "2028-12-01",
          repayment: "到期一次还本",
          performance: "正常履约",
          guarantee: "无",
          restriction: "无",
          valuation: 400000,
          valuationDate: "2026-10-01",
        },
        files: [
          ["DEMO_Loan_Agreement.pdf", "借款合同"],
          ["DEMO_Debt_Ownership.pdf", "债权证明"],
          ["DEMO_Outstanding_Balance.pdf", "余额证明"],
          ["DEMO_Debt_Valuation.pdf", "估值依据"],
        ].map(([name, category], index) => ({
          id: `FILE-DEBT-${index + 1}`,
          name,
          category,
          status: "可引用",
        })),
        missing: [],
      };
      const residentialInstrument: Instrument = {
        id: "INS-CASE-RES-V1",
        assetId: residentialAsset.id,
        name: "朝阳住宅租金收益参与权",
        type: "收益参与权",
        version: "v1",
        totalRights: 25000,
        unit: "收益参与份额",
        tokenCap: 25000,
        used: 25000,
        status: "Ready",
        updated: "刚刚",
        terms: {
          responsibleParty: currentEntity,
          rightsDescription: "住宅租赁合同下实际收到的可分配租金收益参与权，不转移房产产权",
          revenueSource: "该住宅租赁合同下实际收到的可分配租金",
          participationRate: 100,
          frequency: "每月",
          startDate: "2026-10-01",
          maturityDate: "2027-09-30",
          expiryArrangement: "权益期限终止，待合法清算；不承诺返还本金",
        },
        files: [
          {
            id: "FILE-RES-INS-1",
            name: "DEMO_Rental_Revenue_Participation_Agreement.pdf",
            category: "核心协议",
            status: "可引用",
          },
        ],
        missing: [],
      };
      const debtInstrument: Instrument = {
        id: "INS-CASE-DEBT-V1",
        assetId: debtAsset.id,
        name: "华北物流债权收益发行权益",
        type: "债权",
        version: "v1",
        totalRights: 400000,
        unit: "USDT 本金",
        tokenCap: 4000,
        used: 4000,
        status: "Ready",
        updated: "刚刚",
        terms: {
          responsibleParty: currentEntity,
          rightsDescription: "发行企业对投资者承担独立的固定利率债权偿付义务",
          principal: 400000,
          annualRate: 12,
          interestMethod: ACTUAL_365_FIXED,
          frequency: "每月付息",
          startDate: "2026-12-01",
          maturityDate: "2028-12-01",
          repayment: "到期一次还本金",
        },
        files: [
          {
            id: "FILE-DEBT-INS-1",
            name: "DEMO_Investor_Debt_Agreement.pdf",
            category: "核心协议",
            status: "可引用",
          },
        ],
        missing: [],
      };
      const residentialOffering: Offering = {
        id: "OFF-CASE-RES-001",
        assetId: residentialAsset.id,
        instrumentId: residentialInstrument.id,
        name: "朝阳住宅租金收益参与权首期",
        round: "第 1 期",
        tokens: 25000,
        price: 10,
        start: "2026-11-01",
        end: "2026-11-30",
        status: "准备就绪",
        walletId: wallet.id,
        summary: "住宅租赁合同实际可分配租金的 100% 收益参与安排，不代表房产产权或本金返还。",
        minimum: 1000,
        disclosureFiles: [
          {
            id: "FILE-RES-OFF-1",
            name: "DEMO_Residential_Offering_Disclosure.pdf",
            category: "发行披露",
            status: "可引用",
          },
        ],
        confirmed: true,
        contractStatus: "未申请",
      };
      const debtOffering: Offering = {
        id: "OFF-CASE-DEBT-001",
        assetId: debtAsset.id,
        instrumentId: debtInstrument.id,
        name: "华北物流投资者债权首期",
        round: "第 1 期",
        tokens: 4000,
        price: 100,
        start: "2026-11-01",
        end: "2026-11-30",
        status: "准备就绪",
        walletId: wallet.id,
        summary: "发行企业承担 12% 固定年利率、每月付息、到期还本的独立投资者债权义务。",
        minimum: 1000,
        disclosureFiles: [
          {
            id: "FILE-DEBT-OFF-1",
            name: "DEMO_Debt_Offering_Disclosure.pdf",
            category: "发行披露",
            status: "可引用",
          },
        ],
        confirmed: true,
        contractStatus: "未申请",
      };
      const nextAssets = [
        ...(includeResidential ? [residentialAsset] : []),
        ...(includeDebt ? [debtAsset] : []),
      ].filter((item) => !s.assets.some((existing) => existing.id === item.id));
      const nextInstruments = [
        ...(includeResidential ? [residentialInstrument] : []),
        ...(includeDebt ? [debtInstrument] : []),
      ].filter((item) => !s.instruments.some((existing) => existing.id === item.id));
      const nextOfferings = [
        ...(includeResidential ? [residentialOffering] : []),
        ...(includeDebt ? [debtOffering] : []),
      ].filter((item) => !s.offerings.some((existing) => existing.id === item.id));
      return ensureProjects({
        ...s,
        company: s.company || { ...companyDemo },
        kybStatus: "已通过",
        plan: "Standard",
        planEnd: s.planEnd || "2027-11-13",
        wallets: s.wallets.length ? s.wallets : [wallet],
        assets: [...nextAssets, ...s.assets],
        instruments: [...nextInstruments, ...s.instruments],
        offerings: [...nextOfferings, ...s.offerings],
        scenario:
          kind === "both"
            ? "双案例资料模板"
            : kind === "debt"
              ? "债权案例资料模板"
              : "住宅案例资料模板",
      });
    });
    toast("案例资料模板已幂等导入；未生成投资者、付款、登记、合约、Token 或收益");
  };
  const scanPendingFiles = () => {
    setState((s) => {
      const assets = s.assets.map((asset) => {
        const hadPending = asset.files?.some((file) => file.status === "待扫描");
        const next = {
          ...asset,
          files: asset.files?.map((file) => ({ ...file, status: "可引用" as const })),
        };
        const missing = assetMissing(next, s);
        return { ...next, missing, status: hadPending ? ("Draft" as const) : asset.status };
      });
      const instruments = s.instruments.map((instrument) => {
        const hadPending = instrument.files?.some((file) => file.status === "待扫描") || (instrument.spv && [instrument.spv.registrationFile, instrument.spv.assetAuthorityFile, instrument.spv.rightsFile].some(file => file.status === "待扫描"));
        const next = {
          ...instrument,
          files: instrument.files?.map((file) => ({ ...file, status: "可引用" as const })),
          spv: instrument.spv ? {
            ...instrument.spv,
            registrationFile: { ...instrument.spv.registrationFile, status: "可引用" as const },
            assetAuthorityFile: { ...instrument.spv.assetAuthorityFile, status: "可引用" as const },
            rightsFile: { ...instrument.spv.rightsFile, status: "可引用" as const },
          } : undefined,
        };
        const missing = instrumentMissing(
          next,
          assets.find((asset) => asset.id === next.assetId),
        );
        return { ...next, missing, status: hadPending ? ("Draft" as const) : instrument.status };
      });
      return ensureProjects({
        ...s,
        assets,
        instruments,
        offerings: s.offerings.map((offering) => ({
          ...offering,
          disclosureFiles: offering.disclosureFiles?.map((file) => ({
            ...file,
            status: "可引用" as const,
          })),
        })),
        distributions: s.distributions.map((distribution) =>
          distribution.proofFile?.status === "待扫描"
            ? {
                ...distribution,
                proofFile: { ...distribution.proofFile, status: "可引用" as const },
                status: distribution.blockedReason ? "草稿·待补充" : "待复核",
              }
            : distribution,
        ),
        rentReports: s.rentReports.map(report => report.proofFile.status === "待扫描"
          ? { ...report, proofFile: { ...report.proofFile, status: "可引用" as const }, status: "待确认" as const } : report),
        mockEvidenceFiles: s.mockEvidenceFiles.map(file => file.status === "待扫描" ? { ...file, status: "可引用" as const } : file),
        mockEvents: [
          {
            id: `EVT-${Date.now()}`,
            offeringId: selectedOfferingId || "DOCUMENTS",
            type: "文件扫描",
            result: "模拟可引用",
            time: "刚刚",
            detail: "将当前待扫描的本地文件标记为可引用",
          },
          ...s.mockEvents,
        ],
      });
    });
    toast("文件状态已更新；请回到详情运行资料检查");
  };
  const verifyPendingWallets = () => {
    if (!state.wallets.some((wallet) => wallet.status === "待验证" || wallet.status === "生成中"))
      return toast("没有待处理的钱包");
    setState((s) => ({
      ...s,
      wallets: s.wallets.map((wallet) =>
        wallet.status === "待验证" || wallet.status === "生成中"
          ? { ...wallet, status: "已验证" }
          : wallet,
      ),
      mockEvents: [
        {
          id: `EVT-${Date.now()}`,
          offeringId: "WALLET",
          type: "钱包 Provider",
          result: "模拟已验证",
          time: "刚刚",
          detail: "完成待处理钱包的模拟 Provider / 签名验证",
        },
        ...s.mockEvents,
      ],
    }));
    toast("待处理钱包已模拟验证，可供 Offering 选择");
  };
  const createMockRentEvidence = () => {
    setState(current => {
      if (current.mockEvidenceFiles.some(file => file.id === "FILE-MOCK-RENT-202612")) {
        queueMicrotask(() => toast("Sandbox 收益证明引用已存在，未重复创建"));
        return current;
      }
      queueMicrotask(() => toast("收益证明引用已添加；请在上报表单选择并核对文件状态"));
      return { ...current, mockEvidenceFiles: [...current.mockEvidenceFiles, {
        id: "FILE-MOCK-RENT-202612", name: "Rental_Income_Statement_202612.pdf",
        category: "收益依据", status: "待扫描" as const, version: 1,
      }] };
    });
  };
  const requireStandard = () => {
    if (state.plan === "Standard") return true;
    toast(
      `当前套餐为 ${state.plan}：Free 仅支持资料准备与内部预览，Mock 认购、资金、部署、Mint 和收益运营需要 Standard`,
    );
    return false;
  };
  const scenarioPeople = (current: AppState) => {
    const offering = current.offerings.find(row => row.id === selectedOfferingId);
    const instrument = current.instruments.find(row => row.id === offering?.instrumentId);
    return instrument?.type === "债权"
      ? [{ name: "投资者甲（虚构）", ratio: 0.625, type: "自然人" as const }, { name: "投资者丙（虚构）", ratio: 0.375, type: "自然人" as const }]
      : [{ name: "张先生（虚构）", ratio: 0.5, type: "自然人" as const }, { name: "李女士（虚构）", ratio: 0.3, type: "自然人" as const }, { name: "某投资机构（虚构）", ratio: 0.2, type: "机构" as const }];
  };
  const runScenarioStep = (title: string, step: (current: AppState) => { state: AppState; changed: boolean; error?: string }) => {
    if (!requireStandard()) return;
    setState(current => {
      const result = step(current);
      queueMicrotask(() => toast(result.error || (result.changed ? "业务状态已更新，请核对对应页面" : "已有记录，未重复生成")));
      if (!result.changed) return current;
      return { ...result.state, mockEvents: [{ id: `EVT-M03-${Date.now()}-${Math.random()}`, offeringId: selectedOfferingId,
        type: title, result: "Sandbox Mock", time: "刚刚", detail: title }, ...result.state.mockEvents] };
    });
  };
  const applyAll = (current: AppState, action: (next: AppState, index: number) => { state: AppState; changed: boolean; error?: string }, count: number) => {
    let next = current;
    let changed = false;
    for (let index = 0; index < count; index++) {
      const result = action(next, index);
      if (result.error) return { state: current, changed: false, error: result.error };
      changed ||= result.changed;
      next = result.state;
    }
    return { state: next, changed };
  };
  const createCaseInvestors = () => runScenarioStep("创建模拟投资者", current => applyAll(current, (next, index) => {
    const person = scenarioPeople(next)[index];
    return createMockInvestor(next, selectedOfferingId, person.name, person.type, `case:${selectedOfferingId}:${index}`);
  }, scenarioPeople(current).length));
  const approveCaseKyc = () => runScenarioStep("Mock KYC 审核", current => applyAll(current, (next, index) => {
    const investor = next.investors.find(row => row.requestKey === `case:${selectedOfferingId}:${index}`);
    return approveMockInvestorKyc(next, investor?.id || "");
  }, scenarioPeople(current).length));
  const createCaseOrders = () => runScenarioStep("提交模拟认购订单", current => applyAll(current, (next, index) => {
    const investor = next.investors.find(row => row.requestKey === `case:${selectedOfferingId}:${index}`);
    const offering = next.offerings.find(row => row.id === selectedOfferingId);
    if (!investor || !offering) return { state: next, changed: false, error: "请先创建模拟投资者" };
    const quantity = Math.round(offering.tokens * scenarioPeople(next)[index].ratio);
    return createMockOrder(next, selectedOfferingId, investor.id, quantity, `case-order:${selectedOfferingId}:${index}`, next.sandboxClock);
  }, scenarioPeople(current).length));
  const finalMatchPayments = () => runScenarioStep("模拟支付结果", current => {
    const orders = current.orders.filter(row => row.offeringId === selectedOfferingId && row.environment === "Sandbox");
    if (!orders.length) return { state: current, changed: false, error: "请先提交模拟订单" };
    return applyAll(current, (next, index) => recordMockPayment(next, orders[index].id,
      `case-payment:${orders[index].id}:${paymentAttempt}`, paymentOutcome, new Date().toISOString()), orders.length);
  });
  const allocate = () => runScenarioStep("逐笔配售", current => {
    const orders = current.orders.filter(row => row.offeringId === selectedOfferingId && row.environment === "Sandbox");
    if (!orders.length) return { state: current, changed: false, error: "请先提交模拟订单" };
    return applyAll(current, (next, index) => allocateMockOrder(next, orders[index].id, `${next.sandboxClock}T12:00:00+08:00`), orders.length);
  });
  const registerHolders = () => runScenarioStep("模拟法定登记", current => {
    const orders = current.orders.filter(row => row.offeringId === selectedOfferingId && row.environment === "Sandbox");
    if (!orders.length) return { state: current, changed: false, error: "请先完成配售" };
    return applyAll(current, (next, index) => registerMockHolder(next, orders[index].id, `${next.sandboxClock}T12:00:00+08:00`), orders.length);
  });
  const deliverTokens = () => runScenarioStep("模拟 Token 交付", current => {
    const orders = current.orders.filter(row => row.offeringId === selectedOfferingId && row.environment === "Sandbox");
    if (!orders.length) return { state: current, changed: false, error: "请先完成模拟登记" };
    return applyAll(current, (next, index) => deliverMockTokens(next, orders[index].id, new Date().toISOString()), orders.length);
  });
  const recordHolderSnapshot = () => runScenarioStep("固定持有人快照", current => createHolderSnapshot(current,
    selectedOfferingId, snapshotDate, new Date().toISOString()));
  const simulateRemainingDebtCoupons = () => runScenarioStep("逐期模拟剩余债权月息", current => {
    const schedule = current.debtSchedules.find(row => row.offeringId === selectedOfferingId);
    if (!schedule) return { state: current, changed: false, error: "请先在存续管理生成债权付息计划" };
    if (current.sandboxClock < schedule.maturityDate) return { state: current, changed: false, error: `请先将 Sandbox 测试日期推进至 ${schedule.maturityDate}` };
    let next = current;
    let changed = false;
    for (const event of current.debtInterestEvents.filter(row => row.scheduleId === schedule.id)) {
      let batch = next.distributions.find(row => row.interestEventId === event.id);
      if (batch?.status === "支付完成") continue;
      if (!next.holderSnapshots.some(row => row.offeringId === selectedOfferingId && row.recordDate === event.recordDate)) {
        const result = createHolderSnapshot(next, selectedOfferingId, event.recordDate, `${next.sandboxClock}T12:00:00+08:00`);
        if (result.error) return { state: current, changed: false, error: result.error };
        next = result.state; changed ||= result.changed;
      }
      if (!batch) {
        const result = createDebtInterestBatch(next, event.id);
        if (result.error) return { state: current, changed: false, error: result.error };
        next = result.state; changed ||= result.changed;
        batch = next.distributions.find(row => row.interestEventId === event.id);
      }
      if (!batch) return { state: current, changed: false, error: "利息批次未生成" };
      if (batch.status === "待复核") {
        const result = confirmDebtBatch(next, batch.id);
        if (result.error) return { state: current, changed: false, error: result.error };
        next = result.state; changed ||= result.changed;
      }
      for (const line of batch.items || []) {
        if (next.distributions.find(row => row.id === batch!.id)?.items?.find(row => row.holderId === line.holderId)?.status === "支付完成") continue;
        const result = payMockDistributionLine(next, batch.id, line.holderId,
          `debt-coupon:${batch.id}:${line.holderId}:1`, "success", `${next.sandboxClock}T12:00:00+08:00`);
        if (result.error) return { state: current, changed: false, error: result.error };
        next = result.state; changed ||= result.changed;
      }
    }
    return { state: next, changed };
  });
  const payConfirmedDistribution = () => {
    if (!requireStandard()) return;
    const selectedBatch = state.distributions.find(item => item.id === selectedPayoutBatchId && item.offeringId === selectedOfferingId)
      || state.distributions.find(item => item.offeringId === selectedOfferingId && item.status === "已确认" && item.calculationStatus);
    if (selectedBatch?.calculationStatus) {
      const line = selectedBatch.items?.find(item => item.holderId === selectedPayoutHolderId)
        || selectedBatch.items?.find(item => item.status !== "支付完成");
      if (!line) return toast("当前批次没有待支付明细");
      if (!/^\d+$/.test(distributionAttempt)) return toast("请输入有效的支付意图尝试编号");
      setState(current => {
        const result = payMockDistributionLine(current, selectedBatch.id, line.holderId,
          `distribution:${selectedBatch.id}:${line.holderId}:${distributionAttempt}`, distributionOutcome, `${current.sandboxClock}T12:00:00+08:00`);
        queueMicrotask(() => toast(result.error || (result.changed ? `已记录 ${line.holderId} 的 Sandbox 支付结果；请核对批次与投资者收益` : "已有原支付结果，未重复生成")));
        return result.state;
      });
      return;
    }
    const distribution = state.distributions.find(
      (item) => item.offeringId === selectedOfferingId && item.status === "待注资",
    );
    if (!distribution) return toast("当前 Offering 没有已确认且待注资的批次");
    setState((s) => ({
      ...s,
      distributions: s.distributions.map((item) =>
        item.id === distribution.id
          ? {
              ...item,
              status: "支付完成",
              paidAt: "刚刚",
              items: item.items?.map((line) => ({ ...line, status: "支付完成" })),
            }
          : item,
      ),
      mockEvents: [
        {
          id: `EVT-${Date.now()}`,
          offeringId: selectedOfferingId,
          type: `${distribution.eventType || "收益"}付款`,
          result: "模拟支付完成",
          time: "刚刚",
          detail: `${distribution.id} 共 ${formatU(distribution.gross)}，不代表真实资金清偿`,
        },
        ...s.mockEvents,
      ],
    }));
    toast(`${distribution.eventType || "收益"}已逐笔模拟支付；重试不会生成重复付款`);
  };
  return (
    <div className="modal-layer">
      <div className="backdrop" onClick={close} />
      <div className="demo-console">
        <div className="demo-head">
          <div className="demo-logo">
            <Sparkles size={20} />
          </div>
          <div>
            <span>INTERNAL DEMO TOOLS</span>
            <h2>演示控制台</h2>
          </div>
          <button onClick={close}>
            <X size={20} />
          </button>
        </div>
        <div className="demo-notice">
          <AlertCircle size={17} />
          <p>
            以下操作只修改浏览器本地 Mock 数据。资金、登记、支付与链上结果均不代表真实生产执行。
          </p>
        </div>
        <div className="demo-body">
          <section>
            <h3>
              <span>01</span>场景快照
            </h3>
            <div className="scenario-grid">
              <button onClick={() => load("free")}>
                <FileText size={18} />
                <b>Free 资料准备</b>
                <small>KYB 通过 · 6 个资产 · 准备资料</small>
              </button>
              <button onClick={() => load("standard")}>
                <Zap size={18} />
                <b>Standard 已激活</b>
                <small>钱包 · 资产 · 权益 · Offering</small>
              </button>
              <button onClick={() => load("operations")} className="recommended">
                <span>推荐</span>
                <PackageCheck size={18} />
                <b>完整发行运营</b>
                <small>投资者、订单、资金、Token、收益</small>
              </button>
              <button onClick={() => load("exception")}>
                <AlertCircle size={18} />
                <b>异常与降级</b>
                <small>付款差异 · 交付中 · 套餐到期</small>
              </button>
              <button onClick={() => importCaseTemplates("residential")}>
                <Landmark size={18} />
                <b>新建住宅案例</b>
                <small>导入双资产规格中的住宅资料模板，不创建运营事实</small>
              </button>
              <button onClick={() => importCaseTemplates("debt")}>
                <FileText size={18} />
                <b>新建债权案例</b>
                <small>导入借款债权资料模板，不创建运营事实</small>
              </button>
              <button onClick={() => importCaseTemplates("both")}>
                <Layers3 size={18} />
                <b>两者均导入</b>
                <small>稳定 ID、幂等导入，后续事件仍需逐步执行</small>
              </button>
            </div>
          </section>
          <section>
            <h3>
              <span>02</span>KYB 审核模拟
            </h3>
            <div className="control-row">
              <Button
                variant="secondary"
                onClick={() => {
                  setState((s) => ({
                    ...s,
                    company: Object.fromEntries(Object.entries(companyDemo).map(([key, value]) => [key, s.company?.[key as keyof typeof companyDemo] || value])) as typeof companyDemo,
                    kybStatus: "草稿",
                    kybFiles: s.kybFiles.length ? s.kybFiles : ["DEMO_Business_License.pdf", "DEMO_UBO_Declaration.pdf"],
                  }));
                  go("company", "企业资料与 KYB");
                  close();
                  toast("KYB 演示资料已填充");
                }}
              >
                填充资料
              </Button>
              {(["审核中", "待补件", "未通过", "已通过"] as const).map((x) => (
                <Button variant="ghost" key={x} onClick={() => setKyb(x)}>
                  {x}
                </Button>
              ))}
            </div>
          </section>
          <section>
            <h3>
              <span>03</span>套餐状态
            </h3>
            <div className="control-row">
              {(["Free", "Standard", "宽限期", "已到期"] as const).map((x) => (
                <Button
                  variant={state.plan === x ? "primary" : "ghost"}
                  key={x}
                  onClick={() => {
                    setState((s) => ({
                      ...s,
                      plan: x,
                      planEnd: x === "Standard" ? "2027-11-13" : s.planEnd,
                    }));
                    toast(`套餐已切换为 ${x}`);
                  }}
                >
                  {x}
                </Button>
              ))}
            </div>
          </section>
          <section>
            <h3>
              <span>04</span>资料扫描与业务事件
            </h3>
            <label className="field">
              <span>作用于 Offering</span>
              <select
                value={selectedOfferingId}
                onChange={(e) => setSelectedOfferingId(e.target.value)}
              >
                <option value="">请选择已创建的 Offering</option>
                {state.offerings.map((offering) => (
                  <option value={offering.id} key={offering.id}>
                    {offering.name} · {offering.status}
                  </option>
                ))}
              </select>
            </label>
            <div className="info-note"><ShieldCheck size={17} /><p>Sandbox 发行测试控制区：只处理当前 Offering 的原发行任务；不会连接生产合约、钱包私钥或资金。</p></div>
            <label className="field">
              <span>Sandbox 测试日期</span>
              <input type="date" value={sandboxDate} onChange={(event) => setSandboxDate(event.target.value)} />
            </label>
            <Button variant="secondary" onClick={() => {
              if (!sandboxDate) return toast("请选择 Sandbox 测试日期");
              setState((current) => refreshSandboxSale(current, sandboxDate));
              toast("Sandbox 认购状态已按测试日期刷新");
            }}>刷新 Sandbox 认购窗口</Button>
            <div className="mock-step-list">
              <button onClick={executeSandboxTask}>
                <span>发</span><div><b>执行已提交的 Sandbox 任务</b><small>仅将原任务从已提交推进至执行中</small></div>
              </button>
            </div>
            <label className="field">
              <span>原任务模拟结果／Unknown 查询结果</span>
              <select value={sandboxResult} onChange={(event) => setSandboxResult(event.target.value as typeof sandboxResult)}>
                <option value="success">Sandbox 成功并核验</option>
                <option value="failed">执行失败</option>
                <option value="unknown">Unknown：仍无法核验</option>
              </select>
            </label>
            {sandboxResult === "failed" && <label className="field"><span>模拟失败原因</span><input value={sandboxFailureReason} onChange={(event) => setSandboxFailureReason(event.target.value)} /></label>}
            <Button variant="secondary" onClick={settleSandboxTask}>记录或查询原任务结果</Button>
            {state.issuanceTasks.find((item) => item.offeringId === selectedOfferingId)?.status === "失败" && <Button variant="secondary" onClick={() => setState((current) => {
              const result = retryFailedSandboxIssuance(current, selectedOfferingId, new Date().toISOString());
              queueMicrotask(() => toast(result.error || "原失败任务已重新提交，未创建第二任务"));
              return result.state;
            })}>重试原失败任务</Button>}
            <p className="body-copy">当前任务：{state.issuanceTasks.find((item) => item.offeringId === selectedOfferingId)?.status || "未发起"}；发布快照：{state.publications.find((item) => item.offeringId === selectedOfferingId)?.id || "无"}</p>
            <div className="mock-step-list">
              <button onClick={verifyPendingWallets}>
                <span>00</span>
                <div>
                  <b>验证待处理钱包</b>
                  <small>模拟 Provider / 签名结果，不请求私钥</small>
                </div>
              </button>
              <button onClick={scanPendingFiles}>
                <span>01</span>
                <div>
                  <b>扫描当前待处理文件</b>
                  <small>更新 Asset / Instrument / 披露文件可引用状态</small>
                </div>
              </button>
              <button onClick={createMockRentEvidence}><span>01A</span><div><b>创建 Sandbox 租金证明引用</b><small>仅文件元数据，无真实租金收款；上报时从列表选择</small></div></button>
              <button onClick={createCaseInvestors}>
                <span>02</span>
                <div>
                  <b>创建模拟投资者</b>
                  <small>住宅 3 人，债权 2 人；新建后 KYC 待审核</small>
                </div>
              </button>
              <button onClick={approveCaseKyc}>
                <span>03</span>
                <div>
                  <b>Mock KYC 审核通过</b>
                  <small>仅适用于 Sandbox 模拟投资者</small>
                </div>
              </button>
              <button onClick={createCaseOrders}>
                <span>04</span>
                <div>
                  <b>提交模拟认购订单</b>
                  <small>按已确认价格与当前认购窗口生成固定报价订单</small>
                </div>
              </button>
              <label className="field"><span>Mock 支付结果</span><select value={paymentOutcome} onChange={event => setPaymentOutcome(event.target.value as typeof paymentOutcome)}><option value="success">最终匹配</option><option value="failed">失败</option><option value="unknown">Unknown（查询原支付意图）</option></select></label>
              <label className="field"><span>支付意图尝试编号（失败后可递增；Unknown 保持原编号）</span><input type="number" min="1" value={paymentAttempt} onChange={event => setPaymentAttempt(event.target.value)} /></label>
              <button onClick={finalMatchPayments}>
                <span>05</span>
                <div>
                  <b>记录或查询 Mock 支付</b>
                  <small>付款结果独立记录；Unknown 不创建第二个支付意图</small>
                </div>
              </button>
              <button onClick={allocate}>
                <span>06</span>
                <div>
                  <b>执行逐笔配售</b>
                  <small>最终匹配后生成配售记录；此时尚无持有人</small>
                </div>
              </button>
              <button onClick={registerHolders}>
                <span>07</span>
                <div>
                  <b>模拟持有人登记</b>
                  <small>按配售结果建立明确标识的 Sandbox 持有人记录</small>
                </div>
              </button>
              <button onClick={deliverTokens}><span>08</span><div><b>模拟 Token 交付</b><small>与登记分开，按订单逐笔记录并防重复</small></div></button>
              <label className="field"><span>持有人快照 Record Date</span><input type="date" value={snapshotDate} onChange={event => setSnapshotDate(event.target.value)} /></label>
              <button onClick={recordHolderSnapshot}><span>09</span><div><b>固定持有人快照</b><small>按登记生效时间读取有效持有人，固定本期权益</small></div></button>
              <label className="field"><span>待处理分配批次</span><select value={selectedPayoutBatchId} onChange={event => { setSelectedPayoutBatchId(event.target.value); setSelectedPayoutHolderId(""); }}><option value="">选择当前 Offering 最新待支付批次</option>{state.distributions.filter(item => item.offeringId === selectedOfferingId && item.status === "已确认").map(item => <option key={item.id} value={item.id}>{item.id} · {item.eventType} · {item.paymentStatus || "未发起"}</option>)}</select></label>
              <label className="field"><span>逐笔支付对象</span><select value={selectedPayoutHolderId} onChange={event => setSelectedPayoutHolderId(event.target.value)}><option value="">自动选择下一笔待支付明细</option>{(state.distributions.find(item => item.id === selectedPayoutBatchId) || state.distributions.find(item => item.offeringId === selectedOfferingId && item.status === "已确认"))?.items?.map(item => <option key={item.holderId} value={item.holderId}>{item.holderId} · {formatU6(item.amount)} · {item.status}</option>)}</select></label>
              <label className="field"><span>Mock 分配支付结果</span><select value={distributionOutcome} onChange={event => setDistributionOutcome(event.target.value as typeof distributionOutcome)}><option value="success">模拟已支付</option><option value="failed">失败</option><option value="unknown">Unknown（查询原意图）</option></select></label>
              <label className="field"><span>分配支付尝试编号</span><input type="number" min="1" value={distributionAttempt} onChange={event => setDistributionAttempt(event.target.value)} /></label>
              <button onClick={payConfirmedDistribution}>
                <span>10</span>
                <div>
                  <b>模拟收益 / 本金支付</b>
                  <small>仅处理已确认批次；逐笔模拟支付、查询 Unknown 和失败重试</small>
                </div>
              </button>
              <button onClick={simulateRemainingDebtCoupons}><span>11</span><div><b>逐期模拟剩余债权月息</b><small>仅 Sandbox：逐期固定快照、创建并确认独立批次、逐笔记录模拟到账；已有 Unknown 需先手工查询</small></div></button>
              <button onClick={() => runScenarioStep("更新债权模拟名册", current => settleDebtRegistry(current, selectedOfferingId))}><span>12</span><div><b>更新清偿后模拟持有人登记</b><small>全部月息和本金支付完成后，法律权益数量归零</small></div></button>
              <button onClick={() => runScenarioStep("处置债权模拟 Token", current => disposeDebtTokens(current, selectedOfferingId, `${current.sandboxClock}T12:00:00+08:00`))}><span>13</span><div><b>模拟到期 Token 处置</b><small>与名册清偿分开，逐持有人留存模拟处置记录</small></div></button>
              <button onClick={() => runScenarioStep("确认债权模拟清偿", current => completeDebt(current, selectedOfferingId, `${current.sandboxClock}T12:00:00+08:00`))}><span>14</span><div><b>确认 Sandbox 债权清偿完成</b><small>仅在本息、名册、Token 和所有义务均结清后产生唯一完成记录</small></div></button>
            </div>
          </section>
          <section>
            <h3>
              <span>05</span>事件历史
            </h3>
            <div className="mock-event-log">
              {state.mockEvents.slice(0, 6).map((event) => (
                <div key={event.id}>
                  <Status value={event.result} />
                  <span>
                    <b>{event.type}</b>
                    <small>
                      {event.offeringId} · {event.detail}
                    </small>
                  </span>
                  <time>{event.time}</time>
                </div>
              ))}
              {!state.mockEvents.length && <p>尚未执行 Mock 生产事件。</p>}
            </div>
          </section>
          <section>
            <h3>
              <span>06</span>当前数据
            </h3>
            <div className="data-counts">
              <span>
                <b>{state.assets.length}</b>资产
              </span>
              <span>
                <b>{state.offerings.length}</b>Offering
              </span>
              <span>
                <b>{state.investors.length}</b>投资者
              </span>
              <span>
                <b>{state.orders.length}</b>订单
              </span>
              <span>
                <b>{state.tokens.length}</b>Token 记录
              </span>
            </div>
          </section>
        </div>
        <div className="demo-footer">
          <div>
            <b>当前：{state.scenario}</b>
            <small>刷新页面后仍会保留当前状态</small>
          </div>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm("确认清除全部本地演示数据并恢复首次进入状态？")) {
                setState({ ...emptyState, messages: emptyState.messages.map((x) => ({ ...x })) });
                go("dashboard");
                close();
                toast("已重置当前演示副本；旧版原始记录仍保留");
              }
            }}
          >
            <RefreshCcw size={15} />
            重置全部数据
          </Button>
        </div>
      </div>
    </div>
  );
}

function DrawerPanel({
  drawer,
  state,
  setState,
  setDrawer,
  close,
  go,
  toast,
  inline = false,
}: {
  drawer: NonNullable<Drawer>;
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  setDrawer: (drawer: Drawer) => void;
  close: () => void;
  go: (m: ModuleId, t?: string) => void;
  toast: (s: string) => void;
  inline?: boolean;
}) {
  const [confirmAction, setConfirmAction] = useState<"offering" | "distribution" | null>(null);
  const [declarationFor, setDeclarationFor] = useState("");
  const requestClose = () => {
    if (drawer.type === "wallet-create" && !confirm("关闭将放弃尚未保存的钱包信息，确认继续？"))
      return;
    close();
  };
  const titleMap: Record<string, string> = {
    "asset-detail": "资产详情",
    "asset-create": "创建资产",
    "asset-edit": "编辑资产资料",
    "instrument-detail": "权益结构详情",
    "instrument-create": "配置权益结构",
    "offering-detail": "Offering 详情",
    "issuance-readiness": "发行准备资料",
    "offering-create": "新建 Offering",
    "investor-detail": "投资者详情",
    "order-detail": "订单详情",
    "holder-detail": "持有人详情",
    "payment-detail": "付款详情",
    "token-detail": "Token 操作详情",
    "wallet-detail": "钱包详情",
    "wallet-create": "绑定钱包",
    "distribution-detail": "分配批次详情",
    "distribution-create": "创建分配批次",
    "rent-report-create": "上报住宅净租金",
    "rent-batch-create": "创建住宅租金分配批次",
    "equity-dividend-create": "创建普通股股息分配",
    "equity-capital-update": "更新股本信息",
    "equity-announcement-create": "股权公告",
    "debt-interest-create": "创建债权月息批次",
    "debt-principal-create": "创建到期本金偿还批次",
    catalog: "资产分类目录",
  };
  if (drawer.type === "portal-preview") return <PortalPreview state={state} close={close} />;
  const asset = state.assets.find((x) => x.id === drawer.id);
  const assetInstrument = asset ? state.instruments.find((item) => item.assetId === asset.id) : undefined;
  const assetOfferings = asset ? state.offerings.filter((item) => item.assetId === asset.id) : [];
  const ins = state.instruments.find((x) => x.id === drawer.id);
  const instrumentOfferings = ins ? state.offerings.filter((item) => item.instrumentId === ins.id) : [];
  const capacityView = ins ? instrumentCapacityView(ins, instrumentOfferings, state.allocations) : null;
  const off = state.offerings.find((x) => x.id === drawer.id);
  const readinessReport = state.readinessReports.find((item) => item.offeringId === off?.id);
  const readinessStale = !!off && !!readinessReport && readinessReport.fingerprint !== readinessFingerprint(state, off.id);
  const issuanceTask = state.issuanceTasks.find((item) => item.offeringId === off?.id);
  const publication = state.publications.find((item) => item.offeringId === off?.id);
  const draftConditions = off && drawer.type === "offering-detail" ? checkDraftOfferingConditions(state, off.id, new Date().toISOString()) : null;
  const launchOffering = (current: Offering) => setState(latest => {
    const result = confirmAndLaunchSandboxOffering(latest, current.id, current.revision || 1, declarationFor === current.id, new Date().toISOString());
    queueMicrotask(() => toast(result.error || "发行方案已确认并发起演示发行；请查询原任务结果"));
    return result.state;
  });
  const runReadiness = (current: Offering) => {
    setState((latest) => {
      const report = checkIssuanceReadiness(latest, current.id, new Date().toISOString());
      queueMicrotask(() => toast(report.groups.every((item) => item.passed) ? "七组发行准备检查全部通过" : "发行准备仍有未完成事项；请按每组原因返回修改"));
      return { ...latest, readinessReports: [...latest.readinessReports.filter((item) => item.offeringId !== current.id), report] };
    });
  };
  const submitReadiness = (current: Offering) => {
    setState((latest) => {
      const result = submitSandboxIssuance(latest, current.id, declarationFor === current.id, new Date().toISOString());
      if (!demoHostEnabled() || result.error) {
        queueMicrotask(() => toast(result.error || "发行任务已提交，请等待并查询原任务结果"));
        return result.state;
      }
      const executing = advanceSandboxIssuance(result.state, current.id, new Date().toISOString());
      if (executing.error) {
        queueMicrotask(() => toast(executing.error || '发行执行未完成'));
        return result.state;
      }
      const published = resolveSandboxIssuance(executing.state, current.id, 'success', new Date().toISOString());
      queueMicrotask(() => toast(published.error || '演示发行完成，已生成发布快照'));
      return published.state;
    });
  };
  const completeDemoIssuance = (current: Offering) => setState(latest => {
    if (!demoHostEnabled()) return latest;
    const task = latest.issuanceTasks.find(item => item.offeringId === current.id);
    if (!task || !['已提交', '执行中'].includes(task.status)) return latest;
    const executing = task.status === '已提交'
      ? advanceSandboxIssuance(latest, current.id, new Date().toISOString())
      : { state: latest, error: undefined };
    if (executing.error) { queueMicrotask(() => toast(executing.error || '执行未完成')); return latest; }
    const published = resolveSandboxIssuance(executing.state, current.id, 'success', new Date().toISOString());
    queueMicrotask(() => toast(published.error || '演示发行完成，已生成发布快照'));
    return published.state;
  });
  const investor = state.investors.find((x) => x.id === drawer.id);
  const order = state.orders.find((x) => x.id === drawer.id);
  const holder = state.holders.find((x) => x.id === drawer.id);
  const payment = state.payments.find((x) => x.id === drawer.id);
  const orderPayment = order && state.payments.find(row => row.orderId === order.id);
  const orderFunds = orderPayment && receiptView(state, orderPayment);
  const orderRefund = orderPayment && refundView(orderPayment);
  const orderHolder = order && state.holders.find(row => row.orderId === order.id);
  const orderToken = order && state.tokens.find(row => row.orderId === order.id);
  const orderOffering = order && state.offerings.find(row => row.id === order.offeringId);
  const token = state.tokens.find((x) => x.id === drawer.id);
  const wallet = state.wallets.find((x) => x.id === drawer.id);
  const dist = state.distributions.find((x) => x.id === drawer.id);
  const orderRelatedIds = order
    ? [
        order.id,
        ...state.payments.filter((item) => item.orderId === order.id).map((item) => item.id),
        ...state.holders.filter((item) => item.orderId === order.id).map((item) => item.id),
        ...state.tokens.filter((item) => item.orderId === order.id).map((item) => item.id),
      ]
    : [];
  const orderHistory = order
    ? operationRows(state).filter((activity) => orderRelatedIds.includes(activity.object))
    : [];
  const holderOffering = holder
    ? state.offerings.find((offering) => offering.id === holder.offeringId)
    : undefined;
  const holderInstrument = holderOffering
    ? holderOffering.confirmationSnapshot?.instrument || state.instruments.find((instrument) => instrument.id === holderOffering.instrumentId)
    : undefined;
  const holderSnapshots = holder ? state.holderSnapshots.filter(snapshot => snapshot.lines.some(line => line.holderId === holder.id)) : [];
  const rightsHistory = holder ? holderRightsHistory(state, holder) : null;
  const holderDistributions = holder
    ? state.distributions.filter((distribution) =>
        distribution.items?.some((item) => item.holderId === holder.id)
        || holderSnapshots.some(snapshot => snapshot.id === distribution.holderSnapshotId),
      )
    : [];
  const holderUnit = holderInstrument?.type === "股权" ? "股" : holderInstrument?.type === "债权" ? "USDT 名义本金" : holderInstrument?.mappingSchemaVersion === 3 ? "% 收益参与比例" : holderInstrument?.unit || "权益单位";
  const holderCapital = holder && holderOffering && holderInstrument?.type === "股权"
    ? equityCapital(state, holderOffering.assetId, state.sandboxClock) : null;
  const holderPaidIncome = holder
    ? state.investorIncomes.filter(income => income.holderId === holder.id).reduce((sum, income) => sum + income.amount, 0)
      + holderDistributions
        .filter(
          (distribution) =>
            !distribution.calculationStatus && distribution.status === "支付完成" && distribution.eventType !== "债权本金",
        )
        .flatMap((distribution) => distribution.items || [])
        .filter((item) => item.holderId === holder.id && item.status === "支付完成")
        .reduce((sum, item) => sum + item.amount, 0)
    : 0;
  const holderPaidPrincipal = holder ? paidDebtPrincipal(state, holder.offeringId, holder.id) : 0;
  const holderOriginalPrincipal = holder && holderInstrument?.type === "债权"
    ? state.allocations.find(row => row.orderId === holder.orderId)?.rights
      || state.holderSnapshots.find(row => row.offeringId === holder.offeringId && row.lines.some(line => line.holderId === holder.id))
        ?.lines.find(line => line.holderId === holder.id)?.rights || holder.rights
    : 0;
  const invalidCoreDetail =
    (drawer.type === "asset-detail" && !asset) ||
    (drawer.type === "instrument-detail" && !ins) ||
    ((drawer.type === "offering-detail" || drawer.type === "issuance-readiness") && !off);
  const runAssetCheck = (current: Asset) => {
    const missing = assetMissing(current, state);
    setState((s) => ensureProjects({
      ...s,
      assets: s.assets.map((item) =>
        item.id === current.id
          ? { ...item, missing, status: missing.length ? (item.status === "Draft" ? "Draft" : "Preparing") : "Ready", updated: "刚刚" }
          : item,
      ),
      activities: [
        newActivity(
          "资产与发行",
          current.id,
          "运行资产资料检查",
          missing.length ? "未通过" : "成功",
        ),
        ...s.activities,
      ],
    }));
    toast(
      missing.length
        ? `资料检查未通过：${missing.slice(0, 3).join("、")}`
        : "资产资料检查通过，状态已更新为 Ready",
    );
  };
  const runInstrumentCheck = (current: Instrument) => {
    const parent = state.assets.find((item) => item.id === current.assetId);
    const missing = [...(parent?.status === "Ready" ? [] : ["上游 Asset 未 Ready，须先完成资产检查"]), ...instrumentMissing(current, parent)];
    setState((s) => ensureProjects({
      ...s,
      instruments: s.instruments.map((item) =>
        item.id === current.id
          ? { ...item, missing, status: missing.length ? (item.status === "Draft" ? "Draft" : "Preparing") : "Ready", updated: "刚刚" }
          : item,
      ),
      activities: [
        newActivity(
          "资产与发行",
          current.id,
          "运行权益结构检查",
          missing.length ? "未通过" : "成功",
        ),
        ...s.activities,
      ],
    }));
    toast(
      missing.length
        ? `权益检查未通过：${missing.slice(0, 3).join("、")}`
        : "权益结构检查通过，状态已更新为 Ready",
    );
  };
  const confirmOffering = (current: Offering) => {
    setState((latest) => {
      const result = confirmIssuerOffering(latest, current.id, current.revision || 1, new Date().toISOString());
      queueMicrotask(() => toast(result.error
        ? `无法确认发行：${result.error}`
        : result.changed
          ? "已完成内部发行确认并预留容量；请进入发行准备"
          : "该 Offering 已确认，未重复预留容量"));
      return result.changed
        ? { ...result.state, activities: [newActivity("资产与发行", current.id, "确认 Offering 并预留容量"), ...latest.activities] }
        : latest;
    });
  };
  const confirmDistribution = (current: NonNullable<typeof dist>) => {
    if (current.eventType === "租金收益" && current.reportId) {
      setState(latest => {
        const result = confirmRentBatch(latest, current.id);
        queueMicrotask(() => toast(result.error || (result.changed ? "住宅租金批次已确认；请等待并核对逐笔付款结果" : "该批次已确认，未重复操作")));
        return result.state;
      });
      return;
    }
    if (current.eventType === "股息分配") {
      setState(latest => {
        const result = confirmEquityDividend(latest, current.id);
        queueMicrotask(() => toast(result.error || "股息批次已确认；请核对备付和支付日"));
        return result.state;
      });
      return;
    }
    if (current.debtScheduleId) {
      setState(latest => {
        const result = confirmDebtBatch(latest, current.id);
        queueMicrotask(() => toast(result.error || (result.changed ? "债权批次已确认；请等待并核对逐笔付款结果" : "该批次已确认")));
        return result.state;
      });
      return;
    }
    const duplicate = state.distributions.find(
      (distribution) =>
        distribution.id !== current.id &&
        distribution.offeringId === current.offeringId &&
        distribution.eventType === current.eventType &&
        distribution.period === current.period &&
        distribution.recordDate === current.recordDate &&
        distribution.instrumentId === current.instrumentId &&
        ["待注资", "支付完成"].includes(distribution.status),
    );
    if (duplicate)
      return toast(
        `不能确认重复批次：相同 Offering、类型、周期和 Record Date 已存在 ${duplicate.id}`,
      );
    const validHolders = state.holders.filter(
      (holder) => holder.offeringId === current.offeringId && holder.registration === "登记有效",
    );
    if (!validHolders.length)
      return toast(
        `不能确认分配：${current.blockedReason || "Record Date 没有有效持有人或权益快照"}`,
      );
    if (current.proofFile && current.proofFile.status !== "可引用")
      return toast("收益依据文件尚未完成核验");
    if (current.eventType === "租金收益" && !current.proofFile)
      return toast("不能确认分配：缺少实际租金收入证明");
    if (current.status === "待注资" || current.status === "支付完成")
      return toast("该批次已经确认，不会重复确认");
    const totalBasis = validHolders.reduce((sum, holder) => sum + holder.rights, 0);
    const items = validHolders.map((holder) => ({
      holderId: holder.id,
      investorId: holder.investorId,
      basis: holder.rights,
      amount: Number(((current.gross * holder.rights) / totalBasis).toFixed(2)),
      status: "待支付",
    }));
    setState((s) => ({
      ...s,
      distributions: s.distributions.map((item) =>
        item.id === current.id
          ? {
              ...item,
              status: "待注资",
              recipients: validHolders.length,
              items,
              blockedReason: undefined,
            }
          : item,
      ),
      activities: [newActivity("收益与分配", current.id, "确认收益分配批次"), ...s.activities],
    }));
    toast("合法批次已确认；确认不等于已支付");
  };
  return (
    <div className={`drawer-layer ${inline ? "inline" : ""}`}>
      {!inline && <div className="backdrop" onClick={requestClose} />}
      <aside className={`drawer ${inline ? "inline" : ""}`}>
        <div className="drawer-head">
          <div>
            <div className="eyebrow">RWA ISSUER</div>
            <h2>{titleMap[drawer.type] || "业务详情"}</h2>
          </div>
          {drawer.type === "asset-detail" && asset && <details className="detail-more-menu">
            <summary>更多操作</summary>
            <div className="detail-more-content">
              <p>历史版本：{(state.assetVersionHistory || []).filter(row => row.assetId === asset.id).map(row => `v${row.version}`).join("、") || "暂无"}；当前 v{asset.version || 1}</p>
              <button disabled={Boolean(assetDeleteIssue(state, asset.id))} onClick={() => {
                const issue = assetDeleteIssue(state, asset.id);
                if (issue) return toast(issue);
                if (!window.confirm(`删除未被引用的资产 ${asset.name}？此操作无法撤销。`)) return;
                setState(current => {
                  const result = deleteUnreferencedAsset(current, asset.id);
                  queueMicrotask(() => toast(result.error || "资产已删除"));
                  return result.state;
                });
                close();
              }}>删除资产</button>
              {assetDeleteIssue(state, asset.id) && <small>{assetDeleteIssue(state, asset.id)}</small>}
            </div>
          </details>}
          {drawer.type === "instrument-detail" && ins && <details className="detail-more-menu">
            <summary>更多操作</summary>
            <div className="detail-more-content">
              <p>历史版本：{(state.instrumentVersionHistory || []).filter(row => row.instrumentId === ins.id).map(row => row.version).join("、") || "暂无"}；当前 {ins.version}</p>
              {["Ready", "Active"].includes(ins.status) && <button onClick={() => setDrawer({ type: "instrument-create", id: ins.id, newVersion: true })}>创建权益新版本</button>}
              <button disabled={Boolean(instrumentDeleteIssue(state, ins.id))} onClick={() => {
                const issue = instrumentDeleteIssue(state, ins.id);
                if (issue) return toast(issue);
                if (!window.confirm(`删除未被引用的权益结构 ${ins.name}？此操作无法撤销。`)) return;
                setState(current => {
                  const result = deleteUnreferencedInstrument(current, ins.id);
                  queueMicrotask(() => toast(result.error || "权益结构已删除"));
                  return result.state;
                });
                close();
              }}>删除权益结构</button>
              {instrumentDeleteIssue(state, ins.id) && <small>{instrumentDeleteIssue(state, ins.id)}</small>}
            </div>
          </details>}
          {drawer.type === "offering-detail" && off && <details className="detail-more-menu">
            <summary>更多操作</summary>
            <div className="detail-more-content">
              <button disabled={Boolean(offeringDeleteIssue(state, off.id))} onClick={() => {
                const issue = offeringDeleteIssue(state, off.id);
                if (issue) return toast(issue);
                if (!window.confirm(`删除未确认的发行草稿 ${off.name}？此操作无法撤销。`)) return;
                setState(current => {
                  const result = deleteUnreferencedOffering(current, off.id);
                  queueMicrotask(() => toast(result.error || "发行草稿已删除"));
                  return result.state;
                });
                close();
              }}>删除发行草稿</button>
              {offeringDeleteIssue(state, off.id) && <small>{offeringDeleteIssue(state, off.id)}</small>}
            </div>
          </details>}
          <button onClick={requestClose}>
            {inline ? <ArrowLeft size={20} /> : <X size={20} />}
          </button>
        </div>
        <div className="drawer-body">
          {invalidCoreDetail && (
            <div className="invalid-detail">
              <AlertCircle size={30} />
              <div className="eyebrow">对象未找到</div>
              <h3>无法加载此业务对象</h3>
              <p>
                编号「{drawer.id || "待核实"}
                」不存在、已失效或不属于当前企业。系统没有将您静默返回工作台。
              </p>
              <Button onClick={close}>返回对应列表</Button>
            </div>
          )}
          {drawer.type === "catalog" && (
            <div className="catalog">
              {categories.map(([cat, items]) => (
                <section key={cat}>
                  <h3>
                    {cat}
                    <span>{items.length} 个子类</span>
                  </h3>
                  <div>
                    {items.map((x) => (
                      <span className={x.endsWith("★") ? "open" : ""} key={x}>
                        {x.replace("★", "")}
                        {x.endsWith("★") ? <b>V1 可创建</b> : <small>暂未开放</small>}
                      </span>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
          {drawer.type === "asset-create" && (
            <CreateAsset state={state} setState={setState} close={close} toast={toast} />
          )}
          {drawer.type === "asset-edit" && asset && (
            <CreateAsset
              state={state}
              setState={setState}
              close={close}
              toast={toast}
              existing={asset}
            />
          )}
          {drawer.type === "instrument-create" && (
            <CreateInstrument state={state} setState={setState} close={close} toast={toast} preferredAssetId={drawer.id} existing={state.instruments.find(item => item.id === drawer.id)} newVersion={drawer.newVersion} />
          )}
          {drawer.type === "offering-create" && (
            <CreateOffering state={state} setState={setState} close={close} toast={toast} preferredAssetId={drawer.id} />
          )}
          {drawer.type === "wallet-create" && (
            <CreateWallet setState={setState} close={close} toast={toast} />
          )}
          {drawer.type === "distribution-create" && (
            <CreateDebtBatch state={state} setState={setState} close={close} toast={toast} kind="interest" />
          )}
          {drawer.type === "rent-report-create" && <CreateRentReport state={state} setState={setState} close={close} toast={toast} />}
          {drawer.type === "rent-batch-create" && <CreateRentBatch state={state} setState={setState} close={close} toast={toast} />}
          {drawer.type === "equity-dividend-create" && <CreateEquityDividend state={state} setState={setState} close={close} toast={toast} preferredAssetId={drawer.id} />}
          {drawer.type === "equity-capital-update" && <UpdateEquityCapital state={state} setState={setState} close={close} toast={toast} assetId={drawer.id} />}
          {drawer.type === "equity-announcement-create" && <EquityAnnouncementForm state={state} setState={setState} close={close} toast={toast} assetOrDraftId={drawer.id} />}
          {drawer.type === "debt-interest-create" && <CreateDebtBatch state={state} setState={setState} close={close} toast={toast} kind="interest" preferredOfferingId={drawer.id} preferredEventId={drawer.eventId} />}
          {drawer.type === "debt-principal-create" && <CreateDebtBatch state={state} setState={setState} close={close} toast={toast} kind="principal" preferredOfferingId={drawer.id} />}
          {asset && drawer.type === "asset-detail" && (
            <>
              <DetailHero title={asset.name} id={asset.code} status={asset.status} />
              <div className="detail-grid">
                <D label="资产类别" value={`${asset.category} / ${asset.subtype}`} />
                {asset.subtype !== "住宅物业" && <>
                  <D label={assetAmountLabel(asset)} value={assetAmountDisplay(asset)} />
                  <D label="第三方评估价值" value={assetAppraisalLabel(asset)} />
                  <D label="所在地区" value={asset.location || "不适用"} />
                  <D label="评估日期" value={String(asset.details?.appraisalDate || asset.details?.valuationDate || "尚未填写")} />
                  <D label="评估机构" value={String(asset.details?.appraiser || (asset.subtype === "单笔企业借款债权" ? "债权估值依据见归档文件" : "未提供"))} />
                </>}
              </div>
              {asset.subtype === "住宅物业" && asset.details && (
                <Section title="房产信息">
                  <h4 className="property-subheading">房产基础信息</h4>
                  <div className="detail-grid">
                    <D label="所在地区" value={asset.location || "未填写"} />
                    <D label="物业地址" value={String(asset.details.address || "未填写")} />
                    <D
                      label="户型 / 面积"
                      value={`${asset.details.propertyLayout || "—"} / ${asset.details.area || "—"}㎡`}
                    />
                    <D label="住宅用途" value={String(asset.details.use || "未填写")} />
                    <D label="当前使用状态" value={String(asset.details.occupancy || "未填写")} />
                    <D label="权利人" value={String(asset.details.owner || "未填写")} />
                    <D label="权利性质" value={String(asset.details.rightNature || "未填写")} />
                    <D label="与发行企业关系" value={String(asset.details.relation || "未填写")} />
                    <D
                      label="资产约定价格"
                      value={formatResidentialMoney(asset, "agreedPrice")}
                    />
                    <D
                      label="第三方评估"
                      value={formatResidentialMoney(asset, "appraisal")}
                    />
                    <D label="评估日期" value={String(asset.details.appraisalDate || "未填写")} />
                    <D label="评估机构" value={String(asset.details.appraiser || "未填写")} />
                  </div>
                  <h4 className="property-subheading">租赁与收益信息</h4>
                  <div className="detail-grid">
                    <D label="运营方" value={String(asset.details.operator || "未填写")} />
                    <D
                      label="合同月租金"
                      value={`${formatResidentialMoney(asset, "monthlyRent")} / 月`}
                    />
                    <D label="核实净租金" value={formatResidentialMoney(asset, "netRent")} />
                    <D label="净租金核算期间" value={String(asset.details.netRentPeriod || "未填写")} />
                    <D label="净租金核对日期" value={String(asset.details.netRentCheckedAt || "未填写")} />
                    <D label="租金频率" value={String(asset.details.frequency || "未填写")} />
                    <D
                      label="租赁期间"
                      value={`${asset.details.leaseStart || "—"} 至 ${asset.details.leaseEnd || "—"}`}
                    />
                  </div>
                  <p className="body-copy">
                    资产约定价格、第三方评估、租赁合同金额与 Token 募集额分别记录，不互相替代。
                  </p>
                </Section>
              )}
              {asset.category === "房地产" && <Section title="房产图片">
                {asset.images?.length ? <div className="property-image-grid">{asset.images.map((item, index) => <figure key={item.id}>
                  <img src={item.dataUrl} alt={`${asset.name}房产图片 ${index + 1}`} />
                  <figcaption>{index === 0 ? "封面 · " : ""}{index + 1}. {item.name}</figcaption>
                </figure>)}</div> : <p className="body-copy">尚未添加房产图片；不影响资料检查。</p>}
              </Section>}
              {asset.subtype === "单笔企业借款债权" && asset.details && (
                <Section title="底层借款债权事实">
                  <div className="detail-grid">
                    <D label="合同编号" value={String(asset.details.contractNumber || "未填写")} />
                    <D
                      label="债权人 / 债务人"
                      value={`${asset.details.creditor || "—"} / ${asset.details.debtor || "—"}`}
                    />
                    <D
                      label="合同 / 未偿本金"
                      value={`${formatU(Number(asset.details.principal || 0))} / ${formatU(Number(asset.details.outstanding || 0))}`}
                    />
                    <D label="合同利率" value={`${asset.details.annualRate || "—"}%`} />
                    <D
                      label="起息 / 到期"
                      value={`${asset.details.interestStart || "—"} / ${asset.details.maturity || "—"}`}
                    />
                    <D
                      label="还本与履约"
                      value={`${asset.details.repayment || "—"} · ${asset.details.performance || "—"}`}
                    />
                  </div>
                  <p className="body-copy">
                    底层债务人及合同利率不会自动成为 Instrument 下发行企业对投资者的债务条款。
                  </p>
                </Section>
              )}
              {asset.subtype !== "住宅物业" && <Section title="投资者公开字段预览">
                <p className="body-copy">预览已填写的资产事实；文件按独立公开权限展示。草稿预览不代表发行获准；待开放模板没有价格、收益率或认购入口。</p>
                <div className="detail-grid">{publicAssetFacts(asset).map(fact => <D key={fact.key} label={fact.label} value={fact.value} />)}</div>
                {!publicAssetFacts(asset).length && <p className="body-copy">暂无已填写的资产模板字段；缺失内容保持未披露。</p>}
              </Section>}
              <Section title="权属与估值">
                <p className="body-copy">
                  文件服务暂未开放，目前仅记录所选文件信息。取得原件并完成核验后，方可用于资料就绪检查。
                </p>
                {asset.files?.length ? (
                  asset.files.map((file) => (
                    <div className="file-box" key={file.id}>
                      <FileText size={18} />
                      <span>
                        <b>{file.name}</b>
                        <small>
                          {file.category} · {file.id}
                        </small>
                      </span>
                      <Status value={file.status} />
                    </div>
                  ))
                ) : (
                  <Empty
                    title="尚未上传资料"
                    text="当前资产尚无文件记录，请补充资料后再检查归档状态。"
                  />
                )}
                {asset.missing?.length ? (
                  <div className="missing-list">
                    <b>当前缺项</b>
                    {asset.missing.map((item) => (
                      <span key={item}>· {item}</span>
                    ))}
                  </div>
                ) : null}
                {(["Draft", "Preparing"] as const).includes(asset.status as "Draft" | "Preparing") && <div className={asset.subtype === "住宅物业" ? "asset-check-action" : undefined}>
                  <Button variant="secondary" onClick={() => runAssetCheck(asset)}>
                    <ClipboardCheck size={15} />
                    完成资料检查
                  </Button>
                </div>}
              </Section>
              {asset.status === "Ready" && !assetInstrument && <Section title="下一步：配置权益结构">
                <p className="body-copy">资产资料已就绪。请先配置权益结构并完成权益检查，再创建发行方案。</p>
                <Button onClick={() => setDrawer({ type: "instrument-create", id: asset.id })}>配置权益结构</Button>
              </Section>}
              {assetInstrument && !["Ready", "Active"].includes(assetInstrument.status) && <Section title="权益结构配置">
                <p className="body-copy">{assetInstrument.name} · {assetInstrument.status}。权益检查完成前不能新建 Offering。</p>
                <Button onClick={() => setDrawer({ type: "instrument-create", id: assetInstrument.id })}>继续完善权益结构</Button>
              </Section>}
              {(assetInstrument && ["Ready", "Active"].includes(assetInstrument.status) || assetOfferings.length > 0) && <Section title="关联业务">
                {assetInstrument && ["Ready", "Active"].includes(assetInstrument.status) && <LinkRow label="当前权益结构" value={assetInstrument.name} onClick={() => { close(); go("assets", "权益结构"); }} />}
                {assetOfferings.length > 0 && <LinkRow label="发行期次" value={`${assetOfferings.length} 个 Offering`} onClick={() => { close(); go("assets", "发行管理"); }} />}
                {asset.status === "Ready" && assetInstrument && ["Ready", "Active"].includes(assetInstrument.status) && assetInstrument.used < assetInstrument.tokenCap && <Button onClick={() => setDrawer({ type: "offering-create", id: asset.id })}>新建 Offering</Button>}
              </Section>}
              {["Draft", "Preparing", "Ready"].includes(asset.status) && <Button variant="secondary" onClick={() => setDrawer({ type: "asset-edit", id: asset.id })}>
                {assetOfferings.some(row => row.confirmed) ? "创建资产新版本" : "编辑资产资料"}
              </Button>}
              {(state.assetVersionHistory || []).some(row => row.assetId === asset.id) && <Section title="资产版本记录">
                {(state.assetVersionHistory || []).filter(row => row.assetId === asset.id).map(row => <p className="body-copy" key={`${row.assetId}-${row.version}`}>v{row.version} · {row.snapshot.name} · 已保留历史资料和文件</p>)}
              </Section>}
            </>
          )}
          {ins && capacityView && (
            <>
              <DetailHero title={ins.name} id={ins.id} status={ins.status} />
              <div className="detail-grid">
                <D label="权益类型" value={ins.type} />
                <D label="当前版本" value={ins.version} />
                <D label="权益总量" value={`${ins.totalRights.toLocaleString()} ${ins.unit}`} />
                <D label="Token 最大份数" value={ins.tokenCap.toLocaleString()} />
              </div>
              <Section title="容量分配">
                <div className="capacity large segmented" aria-label="已确认配售、有效预留与剩余可发行容量">
                  <span className="allocated" style={{ width: `${capacityView.allocatedPercent}%` }} />
                  <span className="reserved" style={{ width: `${capacityView.reservedPercent}%` }} />
                </div>
                <div className="capacity-labels capacity-breakdown">
                  <span>已确认配售 <b>{capacityView.allocatedRights.toLocaleString(undefined, { maximumFractionDigits: 8 })} {ins.unit}</b></span>
                  <span>有效发行预留 <b>{capacityView.reservedRights.toLocaleString(undefined, { maximumFractionDigits: 8 })} {ins.unit}</b></span>
                  <span>剩余可发行 <b>{capacityView.remainingRights.toLocaleString(undefined, { maximumFractionDigits: 8 })} {ins.unit}</b></span>
                </div>
                {capacityView.warnings.map(message => <div className="banner warning" key={message}>{message}</div>)}
                {!capacityView.lines.length && <p className="body-copy">尚无发行期次，当前授权额度尚未被发行方案占用。</p>}
                {capacityView.lines.map(item => <div className="file-box" key={item.id}>
                  <span><b>{item.name}</b><small>{item.start} 至 {item.end} · {item.version || "尚未确认权益版本"}{item.confirmedAt ? ` · 确认于 ${item.confirmedAt}` : ""}</small></span>
                  <span>{item.draft ? `草稿／尚未占用（拟发行 ${item.proposedTokens} Token）` : `${item.occupiedRights.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${ins.unit} · ${item.percent}%（配售 ${item.allocatedRights.toLocaleString(undefined, { maximumFractionDigits: 8 })}，预留 ${item.reservedRights.toLocaleString(undefined, { maximumFractionDigits: 8 })}）`}</span>
                  <Status value={item.status} />
                </div>)}
                <div className="formula">
                  <span>每 Token 对应权益</span>
                  <b>
                    {mappedUnitsPerToken(ins) ?? ins.totalRights / ins.tokenCap} {ins.unit}
                  </b>
                  <Status value={ins.mappingSchemaVersion === 3 ? "按比例精确映射" : "精确可整除"} />
                </div>
              </Section>
              <Section title="法律权利与现金流条款">
                <div className="detail-grid">
                  <D
                    label="责任 / 偿付主体"
                    value={String(ins.terms?.responsibleParty || "未填写")}
                  />
                  <D
                    label="权益期间"
                    value={`${ins.terms?.startDate || "—"} 至 ${ins.terms?.maturityDate || "—"}`}
                  />
                  <D
                    label={ins.type === "债权" ? "固定年利率" : ins.type === "股权" ? "股份类别与数量" : "收益参与比例"}
                    value={
                      ins.type === "债权"
                        ? `${ins.terms?.annualRate || "—"}%`
                        : ins.type === "股权" ? `${ins.terms?.shareClass || "待核实"} · ${ins.terms?.shareCount || "待核实"} 股`
                          : `${ins.terms?.participationRate || "—"}%`
                    }
                  />
                  {ins.type === "股权" ? <D label="股息安排" value={String(ins.terms?.dividendRights || "以权益文件为准")} /> : <D label="分配 / 付息频率" value={String(ins.terms?.frequency || "未填写")} />}
                  {ins.type === "股权" && <><D label="表决权" value={String(ins.terms?.votingRights || "待核实")} /><D label="退出与锁定" value={String(ins.terms?.exitArrangement || "待核实")} /></>}
                  {ins.type === "收益参与权" && <D label="可分配收益口径" value={String(ins.terms?.distributableBasis || "待核实")} />}
                  <D label="Token 与法律权益映射" value={String(ins.terms?.tokenLegalMapping || "历史版本待核实")} />
                </div>
                <p className="body-copy">
                  {String(ins.terms?.rightsDescription || "尚未填写权利描述")}
                </p>
              </Section>
              <Section title="SPV 与法律主体">
                <p className="body-copy">{ins.spvMode === "不涉及" ? "本权益结构不涉及 SPV。" : ins.spvMode === "已有SPV" ? "引用已有 SPV，以下关系以可引用的法律文件为准。" : "历史权益版本未记录 SPV 关系，状态待核实。"}</p>
                {ins.spvMode === "已有SPV" && ins.spv && <div className="detail-grid">
                  <D label="SPV 法定名称" value={ins.spv.legalName} /><D label="注册地区" value={ins.spv.jurisdiction} />
                  <D label="注册编号" value={ins.spv.registrationNumber} /><D label="发行中角色" value={spvRoles(ins.spv).join("、") || "待核实"} />
                  <D label="与底层资产关系" value={ins.spv.assetRelationship} /><D label="与发行企业关系" value={ins.spv.issuerRelationship} />
                </div>}
              </Section>
              {instrumentOfferings.length > 0 && <Section title="历史发行与版本记录">
                {instrumentOfferings.map((item) => <p className="body-copy" key={item.id}>
                  {item.name} · {item.status} · {item.confirmed ? `已确认引用 ${item.instrumentVersion || item.confirmationSnapshot?.instrument.version || "历史版本待核对"}，确认时间 ${item.confirmationSnapshot?.confirmedAt || "历史记录待核对"}。${item.confirmationSnapshot ? "历史权益与文件快照保留；如需调整，请创建新版本。" : "旧记录缺少确认快照，须先核对历史版本证据。"}` : "发行方案尚未确认；修改权益后，确认前须重新核对最新版本。"}
                </p>)}
              </Section>}
              <Section title="核心文件与权益检查">
                {ins.files?.map((file) => (
                  <div className="file-box" key={file.id}>
                    <FileText size={18} />
                    <span>
                      <b>{file.name}</b>
                      <small>{file.category}</small>
                    </span>
                    <Status value={file.status} />
                  </div>
                ))}
                {ins.missing?.length ? (
                  <div className="missing-list">
                    <b>当前缺项</b>
                    {ins.missing.map((item) => (
                      <span key={item}>· {item}</span>
                    ))}
                  </div>
                ) : null}
                {["Draft", "Preparing"].includes(ins.status) && <Button variant="secondary" onClick={() => runInstrumentCheck(ins)}>
                  <ClipboardCheck size={15} />
                  完成权益检查
                </Button>}
                {["Draft", "Preparing"].includes(ins.status) && <Button variant="secondary" onClick={() => setDrawer({ type: "instrument-create", id: ins.id })}>编辑权益草稿</Button>}
                {["Ready", "Active"].includes(ins.status) && <div className="instrument-detail-actions"><Button variant="secondary" disabled={!canEditInstrument(state, ins.id)} onClick={() => setDrawer({ type: "instrument-create", id: ins.id })}>编辑权益结构</Button><Button onClick={() => { close(); go("assets", "发行管理"); const url = new URL(window.location.href); url.searchParams.set("instrument", ins.id); window.history.replaceState({}, "", url.pathname + url.search); }}>发行管理</Button></div>}
                {["Ready", "Active"].includes(ins.status) && !canEditInstrument(state, ins.id) && <p className="body-copy">当前权益版本已被确认发行引用；如需修改，请从更多操作创建新版本。</p>}
                {(state.instrumentVersionHistory || []).some(row => row.instrumentId === ins.id) && <p className="body-copy">历史版本：{(state.instrumentVersionHistory || []).filter(row => row.instrumentId === ins.id).map(row => row.version).join("、")}；已确认发行继续使用原版本。</p>}
              </Section>
            </>
          )}
          {off && drawer.type === "issuance-readiness" && (
            <>
              <DetailHero title={off.name} id={`${off.id} · 发行准备`} status={off.publicationStatus?.replace(/^Sandbox /, "") || issuanceTask?.status || (off.confirmed ? "方案已确认" : "方案未确认")} />
              <div className="info-note"><FileText size={17} /><p>发行确认将固定资产、权益、项目、钱包和文件版本。交易与资金服务暂未开放；当前记录不能作为真实发行或收款凭证。</p></div>
              {!off.confirmed && <div className="banner warning">请先在 Offering 详情完成内部发行确认。</div>}
              {off.confirmed && !off.confirmationSnapshot && <div className="banner warning">旧版已确认记录缺少历史确认快照；已保留原记录，需核对版本证据后才能继续执行。</div>}
              <Section title="发行对象与固定引用">
                <div className="detail-grid">
                  <D label="Offering" value={`${off.id} · ${off.round}`} />
                  <D label="Project" value={state.projects.find((item) => item.id === off.projectId)?.name || "关联待核对"} />
                  <D label="Asset" value={`${off.confirmationSnapshot?.asset.name || state.assets.find((item) => item.id === off.assetId)?.name || "缺失"} · ${off.confirmationSnapshot?.asset.version ? `v${off.confirmationSnapshot.asset.version}` : "旧记录未版本化"}`} />
                  <D label="Instrument" value={`${off.confirmationSnapshot?.instrument.name || state.instruments.find((item) => item.id === off.instrumentId)?.name || "缺失"} · ${off.instrumentVersion || "版本待核对"}`} />
                  <D label="容量预留" value={`${off.confirmationSnapshot?.reservedTokens ?? off.tokens} Token`} />
                  <D label="确认时间" value={off.confirmationSnapshot?.confirmedAt || "旧版未记录"} />
                  <D label="收款钱包" value={off.confirmationSnapshot?.walletAddress || state.wallets.find((item) => item.id === off.walletId)?.address || "缺失"} />
                </div>
              </Section>
              <Section title="固定文件引用">
                {[...(off.confirmationSnapshot?.asset.files || state.assets.find((item) => item.id === off.assetId)?.files || []), ...(off.confirmationSnapshot?.instrument.files || state.instruments.find((item) => item.id === off.instrumentId)?.files || []), ...(off.confirmationSnapshot?.disclosureFiles || off.disclosureFiles || [])].map((file) => (
                  <div className="file-box" key={file.id}><FileText size={18} /><span><b>{file.name}</b><small>{file.category} · {file.id} · {file.version ? `v${file.version}` : "旧记录未版本化"}</small></span><Status value={file.status} /></div>
                ))}
              </Section>
              <Section title="七组发行准备检查">
                <p className="body-copy">逐组核对当前业务数据。资料或版本变化后，原检查结果作废，需重新检查。</p>
                <Button variant="secondary" onClick={() => runReadiness(off)}><RefreshCcw size={15} />重新检查七组条件</Button>
                {!readinessReport && <div className="banner warning">尚未执行检查；下一步：点击“重新检查七组条件”。</div>}
                {readinessStale && <div className="banner warning">资料或状态已变化，检查结果过期；请重新检查。</div>}
                {readinessReport?.groups.map((item) => (
                  <div className="file-box" key={item.key}>
                    <ClipboardCheck size={18} />
                    <span><b>{item.key}. {item.key === 7 ? "执行条件与业务准入" : item.title}</b><small>{item.passed ? "已通过" : item.reasons.join("；")}</small></span>
                    <Status value={readinessStale ? "需重检" : item.passed ? "通过" : "未通过"} />
                    {!item.passed && <Button variant="ghost" onClick={() => {
                      if (item.key === 1) { close(); go("company", "企业资料与 KYB"); }
                      else if (item.key === 2) setDrawer({ type: "asset-detail", id: off.assetId });
                      else if (item.key === 3) setDrawer({ type: "instrument-detail", id: off.instrumentId });
                      else if (item.key === 5) { close(); go("company", "钱包管理"); }
                      else setDrawer({ type: "offering-detail", id: off.id });
                    }}>返回修改</Button>}
                  </div>
                ))}
              </Section>
              <Section title="责任确认与发行">
                <p className="body-copy">当前企业账号须确认发行资料、风险披露和执行责任。任务提交后请等待原任务结果；结果未知时先查询原任务，不要重复提交。</p>
                <label className="field"><span><input type="checkbox" checked={declarationFor === off.id} onChange={(event) => setDeclarationFor(event.target.checked ? off.id : "")} /> 我已阅读并确认本期发行资料、风险披露及发行责任</span></label>
                <Button onClick={() => submitReadiness(off)} disabled={!!issuanceTask || !!publication || !readinessReport || readinessStale || !readinessReport.groups.every((item) => item.passed) || declarationFor !== off.id}>确认并发起发行</Button>
                {demoHostEnabled() && issuanceTask && ['已提交', '执行中'].includes(issuanceTask.status) && <Button onClick={() => completeDemoIssuance(off)}>完成演示发行</Button>}
                <div className="detail-grid">
                  <D label="执行任务" value={issuanceTask ? `${issuanceTask.id} · ${issuanceTask.status}` : "未发起"} />
                  <D label="发布状态" value={off.publicationStatus?.replace(/^Sandbox /, "") || "未发布"} />
                  <D label="合约状态" value={off.contractStatus?.replace(/^模拟/, "") || "未申请"} />
                  <D label="Token" value={off.tokenIssuanceStatus || "未发行"} />
                  <D label="认购销售" value={off.subscriptionStatus?.replace(/^Sandbox /, "") || "未开放"} />
                  <D label="当前业务日期" value={state.sandboxClock || "未设置"} />
                  <D label="发布快照" value={publication?.id || "无"} />
                </div>
                {issuanceTask?.reason && <div className="banner warning">{issuanceTask.reason}</div>}
                <p className="body-copy">{!issuanceTask ? "下一步：完成七组检查并由本人确认责任声明。" : issuanceTask.status === "已提交" ? "发行任务已提交，等待执行结果。" : issuanceTask.status === "执行中" || issuanceTask.status === "Unknown" ? "请查询原任务结果；结果未知时不要重复提交。" : issuanceTask.status === "失败" ? "执行失败；保留原任务和原因，待人工核对。" : off.subscriptionStatus === "Sandbox 认购中" ? "认购窗口已开放。" : "发布已完成；请核对认购时间窗口。"}</p>
                <Button variant="secondary" onClick={() => setDrawer({ type: "offering-detail", id: off.id })}>返回 Offering 详情</Button>
              </Section>
            </>
          )}
          {off && drawer.type === "offering-detail" && (
            <>
              {(() => {
                const orderIds = state.orders
                  .filter((order) => order.offeringId === off.id)
                  .map((order) => order.id);
                const raised = state.payments
                  .filter(
                    (payment) =>
                      orderIds.includes(payment.orderId) && payment.status === "最终匹配",
                  )
                  .reduce((sum, payment) => sum + payment.received, 0);
                const terms = off.confirmationSnapshot?.offeringTerms || off;
                const target = terms.tokens * terms.price;
                const previewAsset = off.confirmationSnapshot?.asset || state.assets.find(item => item.id === off.assetId);
                const previewInstrument = off.confirmationSnapshot?.instrument || state.instruments.find(item => item.id === off.instrumentId);
                const previewReturn = off.confirmationSnapshot?.returnDisclosure || off.returnDisclosure;
                const previewFiles = [...(previewAsset?.files || []), ...(previewInstrument?.files || []), ...(off.confirmationSnapshot?.disclosureFiles || off.disclosureFiles || [])].filter(authorizedPublicFile);
                return (
                  <>
                    <DetailHero
                      title={off.name}
                      id={`${off.id} · ${off.round}`}
                      status={effectiveOfferingStatus(off)}
                    />
                    <Section title="01 发行方案基本信息">
                    <div className="detail-grid">
                      <D label="Token 发行份数" value={terms.tokens.toLocaleString()} />
                      <D label="每 Token 价格" value={formatU(terms.price)} />
                      <D label={terms.equity?.transaction === "existing_share_transfer" ? "转让总额" : "募集目标"} value={formatU(target)} />
                       {off.confirmed && <D label={terms.equity?.transaction === "existing_share_transfer" ? "已匹配转让款" : "已募集金额"} value={formatU(raised)} />}
                       {off.confirmed && <D label={terms.equity?.transaction === "existing_share_transfer" ? "剩余待匹配转让款" : "剩余募集金额"} value={formatU(Math.max(0, target - raised))} />}
                       {!off.confirmed && <D label="容量状态" value="拟发行，尚未预留" />}
                      <D label="最低认购" value={formatU(terms.minimum || 0)} />
                       <D label="对应最少 Token" value={terms.price > 0 && (terms.minimum || 0) > 0 ? String((terms.minimum || 0) / terms.price) : "待填写"} />
                       <D label="当前可用 Token 容量" value={state.instruments.find(i => i.id === off.instrumentId) ? String(Math.max(0, state.instruments.find(i => i.id === off.instrumentId)!.tokenCap - state.instruments.find(i => i.id === off.instrumentId)!.used)) : "待核实"} />
                      <D label="合约状态" value={off.contractStatus?.replace(/^模拟/, "") || "未申请"} />
                      <D label="发布状态" value={off.publicationStatus?.replace(/^Sandbox /, "") || "未发布"} />
                      <D label="Token" value={off.tokenIssuanceStatus || "未发行"} />
                      {off.publicationStatus === "Sandbox 已发布" && <D label="当前业务日期" value={state.sandboxClock || "未设置"} />}
                      <D label="认购开始日期（UTC+8）" value={terms.start || "未填写"} />
                      <D label="原确认截止日期（UTC+8）" value={terms.end || "未填写"} />
                      {off.effectiveEnd && <D label="当前有效截止日期（UTC+8）" value={off.effectiveEnd} />}
                    </div>
                    </Section>
                    {terms.equity && <Section title="直接股权发行方案"><div className="detail-grid"><D label="交易方式" value={terms.equity.transaction === "new_issue" ? "新股增发" : "单一出售方老股转让"}/><D label="授权发行股数" value={terms.equity.authorizedShares.toLocaleString()}/><D label="股本核验版本" value={String(terms.equity.capitalVersion)}/><D label="发行前已发行股本" value={off.confirmationSnapshot?.equityCapitalBeforeShares?.toLocaleString() || "尚未固定"}/><D label="收款安排" value="Offering 固定企业收款钱包；老股线下对价由企业自行处理"/>{terms.equity.seller && <><D label="单一出售方" value={terms.equity.seller.name}/><D label="出售方核验引用" value={terms.equity.seller.identityRef}/><D label="已核实持股 / 可转让授权" value={`${terms.equity.seller.verifiedShares} / ${terms.equity.seller.transferableShares} 股`}/><D label="股份来源 / 核验日期" value={`${terms.equity.seller.sourceRef} / ${issuerDate(terms.equity.seller.checkedAt)}`}/></>}</div></Section>}
                    <Section title="02 项目简介与投资者披露">
                      <p className="body-copy">{terms.summary || "尚未填写项目简介"}</p>
                       {!previewReturn || previewReturn.kind === "未提供" ? <p className="body-copy">预期回报：未提供</p> : <div className="detail-grid">
                         <D label="预期回报口径" value={previewReturn.kind === "发行方预期年化回报率" ? "发行方预期年化总回报率" : previewReturn.kind} />
                         <D label="预期回报" value={`${previewReturn.minPercent}${typeof previewReturn.maxPercent === "number" ? `–${previewReturn.maxPercent}` : ""}%（非承诺）`} />
                         <D label="测算价格" value={formatU(previewReturn.priceAtCalculation)} />
                         <D label="测算日期 / 预测期间" value={`${previewReturn.calculatedAt || "未提供"} / ${previewReturn.period || "未提供"}`} />
                         <D label="收益口径" value={previewReturn.incomeBasis || "未提供"} />
                         <D label="资本增值" value={previewReturn.includesAppreciation ? "包含" : "不包含"} />
                         <D label="测算说明" value={previewReturn.calculationNotes || [previewReturn.assumptions, previewReturn.feesAndTaxes].filter(Boolean).join("；") || "未提供"} />
                         <D label="测算依据" value={previewReturn.evidence || "未提供"} />
                       </div>}
                       <p className="body-copy">主要投资风险：{off.confirmationSnapshot?.offeringTerms.riskDisclosure || off.riskDisclosure || "未填写"}</p>
                    </Section>
                    <Section title="03 关联资产、权益与资料">
                      <div className="detail-grid">
                        <D label="所属发行项目" value={(off.confirmationSnapshot?.project || state.projects.find((item) => item.id === off.projectId))?.name || "待核对"} />
                         <D label="关联资产" value={`${previewAsset?.name || "待核对"} · ${off.assetId}`} />
                         <D label="权益结构" value={`${previewInstrument?.name || "待核对"} · ${previewInstrument?.type || "待核对"}`} />
                        <D label={off.publicationStatus === "Sandbox 已发布" ? "实际发布版本" : off.confirmed ? "本期已确认版本" : "拟引用版本"} value={`资产资料版本 ${off.assetVersion || "待核对"} · 权益结构版本 ${off.instrumentVersion || "待核对"} · 发行方案版本 ${off.revision || "待核对"}`} />
                        {off.confirmed && <D label="本期确认时间（UTC+8）" value={off.confirmationSnapshot?.confirmedAt ? new Date(off.confirmationSnapshot.confirmedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}) : "历史版本未记录"} />}
                      </div>
                      <LinkRow
                        label="资产档案"
                        value={state.assets.find((a) => a.id === off.assetId)?.name || ""}
                        onClick={() => {
                          close();
                          go("assets", "资产管理");
                        }}
                      />
                      <LinkRow
                        label="权益结构"
                        value={state.instruments.find((i) => i.id === off.instrumentId)?.name || ""}
                        onClick={() => {
                          close();
                          go("assets", "权益结构");
                        }}
                      />
                      <LinkRow
                        label="企业收款钱包"
                         value={off.confirmationSnapshot ? `${off.confirmationSnapshot.walletId} · ${off.confirmationSnapshot.walletAddress}` : state.wallets.find((w) => w.id === off.walletId)?.name || "未选择"}
                        onClick={() => {
                          close();
                          go("company", "钱包管理");
                        }}
                      />
                       <div className="detail-grid">
                         <D label="收款网络 / 验证状态" value={off.confirmationSnapshot ? `OP Mainnet (${off.confirmationSnapshot.networkId ?? "历史未记录"}) · 确认时状态：${off.confirmationSnapshot.walletStatus || "历史未记录"}` : (() => { const wallet = state.wallets.find(w => w.id === off.walletId); return wallet ? `${wallet.network} · ${wallet.status}` : "钱包待核对"; })()} />
                         {off.confirmationSnapshot && <><D label="固定钱包类型" value={off.confirmationSnapshot.walletType || '历史快照未记录'} /><D label="固定网络 / 钱包快照版本" value={`${off.confirmationSnapshot.networkId ?? '历史未记录'} / ${off.confirmationSnapshot.walletSnapshotVersion ?? '历史未记录'}`} /></>}
                         <D label="本期发行及股份来源文件" value={(off.confirmationSnapshot?.disclosureFiles || off.disclosureFiles || []).map(file => `${file.category}：${file.name} · v${file.version || "待核对"} · ${file.status} · ${file.visibility || "内部"}`).join("；") || "未上传"} />
                       </div>
                      <LinkRow
                        label="发行披露"
                        value={
                          off.disclosureFiles?.[0]
                            ? `${off.disclosureFiles[0].name} · ${off.disclosureFiles[0].status}`
                            : "未上传"
                        }
                        onClick={() =>
                          toast("发行披露文件只能通过创建或编辑草稿选择；文件完成核验后才可引用")
                        }
                      />
                    </Section>
                    <Section title="04 投资者公开信息预览">
                      <p className="body-copy">{off.confirmed ? "以下使用已确认的固定版本。" : "以下为草稿预览；确认后才会冻结版本。"} 公开发行与上架仍须完成相应审核。</p>
                      <div className="detail-grid">
                        <D label="项目及资产" value={`${off.name} · ${previewAsset?.name || "待核实"}`} />
                        <D label="权益类型" value={previewInstrument?.type || "待核实"} />
                        <D label="核心回报指标" value={previewReturn && previewReturn.kind !== "未提供" ? `${previewReturn.kind} ${previewReturn.minPercent}${typeof previewReturn.maxPercent === "number" ? `–${previewReturn.maxPercent}` : ""}% · 非承诺` : previewInstrument?.type === "债权" ? `合同固定年利率 ${previewInstrument.terms?.annualRate || "待核实"}% · 非保证兑付` : previewInstrument?.type === "股权" ? "股息依有效决议 · 不保证分红" : "未提供预期年化"} />
                        <D label="每份价格 / 最低认购" value={`${formatU(terms.price)} / ${formatU(terms.minimum || 0)}`} />
                        <D label="权益期限" value={`${previewInstrument?.terms?.startDate || "待核实"} 至 ${previewInstrument?.terms?.maturityDate || previewInstrument?.terms?.termArrangement || "待核实"}`} />
                        <D label="分配 / 付息周期" value={String(previewInstrument?.terms?.frequency || previewInstrument?.terms?.dividendRights || "以权益文件为准")} />
                        <D label="SPV" value={previewInstrument?.spvMode === "不涉及" ? "不涉及 SPV" : previewInstrument?.spv?.legalName || "待核实"} />
                        <D label="法律权利主体" value={String(previewInstrument?.terms?.shareIssuer || previewInstrument?.terms?.responsibleParty || "待核实")} />
                        <D label="退出 / 偿还" value={String(previewInstrument?.terms?.exitArrangement || previewInstrument?.terms?.repayment || previewInstrument?.terms?.expiryArrangement || "以权益文件为准")} />
                      </div>
                      <p className="body-copy">已授权公开文件：{previewFiles.length ? previewFiles.map(file => `${file.name} v${file.version}`).join("、") : "暂无；不能确认新版披露"}</p>
                      {publication && off.disclosureSchemaVersion === 2 && <Button variant="secondary" onClick={() => { try { const dto = buildPublishedOfferingDisclosure(publication); const blob = new Blob([JSON.stringify(dto, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${off.id}-published-disclosure-v1.1.json`; anchor.click(); URL.revokeObjectURL(url); toast("已从本次发布快照导出公开披露文件"); } catch (error) { toast(error instanceof Error ? error.message : "披露导出失败"); } }}>导出已发布披露数据 JSON</Button>}
                      {publication && off.disclosureSchemaVersion === 2 && jointTestEnabled(localStorage, window.location.hostname) && <Button variant="secondary" onClick={() => toast(submitJointListingApplication(localStorage, publication.id, off.id, publication.confirmedOffering.issuer?.slug || '', new Date().toISOString()) ? '上架申请已提交，等待平台审核' : '本次发布的上架申请已存在或资料不完整')}>申请总投资者平台上架</Button>}
                    </Section>
                    <Section title="05 发行条件检查">
                      <p className="body-copy">以下根据当前资料只读预检查；最终发起时再次核验并固定版本。检查不产生容量预留。</p>
                      {draftConditions?.groups.map(group => <div className="file-box" key={group.key}>
                        <ClipboardCheck size={18} />
                        <span><b>{group.key}. {issuerBusinessText(group.title)}</b>
                          <small>检查目的：{['核验企业身份和套餐准入','确保本期资产资料完整且可引用','核验权益映射、授权容量和固定版本','核验认购数量、价格、日期和最低金额','核验登记后自动释放的企业钱包目标','核验投资者披露、风险和责任依据'][group.key - 1]}</small>
                          <small>{[
                            `企业准入：KYB ${state.kybStatus}；套餐 ${state.plan}，有效期 ${state.planEnd || '未记录'}`,
                            `资产资料：${off.assetId}，版本 ${off.assetVersion}；资料状态 ${issuerBusinessText(state.assets.find(a => a.id === off.assetId)?.status || '缺失')}`,
                            `权益映射与容量：${off.instrumentId} ${off.instrumentVersion}；本期 ${off.tokens} Token；授权 ${state.instruments.find(i => i.id === off.instrumentId)?.tokenCap ?? '未记录'} Token`,
                            `认购规则：${off.tokens} × ${off.price} USDT；最低 ${off.minimum} USDT；${off.start} 至 ${off.end}（UTC+8）`,
                            `企业收款配置：${off.walletId}；${state.wallets.find(w => w.id === off.walletId)?.network || '缺失'}；${state.wallets.find(w => w.id === off.walletId)?.status || '未验证'}；投资者付款目标为本期支付合约`,
                            `公开披露：${off.disclosureFiles?.length || 0} 份文件；风险摘要${off.riskDisclosure ? '已填写' : '缺失'}；权限和版本由当前文件核验`,
                          ][group.key - 1]}</small>
                          <small>{group.reasons.length ? issuerBusinessText(group.reasons.join("；")) : '当前适用条件已通过'} · 来源：当前 Sandbox 对象及文件 · {issuerDate(draftConditions.checkedAt)}</small>
                          <button type="button" className="condition-source" onClick={() => {
                            if (group.key === 2) setDrawer({type:'asset-detail',id:off.assetId});
                            else if (group.key === 3) setDrawer({type:'instrument-detail',id:off.instrumentId});
                            else if (group.key === 5) setDrawer({type:'wallet-detail',id:off.walletId});
                            else if (group.key === 1) {close();go('company','企业资料与 KYB');}
                            else setDrawer({type:'offering-edit',id:off.id});
                          }}>查看来源资料</button>
                        </span>
                        <Status value={conditionResultLabel(group.result || (group.passed?'PASS':'PENDING'))} />
                      </div>)}
                    </Section>
                    <Section title="06 平台执行服务状态">
                      <div className="detail-grid">
                        <D label="当前环境" value="Sandbox 演示" />
                        <D label="发行任务" value={issuanceTask ? `${issuanceTask.id} · ${issuanceTask.status}` : "尚未发起"} />
                        <D label="发布结果" value={publication ? `演示已发布 · ${publication.id}` : "尚未发布"} />
                        <D label="真实发行服务" value="尚未开放" />
                      </div>
                      {issuanceTask?.reason && <p className="body-copy">原任务原因：{issuanceTask.reason}</p>}
                      <p className="body-copy">任务受理与演示发布均不代表真实付款、法定登记或 Token 交付。</p>
                      {demoHostEnabled() && issuanceTask && ["已提交", "执行中"].includes(issuanceTask.status) && <Button variant="secondary" onClick={() => completeDemoIssuance(off)}>完成演示发行</Button>}
                    </Section>
                    <Section title="07 企业责任声明与最终操作">
                      {!off.confirmed && off.status === "草稿" && <>
                        <label className="field"><span><input type="checkbox" checked={declarationFor === off.id} onChange={event => setDeclarationFor(event.target.checked ? off.id : "")} /> 我已核对本期发行资料、风险披露、收款钱包及 Sandbox 演示责任</span></label>
                        <div className="instrument-detail-actions">
                          <Button variant="secondary" onClick={() => setDrawer({ type: "offering-edit", id: off.id })}>编辑草稿</Button>
                          <Button disabled={declarationFor !== off.id || !draftConditions?.groups.every(group => group.passed)} onClick={() => launchOffering(off)}>确认并发起演示发行</Button>
                        </div>
                      </>}
                      {off.confirmed && <p className="body-copy">本期发行方案已确认，历史快照及容量预留已固定；请查看原发行任务结果。</p>}
                    </Section>
                    <p className="body-copy">Sandbox 仅模拟发行资料与状态；公开发行、付款、法定登记和链上交易仍须相应业务准入。</p>
                    <OfferingLifecycleActions state={state} offering={off} setState={setState} toast={toast} go={(m,t)=>{close();go(m,t);if(m==='investors'){const url=new URL(window.location.href);url.searchParams.set('offering',off.id);window.history.replaceState({},'',url);}}} />
                  </>
                );
              })()}
            </>
          )}
          {investor && (
            <>
              <DetailHero title={investor.name} id={investor.id} status={investor.kyc === "Unknown" ? "待核实" : investor.kyc} />
              <div className="privacy">
                <LockKeyhole size={18} />
                <p>身份信息由平台统一管理，Issuer 仅查看获授权脱敏字段。</p>
              </div>
              <div className="detail-grid">
                <D label="投资者类型" value={investor.type} />
                <D label="KYC 状态" value={investor.kyc === "Unknown" ? "待核实" : investor.kyc} />
                <D label="关联 Offering" value={`${investor.offeringIds.length} 个`} />
                <D
                  label="关联订单"
                  value={`${state.orders.filter((o) => o.investorId === investor.id).length} 笔`}
                />
              </div>
              <Section title="下一步">
                <p className="body-copy">
                  {investor.kyc === "有效通过"
                    ? "当前 KYC 有效；是否可认购仍需检查 Offering 规则、合同与容量。"
                    : investor.kyc === "Unknown"
                      ? "平台 KYC 状态暂无法确认，请查询原申请；当前不可认购。"
                      : "需由投资者本人在平台侧完成后续动作，Issuer 不可代为修改。"}
                </p>
              </Section>
            </>
          )}
          {order && (
            <>
              <DetailHero
                title={order.id}
                id={`${state.investors.find((i) => i.id === order.investorId)?.name} · ${order.created}`}
                status={orderDisplayStatus(order)}
              />
              <div className="quote">
                <span>固定订单报价快照</span>
                <strong>{formatU(order.amount)}</strong>
                <small>
                  {order.requested.toLocaleString()} Token ×{" "}
                  {formatU(order.amount / order.requested)}
                </small>
              </div>
              <div className="detail-grid">
                <D
                  label="投资者"
                  value={`${state.investors.find((i) => i.id === order.investorId)?.name || "投资者待核实"} · ${order.investorId}`}
                />
                <D
                  label="所属 Offering"
                  value={`${state.offerings.find((offering) => offering.id === order.offeringId)?.name || "发行项目待核实"} · ${order.offeringId}`}
                />
                <D
                  label="申请 / 确认数量"
                  value={`${order.requested} / ${order.confirmed} Token`}
                />
                <D label="认购金额" value={formatU(order.amount)} />
                <D label="下单时间" value={order.created} />
                <D label="投资者类型" value={state.investors.find(row => row.id === order.investorId)?.type || "待核实"} />
                <D label="下单时 KYC 快照" value={order.kycAtOrder || "未记录 / 待核实"} />
                {state.offerings.find(row => row.id === order.offeringId)?.equity && <>
                  <D label="实际配售股数" value={state.allocations.find(row => row.orderId === order.id)?.rights.toLocaleString() || "待确认"} />
                  <D label="旧 Mock 付款记录" value={formatU(equityOrderMoney(state, order.id)?.received || 0)} />
                  <D label="候选应退差额" value={formatU(equityOrderMoney(state, order.id)?.refundDue || 0)} />
                  <D label="旧 Mock 退款状态" value={equityOrderMoney(state, order.id)?.refundStatus || "无差额"} />
                </>}
              </div>
              <Section title="付款与合约托管">
                <div className="detail-grid">
                  <D label="原付款引用" value={orderPayment?.id || "未记录"} />
                  <D label="付款状态" value={orderPayment?.status || "未付款"} />
                  <D label="付款记录时间（UTC+8）" value={issuerDate(orderPayment?.time)} />
                  <D label="网络 / 资产" value="OP Mainnet / USDT" />
                  <D label="托管状态" value={orderFunds?.escrowStatus || "待核实"} />
                  <D label="已核实托管金额" value={orderFunds?.escrowStatus === "已托管（最终确认）" ? formatU(orderFunds.evidence!.escrowAmountMinor / 1_000_000) : "待核实"} />
                  <D label="付款合约" value={orderFunds?.evidence?.escrowContract || "未记录"} />
                  <D label="付款 TX Hash" value={orderFunds?.evidence?.escrowTxHash || "未记录"} />
                </div>
              </Section>
              <Section title="配售与有效登记">
                <div className="detail-grid">
                  <D label="配售引用" value={orderFunds?.allocation?.id || "未记录"} />
                  <D label="实配数量" value={orderFunds?.allocation ? `${orderFunds.allocation.quantity} Token` : "待核实"} />
                  <D label="登记状态" value={orderFunds?.registrationStatus || "待核实"} />
                  <D label="持有人 / 登记引用" value={orderHolder?.id || "未记录"} />
                  <D label="登记来源" value={orderHolder?.source || "未记录；不得推断外部法定登记"} />
                  <D label="登记生效时间" value={issuerDate(orderHolder?.effectiveAt)} />
                </div>
              </Section>
              <Section title="Token Mint 与交付">
                <div className="detail-grid">
                  <D label="Mint 状态" value={orderFunds?.mintStatus || "待核实"} />
                  <D label="旧 Mock 交付状态" value={order.delivery} />
                  <D label="Token 操作引用" value={orderToken?.id || "未记录"} />
                  <D label="Token 数量" value={orderToken ? `${orderToken.amount} Token` : "待核实"} />
                  <D label="Mint 交易" value={orderFunds?.evidence?.mintTxHash || "未记录"} />
                  <D label="Mint Log Index" value={orderFunds?.evidence?.mintLogIndex === undefined ? "未记录" : String(orderFunds.evidence.mintLogIndex)} />
                </div>
              </Section>
              <Section title="企业资金自动释放">
                <div className="detail-grid">
                  <D label="企业收款钱包快照" value={orderOffering?.confirmationSnapshot?.walletAddress || "未记录"} />
                  <D label="企业实际到账" value={orderFunds?.receiptStatus || "待核实"} />
                  <D label="已核实到账金额" value={orderFunds?.receivedAmountMinor ? formatU(orderFunds.receivedAmountMinor / 1_000_000) : "待核实"} />
                  <D label="USDT Transfer 交易" value={orderFunds?.evidence?.deliveryTxHash || "未记录"} />
                  <D label="USDT Transfer Log Index" value={orderFunds?.evidence?.transferLogIndex === undefined ? "未记录" : String(orderFunds.evidence.transferLogIndex)} />
                  <D label="同步时间" value={issuerDate(orderFunds?.lastSyncedAt)} />
                </div>
              </Section>
              <Section title="退款与异常">
                <div className="detail-grid">
                  <D label="退款意图" value={orderRefund?.intentId || "未创建"} />
                  <D label="平台授权" value={orderRefund?.authorization || "待核实"} />
                  <D label="退款状态" value={orderRefund?.status || "待核实"} />
                  <D label="已核实退款金额" value={orderRefund?.refundedAmountMinor ? formatU(orderRefund.refundedAmountMinor / 1_000_000) : "—"} />
                </div>
              </Section>
              {state.offerings.find(row => row.id === order.offeringId)?.equity && <EquityOrderActions state={state} setState={setState} orderId={order.id} toast={toast} />}
              <div className="event-flow">
                {[
                  ["订单", "已提交"],
                  ["付款", orderPayment?.status || "未付款"],
                  ["托管", orderFunds?.escrowStatus || "待核实"],
                  ["配售", orderFunds?.allocationStatus || "待核实"],
                  ["登记", orderFunds?.registrationStatus || "待核实"],
                  ["Mint", orderFunds?.mintStatus || "待核实"],
                  ["企业到账", orderFunds?.receiptStatus || "待核实"],
                ].map((x, i) => (
                  <div
                    key={String(x[0])}
                    className={i === 0 || (!["未", "待", "Unknown", "失败", "异常"].some(term => String(x[1]).includes(term))) ? "active" : ""}
                  >
                    <span>{i + 1}</span>
                    <b>{x[0]}</b>
                    <small>{x[1]}</small>
                  </div>
                ))}
              </div>
              <Section title="独立业务记录">
                <LinkRow
                  label="付款记录"
                  value={state.payments.find((p) => p.orderId === order.id)?.id || "尚无"}
                  onClick={() => {
                    close();
                    go("funds", "收款与对账");
                  }}
                />
                <LinkRow
                  label="持有人 / 登记"
                  value={state.holders.find((h) => h.orderId === order.id)?.id || "尚未形成"}
                  onClick={() => {
                    close();
                    go("investors", "持有人管理");
                  }}
                />
                <LinkRow
                  label="Token 操作"
                  value={state.tokens.find((t) => t.orderId === order.id)?.id || "尚未发起"}
                  onClick={() => {
                    close();
                    go("token", "Token 操作");
                  }}
                />
              </Section>
              <Section title="异常与操作历史">
                <div className="detail-grid">
                  <D
                    label="异常原因"
                    value={
                      order.status === "异常"
                        ? state.payments.find((payment) => payment.orderId === order.id)?.status ||
                          "需要人工核查"
                        : "当前无异常"
                    }
                  />
                  <D label="订单创建时间" value={order.created} />
                </div>
                {orderHistory.length ? (
                  orderHistory.map((activity) => (
                    <div className="history-line" key={activity.id}>
                      <span>{activity.time}</span>
                      <b>
                        {activity.action}
                        <small>
                          {activity.module} · {activity.object}
                        </small>
                      </b>
                      <Status value={activity.result} />
                    </div>
                  ))
                ) : (
                  <p className="body-copy">当前没有与此订单、付款、登记或 Token 记录关联的操作日志。</p>
                )}
              </Section>
            </>
          )}
          {holder && (
            <>
              <DetailHero
                title={holder.id}
                id={state.investors.find((i) => i.id === holder.investorId)?.name || ""}
                status={holder.reconciliation}
              />
              <div className="compare">
                <div>
                  <span>{holderInstrument?.type === "股权" ? "平台登记股份" : holderInstrument?.type === "债权" ? "登记名义本金" : "登记收益参与权益"}</span>
                  <strong>{holder.rights.toLocaleString()}</strong>
                  <small>{holderUnit} · {holder.registration}</small>
                </div>
                <ArrowRight size={19} />
                <div>
                  <span>Token 持有</span>
                  <strong>{holder.tokens.toLocaleString()}</strong>
                  <small>链状态独立记录</small>
                </div>
              </div>
              <div className="detail-grid">
                <D
                  label="投资者"
                  value={`${state.investors.find((investor) => investor.id === holder.investorId)?.name || "投资者待核实"} · ${holder.investorId}`}
                />
                <D
                  label="所属 Offering"
                  value={`${state.offerings.find((offering) => offering.id === holder.offeringId)?.name || "发行项目待核实"} · ${holder.offeringId}`}
                />
                <D label="持仓状态" value={holder.registration === "模拟已清偿" ? "已清偿" : holder.registration} />
                <D label="来源订单" value={holder.orderId} />
                <D label="权益类型 / 结构" value={`${holderInstrument?.type || "待核实"} · ${holderInstrument?.name || "未记录"}`} />
                <D label="权益版本" value={holderOffering?.confirmationSnapshot?.instrument.version || holderOffering?.instrumentVersion || "未记录"} />
                <D label="登记权益" value={`${holder.rights.toLocaleString()} ${holderUnit}`} />
                <D label="登记来源" value={holder.source || "未记录"} />
                <D label="登记事件" value={holder.registrationEventId || holder.allocationId || "未记录"} />
                <D label="生效时间" value={issuerDate(holder.effectiveAt)} />
                {holderInstrument?.type === "收益参与权" && <>
                  <D label="合同收益参与比例" value={holderInstrument.terms?.participationRate === undefined ? "未记录" : `${holderInstrument.terms.participationRate}%`} />
                  <D label="持有人参与权益" value={`${holder.rights.toLocaleString()} ${holderUnit}`} />
                </>}
                {holderInstrument?.type === "股权" && <>
                  <D label="股份类别" value={String(holderInstrument.terms?.shareClass || "普通股（类别待核实）")} />
                  <D label="持股比例" value={holderCapital && holderCapital.issued > 0 ? `${(holder.rights / holderCapital.issued * 100).toFixed(6)}%（分母 ${holderCapital.issued.toLocaleString()} 股；${holderCapital.checkedAt}）` : "待核实；无可靠总股本"} />
                  <D label="名册范围" value="仅平台登记 RWA 股份，非企业完整股东名册" />
                </>}
              </div>
              <Section title="Token 锁仓与法律 / 合同限制">
                <div className="detail-grid">
                  <D label="锁仓状态" value={holder.registration === "模拟已清偿" && holder.tokens === 0 ? "已结束" : holder.lock} />
                  <D label="锁仓到期" value={holder.lockUntil} />
                  <D label="限制范围" value="本持有人对应的 Token 转移；不等同法律或合同权益冻结" />
                  <D label="Token 锁仓来源" value={state.tokens.filter(t=>t.orderId===holder.orderId && t.operation==='Mint / 交付').map(t=>`${t.id} · ${t.status} · ${issuerDate(t.time)}`).join('；') || '未记录，锁仓起算待核实'} />
                  <D label="起算依据" value="以对应 Token 最终交付及锁仓记录为准；缺少记录时待核实" />
                  <D label="法律 / 管理冻结" value="未记录；不得从 Token 锁仓推断" />
                </div>
                <p className="body-copy">业务锁仓、Token 合约锁仓及法律/合同权益限制分别核验；缺少独立权威来源时不推断限制状态。</p>
              </Section>
              <Section title="权益变动与来源记录">
                <p className="body-copy">当前权益来自 {holder.source || "来源待核实"}；关联订单 {holder.orderId}、配售 {holder.allocationId || "未记录"}、登记事件 {holder.registrationEventId || "未记录"}，生效于 {issuerDate(holder.effectiveAt)}。</p>
                {rightsHistory?.entries.map(entry => <p className="body-copy" key={entry.sourceRef}>{entry.type} · {entry.before.toLocaleString()} → {entry.after.toLocaleString()} {holderUnit} · {issuerDate(entry.at)} · {entry.sourceRef} · {entry.status}</p>)}
                {rightsHistory?.reason && <p className="body-copy">{rightsHistory.reason}</p>}
                <p className="body-copy">Token 操作独立记录，不从 Token 余额反推上述法律或合同权益。</p>
                {state.tokens.filter(record => record.holderId === holder.id || record.orderId === holder.orderId || record.sourceHolderId === holder.id || record.targetHolderId === holder.id).map(record => <p className="body-copy" key={record.id}>Token 操作：{record.id} · {record.operation} · {record.amount} Token · {record.status} · {issuerDate(record.time)}</p>)}
              </Section>
              <Section title="Record Date 历史快照与分配">
                {holderSnapshots.map(snapshot => {
                  const line = snapshot.lines.find(item => item.holderId === holder.id)!;
                  return <p className="body-copy" key={snapshot.id}>{snapshot.id} · Record Date {snapshot.recordDate} · 固定于 {issuerDate(snapshot.createdAt)} · {line.rights.toLocaleString()} {holderUnit} · 权益版本 {snapshot.instrumentVersion} · 来源 {line.orderId} / {line.holderId}</p>;
                })}
                {!holderSnapshots.length && <p className="body-copy">暂无引用该持有人的 Record Date 快照；当前持仓不回填历史快照。</p>}
                {holderDistributions.map(batch => <p className="body-copy" key={batch.id}>分配批次 {batch.id} · {batch.eventType || "收益分配"} · 快照 {batch.holderSnapshotId || "历史未记录"} · {batch.status}</p>)}
              </Section>
              <Section title="历史变动与收益">
                <div className="detail-grid">
                  <D
                    label="Token 操作记录"
                    value={`${state.tokens.filter((record) => record.orderId === holder.orderId || record.holderId === holder.id || record.sourceHolderId === holder.id || record.targetHolderId === holder.id).length} 笔`}
                  />
                  <D
                    label="累计已支付收益"
                    value={formatU(holderPaidIncome)}
                  />
                  <D
                    label="关联分配批次"
                    value={`${
                      holderDistributions.length
                    } 个`}
                  />
                  <D label="当前对账" value={holder.reconciliation} />
                  {holderInstrument?.type === "债权" && (
                    <>
                      <D label="原始本金" value={formatU(holderOriginalPrincipal)} />
                      <D label="已偿还本金" value={formatU(holderPaidPrincipal)} />
                      <D
                        label="剩余未偿本金"
                        value={formatU(Math.max(0, holderOriginalPrincipal - holderPaidPrincipal))}
                      />
                      <D
                        label="本金状态"
                        value={
                          Math.max(0, holderOriginalPrincipal - holderPaidPrincipal) === 0
                            ? "已结清"
                            : holderPaidPrincipal > 0
                              ? "部分偿还"
                              : "未偿还"
                        }
                      />
                    </>
                  )}
                </div>
                {state.investorIncomes.filter(income => income.holderId === holder.id).map(income => <p className="body-copy" key={income.id}>{income.id} · {income.batchId} · {formatU6(income.amount)} · {income.status} · {income.at}</p>)}
                {state.distributionPayments.filter(payment => payment.holderId === holder.id && payment.status === "已支付"
                  && state.distributions.some(batch => batch.id === payment.batchId && batch.eventType === "债权本金"))
                  .map(payment => <p className="body-copy" key={payment.id}>{payment.id} · {payment.batchId} · {formatU6(payment.amount)} · 本金付款记录 · {payment.at}</p>)}
                <p className="body-copy">
                  累计收益仅包含实际支付的利息和租金，不包含已偿还本金。历史仅来自当前订单、Token
                  操作和收益批次。
                </p>
              </Section>
            </>
          )}
          {payment && (
            <>
              <DetailHero title={payment.id} id={payment.orderId} status={payment.status} />
              <div className="money-compare">
                <div>
                  <span>应收</span>
                  <b>{formatU(payment.expected)}</b>
                </div>
                <div>
                  <span>旧 Mock 记录金额</span>
                  <b>{formatU(payment.received)}</b>
                </div>
                <div>
                  <span>差额</span>
                  <b>{formatU(payment.received - payment.expected)}</b>
                </div>
              </div>
              <Section title="付款证据">
                <div className="detail-grid">
                  <D label="网络 / 资产" value="OP Mainnet / USDT" />
                  <D label="记录时间" value={issuerDate(payment.time)} />
                  <D label="来源" value={payment.environment === 'Sandbox' ? 'Sandbox 模拟事件；不是真实链上凭证' : "旧 Mock 记录；权威证据待核实"} />
                  <D label="付款合约" value={payment.fundsEvidence?.escrowContract || '未记录'} />
                  <D label="USDT 合约标识" value={payment.fundsEvidence?.tokenAddress || '未记录'} />
                  <D label="付款钱包（脱敏）" value={payment.fundsEvidence?.payerAddress ? payment.fundsEvidence.payerAddress.slice(0,8) + '…' + payment.fundsEvidence.payerAddress.slice(-6) : '未记录'} />
                  <D label="付款 Log Index" value={payment.fundsEvidence?.paymentLogIndex === undefined ? '未记录' : String(payment.fundsEvidence.paymentLogIndex)} />
                  <D label="区块 / 确认数" value={payment.fundsEvidence?.observedBlock ? `${payment.fundsEvidence.observedBlock} / ${payment.fundsEvidence.confirmations ?? '待核实'}（Sandbox）` : '未记录'} />
                  <D label="付款匹配" value={payment.status} />
                  <D label="托管状态" value={receiptView(state, payment).escrowStatus} />
                  <D label="配售状态" value={receiptView(state, payment).allocationStatus} />
                  <D label="登记状态" value={receiptView(state, payment).registrationStatus} />
                  <D label="Mint 状态" value={receiptView(state, payment).mintStatus} />
                  <D label="企业实际到账" value={receiptView(state, payment).receiptStatus} />
                  <D label="到账金额" value={receiptView(state, payment).receivedAmountMinor ? formatU(receiptView(state, payment).receivedAmountMinor / 1_000_000) : "待核实"} />
                  <D label="原付款意图" value={payment.fundsEvidence?.paymentIntentId || payment.intentId || "未记录"} />
                  <D label="托管交易" value={payment.fundsEvidence?.escrowTxHash || "未记录"} />
                  <D label="Mint / 自动释放交易" value={payment.fundsEvidence?.deliveryTxHash || "未记录"} />
                  <D label="原交付意图" value={payment.fundsEvidence?.deliveryIntentId || '未记录'} />
                  <D label="Mint Log Index" value={payment.fundsEvidence?.mintLogIndex === undefined ? '未记录' : String(payment.fundsEvidence.mintLogIndex)} />
                  <D label="USDT Transfer Log" value={payment.fundsEvidence?.transferLogIndex === undefined ? "未记录" : String(payment.fundsEvidence.transferLogIndex)} />
                  <D label="固定企业收款目标" value={receiptView(state,payment).offering?.confirmationSnapshot?.walletAddress || '未记录'} />
                  <D label="登记引用 / 来源" value={receiptView(state,payment).holder ? `${receiptView(state,payment).holder!.id} / Sandbox 平台登记` : '未记录'} />
                  <D label="数据同步时间" value={issuerDate(receiptView(state, payment).lastSyncedAt)} />
                </div>
              </Section>
              <Section title="退款与异常（只读）">
                <div className="detail-grid">
                  <D label="退款意图" value={refundView(payment).intentId} />
                  <D label="退款资格" value={refundView(payment).eligibility} />
                  <D label="异常来源" value={refundView(payment).exceptionSource} />
                  <D label="平台授权" value={refundView(payment).authorization} />
                  <D label="退款状态" value={refundView(payment).status} />
                  <D label="已核实退款" value={refundView(payment).refundedAmountMinor ? formatU(refundView(payment).refundedAmountMinor / 1_000_000) : "—"} />
                  <D label="退款交易" value={payment.refundEvidence?.txHash || "未记录"} />
                  <D label="退款收款地址（脱敏）" value={payment.refundEvidence?.recipient ? payment.refundEvidence.recipient.slice(0,8) + '…' + payment.refundEvidence.recipient.slice(-6) : "未记录"} />
                  <D label="退款金额" value={payment.refundEvidence ? formatU(payment.refundEvidence.amountMinor/1_000_000) : '尚未创建退款'} />
                  <D label="退款 Transfer Log / 最终性" value={payment.refundEvidence?.transferLogIndex === undefined ? '未记录 / 未最终确认' : `${payment.refundEvidence.transferLogIndex} / ${payment.refundEvidence.final ? 'Sandbox 最终确认' : '待核实'}`} />
                  <D label="最后状态时间" value={refundView(payment).lastUpdatedAt} />
                  {payment.refundEvidence?.status === 'failed' && <D label="失败原因" value={payment.refundEvidence.failureReason || '原因待平台核查；请保留原退款意图与交易'} />}
                </div>
                {refundView(payment).attempts.map(attempt => <p className="body-copy" key={attempt.number}>原退款意图尝试 #{attempt.number} · {attempt.status} · {attempt.txHash || "交易未记录"} · {attempt.at}</p>)}
                <p className="body-copy">Unknown 请查询原退款意图和交易；Issuer 无退款发起、批准、重试权限。</p>
              </Section>
              <Section title="关联业务记录">
                <Button variant="secondary" onClick={()=>setDrawer({type:'order-detail',id:payment.orderId})}>查看原订单</Button>
                {receiptView(state,payment).offering && <Button variant="secondary" onClick={()=>setDrawer({type:'offering-detail',id:receiptView(state,payment).offering!.id})}>查看关联发行</Button>}
                {state.tokens.find(t=>t.orderId===payment.orderId) && <Button variant="secondary" onClick={()=>setDrawer({type:'token-detail',id:state.tokens.find(t=>t.orderId===payment.orderId)!.id})}>查看 Token 交付记录</Button>}
              </Section>
              <div className="info-note">
                <AlertCircle size={17} />
                <p>本页不提供手工伪造付款入口。异常需回到原交易证据核查。</p>
              </div>
            </>
          )}
          {token && (
            <>
              <DetailHero title={token.id} id={token.tx} status={token.status} />
              <div className="detail-grid">
                <D label="操作类型" value={token.operation.replace(/模拟/g, "")} />
                <D label="Token 数量" value={token.amount.toLocaleString()} />
                <D label="来源订单" value={token.orderId} />
                <D label="事件时间" value={token.time} />
              </div>
              <Section title="受控守卫">
                <div className="guard-list">
                  <span>
                    <Check size={15} />
                    订单已确认
                  </span>
                  <span>
                    <Check size={15} />
                    付款最终匹配
                  </span>
                  <span>
                    <Check size={15} />
                    授权容量充足
                  </span>
                  <span>
                    <Check size={15} />
                    配售决定存在
                  </span>
                </div>
              </Section>
              <div className="banner warning">
                <AlertCircle size={17} />
                <div>
                  <b>网络结果记录</b>
                  <p>交易引用尚待链上服务核验，不能作为合约部署或权益凭证交付的依据。</p>
                </div>
              </div>
            </>
          )}
          {wallet && (
            <>
              <DetailHero title={wallet.name} id={wallet.id} status={wallet.status} />
              <div className="address full">
                {wallet.address}
                <button aria-label="复制钱包地址" onClick={() => {
                  if (!navigator.clipboard?.writeText) { toast("当前浏览器无法复制，请手动选择地址"); return; }
                  void navigator.clipboard.writeText(wallet.address)
                    .then(() => toast("钱包地址已复制"))
                    .catch(() => toast("复制失败，请手动选择地址"));
                }}>
                  <Copy size={14} />
                </button>
              </div>
              <div className="detail-grid">
                <D label="钱包类型" value={wallet.type} />
                <D label="网络" value={wallet.network} />
                <D label="收款资产" value="USDT" />
                <D label="USDT 余额" value={sandboxWalletBalance(state,wallet.id) === undefined ? '待核实（缺少可信余额来源）' : formatU6(sandboxWalletBalance(state,wallet.id)! / 1_000_000) + ' · Sandbox 演示余额'} />
                <D label="默认钱包" value={wallet.isDefault ? "是" : "否"} />
                <D label="绑定时间" value="未记录" />
              </div>
              <Section title="链上交易记录">
                {state.sandboxWalletLedger && <>
                  <p className="body-copy">Sandbox 本地模拟事实 · 数据截至 {issuerDate(state.sandboxWalletLedger.asOf)}（UTC+8）；以下不是生产链上凭证。</p>
                  {state.sandboxWalletLedger.transactions.filter(t => t.walletId === wallet.id).map(t => <div className="sandbox-wallet-transaction" key={t.id}>
                    <b>{t.type === 'subscription_proceeds_auto_receipt' ? '认购款自动入账' : t.direction === 'out' ? '普通转出' : '外部转入'} · {formatU6(t.amountMinor / 1_000_000)}</b>
                    <p className="body-copy">{t.status} · {issuerDate(t.at)}（UTC+8）</p><p className="body-copy">{t.sourceRef}</p>
                    <p className="body-copy">TX {t.txHash} · Log {t.logIndex}</p><p className="body-copy">{t.from} → {t.to}</p>
                  </div>)}
                </>}
                {!state.sandboxWalletLedger && <>
                {state.payments.filter(payment => {
                  const view = receiptView(state, payment);
                  return view.receivedAmountMinor > 0 && view.evidence?.transferTo?.toLowerCase() === wallet.address.toLowerCase();
                }).map(payment => {
                  const view = receiptView(state, payment);
                  return <p className="body-copy" key={payment.id}>认购款自动入账 · {formatU(view.receivedAmountMinor / 1_000_000)} · {view.evidence?.deliveryTxHash} · {payment.orderId}</p>;
                })}
                {!state.payments.some(payment => {
                  const view = receiptView(state, payment);
                  return view.receivedAmountMinor > 0 && view.evidence?.transferTo?.toLowerCase() === wallet.address.toLowerCase();
                }) && <p className="body-copy">暂无已核实的链上交易。历史 Mock 付款和结算记录不计为钱包入账。</p>}
                </>}
              </Section>
              <Section title="外部收款">
                <div className="detail-grid">
                  <D label="当前选中钱包" value={wallet.name} />
                  <D label="收款网络" value={wallet.network} />
                  <D label="支持的收款资产" value="USDT（OP Mainnet）" />
                  <D label="完整收款地址" value={wallet.address} />
                  <D label="收款二维码状态" value={wallet.status === "已验证" && wallet.network === "OP Mainnet" && issuerWalletQr(wallet.address) ? "Sandbox 钱包地址二维码" : "钱包地址或网络待核实"} />
                </div>
                {wallet.status === "已验证" && wallet.network === "OP Mainnet" && issuerWalletQr(wallet.address) &&
                  <svg role="img" aria-label={`Sandbox 收款地址二维码：${wallet.address}`} viewBox="0 0 37 37" width="222" height="222" style={{ background: "white" }}><path d={issuerWalletQr(wallet.address)!} fill="black" /></svg>}
                <p className="body-copy">二维码仅编码当前 Sandbox 钱包地址，付款前仍须核对 OP Mainnet、USDT Token 合约与完整地址。展示二维码不代表已到账；只有最终确认的 Transfer 才能形成交易记录。</p>
              </Section>
              <Section title="普通转出">
                {state.sandboxWalletLedger ? <SandboxWalletTransfer key={wallet.id} state={state} wallet={wallet} setState={setState} /> : <>
                <div className="detail-grid">
                  <D label="转出钱包" value={wallet.name} />
                  <D label="网络 / 资产" value={`${wallet.network} / USDT`} />
                  <D label="可用余额" value="待核实" />
                  <D label="网络费用" value="待核实" />
                  <D label="授权方式" value={wallet.type.includes("MPC") ? "MPC/Signer 受控授权" : "钱包所有者外部签名"} />
                  <D label="原转出任务" value="未创建" />
                </div>
                <label className="field"><span>目标地址</span><input placeholder="0x…（仅可预览，服务未开放）" /></label>
                <label className="field"><span>转出数量（USDT）</span><input type="number" min="0" step="0.000001" placeholder="需有可信可用余额" /></label>
                <p className="body-copy">提交前须核对地址、数量、可用余额、费用和最终授权；Unknown 查询原任务。当前无可信余额、Signer 或钱包服务，不能提交或伪造签名。认购退款由平台授权服务执行，不使用普通转出。</p>
                <Button variant="secondary" disabled>确认转出（服务未开放）</Button>
                </>}
              </Section>
              <Section title="引用检查">
                <p className="body-copy">
                  当前有 {state.offerings.filter((o) => o.walletId === wallet.id).length} 个
                  Offering 引用此钱包。有引用或属于最后一个默认钱包时不可解绑。
                </p>
                <p className="body-copy">{walletUnbindIssue(state,wallet.id) || '该自有钱包无发行引用、交易或授权历史，可以解绑配置。'}</p>
                <Button variant="secondary" disabled={!!walletUnbindIssue(state,wallet.id)} onClick={()=>{if(!window.confirm('确认解绑此未使用的自有钱包配置？不会删除任何交易或发行历史。'))return;setState(s=>{const r=unbindUnusedSandboxWallet(s,wallet.id);queueMicrotask(()=>{toast(r.error||'未使用自有钱包已解绑');if(!r.error)close();});return r.state;});}}>解绑未使用自有钱包</Button>
              </Section>
            </>
          )}
          {dist && (
            <>
              <DetailHero title={dist.id} id={dist.period} status={dist.status} />
              <div className="quote">
                <span>{dist.eventType || "收益分配"}候选总额</span>
                <strong>{formatU6(dist.gross)}</strong>
                <small>Record Date · {dist.recordDate}</small>
              </div>
              {dist.calculationStatus && <div className="detail-grid"><D label={dist.reportId ? "租金上报" : "债权计划"} value={dist.reportId || dist.debtScheduleId || "—"} /><D label="固定持有人快照" value={dist.holderSnapshotId || "缺失"} /><D label="计算状态" value={dist.calculationStatus} /><D label="支付安排" value={dist.paymentMethod === "claim" ? "投资者领取" : "直接支付"} /><D label={dist.paymentMethod === "claim" ? "备付状态" : "支付状态"} value={dist.paymentMethod === "claim" ? dist.fundingStatus || "未备付" : dist.paymentStatus || "未发起"} /></div>}
              {dist.equityDividend && <div className="detail-grid"><D label="分红事项" value={dist.equityDividend.title} /><D label="批准分红总额" value={formatU6(dist.equityDividend.approvedMicroU / 1e6)} /><D label="全体合资格股份" value={`${dist.equityDividend.eligibleShares.toLocaleString()} 股`} /><D label="平台合资格股份" value={`${dist.equityDividend.platformShares.toLocaleString()} 股`} /><D label="非平台股份汇总" value={`${dist.equityDividend.externalShares.toLocaleString()} 股`} /><D label="外部股东毛额汇总" value={formatU6(dist.equityDividend.externalGrossMicroU / 1e6)} /><D label="平台需备付净额" value={formatU6(dist.gross)} /><D label="股息支付日" value={dist.equityDividend.paymentDate} /><D label="分红决议" value={dist.equityDividend.resolutionFile.name} /><D label="股本依据" value={dist.equityDividend.capitalEvidence.name} /></div>}
              {dist.equityDividend?.originalCurrency && <div className="banner warning">历史 Sandbox 原币股息记录，仅供核对；原币与汇率保留原值，不作为 V1.1 新建规则。</div>}
              {dist.equityDividend?.originalCurrency && <div className="detail-grid"><D label="历史决议原币金额" value={`${dist.equityDividend.originalAmount} ${dist.equityDividend.originalCurrency}`} /><D label="历史折 U 汇率" value={`${dist.equityDividend.rateUPerUnit} U / ${dist.equityDividend.originalCurrency}`} /><D label="历史汇率核对日" value={dist.equityDividend.rateCheckedAt || "待核实"} /><D label="历史换算依据" value={dist.equityDividend.fxEvidence?.name || "待核实"} /></div>}
              {dist.eventType === "债权利息" && dist.dayCountBasis && (
                <div className="detail-grid">
                  <D label="计息口径" value={dist.dayCountBasis} />
                  <D label="实际天数" value={`${dist.interestDays || 0} 天`} />
                  <D label="计息日期" value={`${dist.accrualFrom || "—"} 至 ${dist.accrualTo || "—"}`} />
                </div>
              )}
              {dist.blockedReason && (
                <div className="banner warning">
                  <AlertCircle size={17} />
                  <div>
                    <b>当前批次不可确认</b>
                    <p>{dist.blockedReason}</p>
                  </div>
                </div>
              )}
              <Section title="分配试算">
                {(dist.items || []).map((line) => {
                  const h = state.holders.find((holder) => holder.id === line.holderId);
                  const claimPayment = dist.paymentMethod === "claim" ? state.distributionPayments.find(payment => payment.batchId === dist.id && payment.holderId === line.holderId && payment.intentId === `claim:${line.claimRequestId}`) : undefined;
                  return (
                    <div className="split-row" key={line.holderId}>
                      <span>
                        {state.investors.find((i) => i.id === line.investorId)?.name}
                        <small>
                          {h?.id} · {line.basis.toLocaleString()} {dist.equityDividend ? "股" : "权益单位"} · {line.status}
                        </small>
                        {dist.paymentMethod === "claim" && <small>原领取请求：{line.claimRequestId || "尚未发起"} · 结果：{line.claimState || "待领取"} · 付款记录：{claimPayment?.id || "未生成"}</small>}
                      </span>
                      <b>{formatU6(line.amount)}</b>
                    </div>
                  );
                })}
              </Section>
              <Section title="确认与支付">
                <p className="body-copy">
                  同一 Offering、事件类型、期间、Record Date 与 Instrument
                  版本只允许一个有效批次。确认与支付是两个独立动作。
                </p>
                <div className="control-row">
                  <Button variant="secondary" onClick={() => setConfirmAction("distribution")} disabled={dist.status === "已确认" || dist.status === "支付完成"}>
                    确认合法批次
                  </Button>
                  {dist.paymentMethod === "claim" && dist.status === "已确认" && dist.fundingStatus === "未备付"
                    ? <Button onClick={() => setState(current => {
                      const result = fundClaimBatch(current, dist.id, new Date().toISOString());
                      queueMicrotask(() => toast(result.error || '模拟备付已完成，投资者可领取'));
                      return result.state;
                    })}>模拟备付</Button>
                    : <Button disabled>{dist.paymentMethod === "claim" ? "等待投资者领取" : "等待付款服务结果"}</Button>}
                </div>
              </Section>
              <div className="info-note">
                <AlertCircle size={17} />
                <p>分配金额须与实际付款凭证核对；记录分配不代表资金已经支付。</p>
              </div>
            </>
          )}
        </div>
        {!["catalog", "portal-preview"].includes(drawer.type) && (
          <div className="drawer-footer">
            <Button variant="ghost" onClick={requestClose}>
              关闭
            </Button>
          </div>
        )}
      </aside>
      {confirmAction && (
        <div className="confirm-layer">
          <div className="backdrop" onClick={() => setConfirmAction(null)} />
          <div className="confirm-dialog">
            <div className="confirm-icon">
              <ShieldCheck size={22} />
            </div>
            <h3>{confirmAction === "offering" ? "确认本期发行方案？" : "确认收益分配批次？"}</h3>
            <p>
              {confirmAction === "offering"
                ? "系统将检查企业认证、套餐、资产与权益资料、容量、收款钱包和披露文件，并冻结本期引用。该操作不会自动部署、收款或 Mint。"
                : "系统将固定当前 Record Date 的有效持有人快照和候选应付明细。确认不等于已支付，须等待付款结果。"}
            </p>
            <div className="confirm-object">
              {confirmAction === "offering"
                ? off?.name
                : `${dist?.eventType || "收益"} · ${dist?.period}`}
            </div>
            <div className="confirm-actions">
              <Button variant="ghost" onClick={() => setConfirmAction(null)}>
                取消
              </Button>
              <Button
                onClick={() => {
                  if (confirmAction === "offering" && off) confirmOffering(off);
                  if (confirmAction === "distribution" && dist) confirmDistribution(dist);
                  setConfirmAction(null);
                }}
              >
                {confirmAction === "offering" ? "运行检查并确认" : "确认分配批次"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailHero({ title, id, status }: { title: string; id: string; status: string }) {
  return (
    <div className="detail-hero">
      <div>
        <h3>{title}</h3>
        <p>{id}</p>
      </div>
      <Status value={status} />
    </div>
  );
}
function D({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <small>{label}</small>
      <b>{value}</b>
    </span>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="drawer-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
function LinkRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button className="link-row" onClick={onClick}>
      <span>
        <small>{label}</small>
        <b>{value}</b>
      </span>
      <ArrowRight size={15} />
    </button>
  );
}

function CreateAsset({
  state,
  setState,
  close,
  toast,
  existing,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  toast: (s: string) => void;
  existing?: Asset;
}) {
  const [newAssetId] = useState(() => nextNumericId("AST", state.assets, 1000));
  const [form, setForm] = useState({
    name: existing?.name || "",
    category: existing?.category || "房地产",
    subtype: existing?.subtype || "住宅物业",
    location: existing?.location || state.company?.country || "",
    details: normalizedResidentialDetails(Object.fromEntries(
      Object.entries(existing?.details || {}).map(([key, value]) => [key, String(value)]),
    ) as Record<string, string>),
    files: existing?.files?.map((file) => ({ ...file })) || ([] as BusinessFile[]),
    images: existing?.images?.map((item) => ({ ...item })) || ([] as NonNullable<Asset["images"]>),
  });
  const legacyResidential = existing?.subtype === "住宅物业" && (Object.keys(residentialMoneyFields) as (keyof typeof residentialMoneyFields)[])
    .some(kind => { const value = residentialMoney(existing, kind); return value && value.currency !== "USDT"; });
  useEffect(() => {
    if (!demoHostEnabled() || existing) return;
    const fillDemo = () => {
      const owner = state.company?.name || '演示发行企业';
      const demoLocation = state.company?.country || '中国 · 深圳';
      const residential = {
        address: `${demoLocation} · 演示住宅 1201 室`, propertyLayout: '两室一厅', area: '80',
        use: '普通住宅', occupancy: '已出租', owner, rightNature: '所有权',
        relation: '发行企业直接持有', operator: owner,
        agreedPriceAmount: '100000', agreedPriceCurrency: 'USDT',
        appraisalAmount: '95000', appraisalCurrency: 'USDT', appraisalDate: '2026-11-28',
        appraiser: '演示估值机构', monthlyRentAmount: '500', monthlyRentCurrency: 'USDT',
        netRentAmount: '400', netRentCurrency: 'USDT', netRentPeriod: '2026-11', netRentCheckedAt: '2026-12-01',
        frequency: '按月', leaseStart: '2026-10-01', leaseEnd: '2027-09-30',
      };
      const commonProperty = { address: `${demoLocation} · 演示物业 1 号`, area: '1200', lettableArea: '1100', owner, rightNature: '所有权', valuation: '12000000', valuationDate: '2026-11-30', valuationBasis: '演示第三方评估报告' };
      const fixtures: Record<keyof typeof assetTemplates, Record<string, string>> = {
        '住宅物业': residential,
        '写字楼': { ...commonProperty, officeType: '甲级写字楼', occupancyRate: '92', occupancyAsOf: '2026-11-30', operatingStatus: '多租户正常出租（演示）' },
        '商业商铺': { ...commonProperty, businessType: '社区底商', leaseStatus: '租约有效（演示）', operatingStatus: '正常营业（演示）' },
        '工业园/仓储物流物业': { ...commonProperty, facilityType: '标准仓储物流设施', operatingStatus: '整租运营（演示）' },
        '非上市企业普通股权': { equityMode: '直接持股', investee: owner, business: '企业软件服务', industry: '软件服务', issuedShares: '1000000', shareRegisterDate: '2026-12-01', restrictions: '有条件限制', restrictionDetails: '按章程及股东协议办理', valuation: '10000000', valuationCurrency: 'USDT', valuationDate: '2026-11-30', valuationBasis: '演示估值报告' },
        '单笔企业借款债权': { contractNumber: 'DEMO-LOAN-2026-001', signedDate: '2025-12-20', debtor: '演示制造有限公司', creditor: owner, principal: '500000', outstanding: '500000', outstandingCheckedAt: '2026-12-01', annualRate: '8', interestStart: '2026-01-01', maturity: '2027-12-31', repayment: '到期一次还本', performance: '正常履约', guarantee: '无担保（演示）', restriction: '转让须符合债权协议', valuation: '500000', valuationDate: '2026-11-30' },
      };
      setForm(current => {
        const subtype = current.subtype as keyof typeof assetTemplates;
        const details = fixtures[subtype] || residential;
        const files = assetTemplates[subtype].evidence.map((category, index) => ({
          id: `DEMO-ASSET-${newAssetId}-${index}`, name: `演示${category}.pdf`, category,
          status: '可引用' as const, version: 1,
        }));
        return { ...current, name: !current.name || /^演示.*资产$/.test(current.name) ? `演示${subtype}资产` : current.name, location: current.location || demoLocation,
          details: { ...current.details, ...details }, files,
        };
      });
      toast('已填充当前资产模板演示资料；请在正式表单核对并保存');
    };
    window.addEventListener('rwa-demo-fill-asset', fillDemo);
    return () => window.removeEventListener('rwa-demo-fill-asset', fillDemo);
  }, [existing, newAssetId, state.company?.name, state.company?.country, toast]);
  const setDetail = (key: string, value: string) =>
    setForm((current) => {
      const moneyField = Object.values(residentialMoneyFields).find(field => field.amount === key);
      return { ...current, details: { ...current.details, [key]: value,
        ...(moneyField ? { [moneyField.currency]: value === "" ? "" : "USDT" } : {}),
        ...(key === "valuation" ? { valuationCurrency: value === "" ? "" : "USDT" } : {}) } };
    });
  const addFiles = (category: string, list: FileList | null) => {
    if (!list?.length) return;
    const next = Array.from(list).map((file, index) => ({
      id: `FILE-${Date.now()}-${index}`,
      name: file.name,
      category,
      status: "待扫描" as const,
      version: 1,
    }));
    setForm((current) => ({
      ...current,
      files: [...current.files.filter((file) => file.category !== category), ...next],
    }));
  };
  const addImages = async (list: FileList | null) => {
    if (!list?.length) return;
    const selected = Array.from(list);
    if (selected.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) return toast("房产图片仅支持 JPG、PNG 或 WebP");
    try {
      const images = await Promise.all(selected.map(file => new Promise<NonNullable<Asset["images"]>[number]>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" && /^data:image\/(?:jpeg|png|webp);base64,/.test(reader.result)
          ? resolve({ id: crypto.randomUUID(), name: file.name, dataUrl: reader.result }) : reject(new Error("图片格式无效"));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      })));
      setForm(current => ({ ...current, images: [...current.images, ...images] }));
    } catch { toast("房产图片读取失败，请重新选择"); }
  };
  const moveImage = (from: number, to: number) => setForm(current => {
    if (from < 0 || to < 0 || from >= current.images.length || to >= current.images.length || from === to) return current;
    const images = [...current.images];
    images.splice(to, 0, images.splice(from, 1)[0]);
    return { ...current, images };
  });
  const save = () => {
    if (legacyResidential) return toast("历史非 USDT 资产保留原币金额；请勿将旧金额直接改写为 USDT");
    if (!form.name || !form.location) return toast("请至少填写资产名称和所在地后保存草稿");
    const id = existing?.id || newAssetId;
    const a: Asset = {
      id,
      name: form.name,
      code: existing?.code || `AST-${id.slice(4)}`,
      category: form.category,
      subtype: form.subtype,
      value:
        form.subtype === "住宅物业"
          ? 0
          : Number(form.details.outstanding || form.details.valuation || 0),
       status: existing?.status === "Draft" ? "Draft" : "Preparing",
      updated: "刚刚",
      location: form.location,
      address: form.details.address,
      details: { ...form.details },
      assetSchemaVersion: 2,
      moneySchemaVersion: form.subtype === "住宅物业" ? 2 : undefined,
      files: form.files,
      images: form.images.map(item => ({ ...item })),
      version: existing ? (existing.version || 1) + 1 : 1,
    };
    a.missing = assetMissing(a, state);
    setState((s) => {
       const result = saveAssetVersion(s, a, existing ? existing.version || 1 : undefined);
       if (result.error) {
         queueMicrotask(() => toast(result.error!));
         return s;
       }
      queueMicrotask(() => {
        toast(a.missing?.length
          ? `资产${existing ? "修改" : ""}草稿已保存，尚缺 ${a.missing?.length || 0} 项；请按缺项补充`
          : "资产资料已保存，请重新运行资料检查");
        close();
      });
       return ensureProjects({
         ...result.state,
        activities: [newActivity("资产与发行", a.id, existing ? "编辑资产草稿" : "创建资产草稿"), ...s.activities],
      });
    });
  };
  const residential = form.subtype === "住宅物业";
  const debt = form.subtype === "单笔企业借款债权";
  const equity = form.subtype === DIRECT_EQUITY_SUBTYPE;
  const upload = (label: string, category: string, required = true) => (
    <div className="field file-upload-field">
      <span>
        {label} {required ? "*" : ""}
      </span>
      <div className="mock-file-actions">
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={(e) => addFiles(category, e.target.files)}
        />
      </div>
      <small>{form.files.find((file) => file.category === category)?.name || "尚无文件记录"}</small>
    </div>
  );
  if (legacyResidential) return <div className="create-form"><div className="banner warning">此资产含历史非 USDT 金额，保留原值与币种供核对；不能直接改写为 USDT。新 V1.1 金额须以有依据的 USDT 资料另行录入。</div></div>;
  return (
    <div className="create-form asset-create-form">
      <div className="form-section-title">
        <b>资产基础信息</b>
        <small>选择资产模板并填写基本资料</small>
      </div>
      <div className="info-note">
        <Sparkles size={17} />
        <p>
          V1
          支持住宅、写字楼、商铺、工业仓储、普通股权与单笔借款债权六种资料模板。请按实际文件填写，尚未开放发行闭环的模板只能保存草稿。
        </p>
      </div>
      <label className="field">
        <span>资产类别 *</span>
        <select
          value={form.category}
          onChange={(e) =>
            setForm({
              ...form,
              category: e.target.value,
              subtype: e.target.value === "房地产" ? "住宅物业" : e.target.value === "企业股权" ? "非上市企业普通股权" : "单笔企业借款债权",
              details: e.target.value === "企业股权" ? { equityMode: "直接持股", investee: state.company?.name || "" } : {},
              files: [],
            })
          }
        >
          <option>房地产</option>
          <option>企业股权</option>
          <option>债权与应收款</option>
        </select>
      </label>
      <label className="field">
        <span>开放模板 *</span>
        <select
          value={form.subtype}
          onChange={(e) => setForm({ ...form, subtype: e.target.value })}
        >
          {form.category === "房地产" ? (
            <>
              <option>住宅物业</option>
              <option>写字楼</option>
              <option>商业商铺</option>
              <option>工业园/仓储物流物业</option>
            </>
          ) : form.category === "企业股权" ? (
            <option>非上市企业普通股权</option>
          ) : (
            <option>单笔企业借款债权</option>
          )}
        </select>
      </label>
      <label className="field">
        <span>资产名称 *</span>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder={debt ? "例如：华北物流企业借款债权" : "例如：北京朝阳住宅租金收益项目"}
        />
      </label>
      <label className="field">
        <span>所在地 *</span>
        <input
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />
      </label>
      {residential && (
        <>
          <div className="form-section-title">
            <b>物业与租赁资料</b>
            <small>Asset 记录合同事实，不记录每月实际收租</small>
          </div>
          <label className="field">
            <span>物业详细地址 *</span>
            <input
              value={form.details.address || ""}
              onChange={(e) => setDetail("address", e.target.value)}
            />
          </label>
          <div className="fields two">
            <label className="field">
              <span>户型 *</span>
              <input
                value={form.details.propertyLayout || ""}
                onChange={(e) => setDetail("propertyLayout", e.target.value)}
              />
            </label>
            <label className="field">
              <span>建筑面积（㎡）*</span>
              <input
                type="number"
                value={form.details.area || ""}
                onChange={(e) => setDetail("area", e.target.value)}
              />
            </label>
            <label className="field">
              <span>住宅用途 *</span>
              <input
                value={form.details.use || ""}
                onChange={(e) => setDetail("use", e.target.value)}
              />
            </label>
            <label className="field">
              <span>当前使用状态 *</span>
              <select
                value={form.details.occupancy || ""}
                onChange={(e) => setDetail("occupancy", e.target.value)}
              >
                <option value="">请选择</option>
                <option>已出租</option>
                <option>空置</option>
                <option>自用</option>
              </select>
            </label>
            <label className="field">
              <span>登记权利人 *</span>
              <input
                value={form.details.owner || ""}
                onChange={(e) => setDetail("owner", e.target.value)}
              />
            </label>
            <label className="field">
              <span>权利性质 *</span>
              <input
                value={form.details.rightNature || ""}
                onChange={(e) => setDetail("rightNature", e.target.value)}
              />
            </label>
            <label className="field">
              <span>与发行企业关系 *</span>
              <input
                value={form.details.relation || ""}
                onChange={(e) => setDetail("relation", e.target.value)}
              />
            </label>
            <label className="field">
              <span>运营方 *</span>
              <input
                value={form.details.operator || ""}
                onChange={(e) => setDetail("operator", e.target.value)}
              />
            </label>
          </div>
          <div className="form-section-title">
            <b>价格、估值与租约</b>
            <small>资产价格、估值、合同租金和 Token 募集额分别记录</small>
          </div>
          <div className="fields two">
            <label className="field">
              <span>资产约定价格（USDT）*</span>
              <input
                type="number"
                value={form.details.agreedPriceAmount ?? ""}
                onChange={(e) => setDetail("agreedPriceAmount", e.target.value)}
              />
            </label>
            <label className="field">
              <span>第三方评估金额（USDT）*</span>
              <input
                type="number"
                value={form.details.appraisalAmount ?? ""}
                onChange={(e) => setDetail("appraisalAmount", e.target.value)}
              />
            </label>
            <label className="field">
              <span>评估日期 *</span>
              <input
                type="date"
                value={form.details.appraisalDate || ""}
                onChange={(e) => setDetail("appraisalDate", e.target.value)}
              />
            </label>
            <label className="field">
              <span>估值机构 *</span>
              <input
                value={form.details.appraiser || ""}
                onChange={(e) => setDetail("appraiser", e.target.value)}
              />
            </label>
            <label className="field">
              <span>合同月租金（USDT）*</span>
              <input
                type="number"
                value={form.details.monthlyRentAmount ?? ""}
                onChange={(e) => setDetail("monthlyRentAmount", e.target.value)}
              />
            </label>
            <label className="field"><span>核实净租金（USDT）</span><input type="number" value={form.details.netRentAmount ?? ""} onChange={(e) => setDetail("netRentAmount", e.target.value)} /></label>
            <label className="field"><span>净租金核算期间</span><input value={form.details.netRentPeriod || ""} onChange={(e) => setDetail("netRentPeriod", e.target.value)} /></label>
            <label className="field"><span>净租金核对日期</span><input type="date" value={form.details.netRentCheckedAt || ""} onChange={(e) => setDetail("netRentCheckedAt", e.target.value)} /></label>
            <label className="field">
              <span>租金频率 *</span>
              <select
                value={form.details.frequency || ""}
                onChange={(e) => setDetail("frequency", e.target.value)}
              >
                <option value="">请选择</option>
                <option>按月</option>
              </select>
            </label>
            <label className="field">
              <span>租约开始 *</span>
              <input
                type="date"
                value={form.details.leaseStart || ""}
                onChange={(e) => setDetail("leaseStart", e.target.value)}
              />
            </label>
            <label className="field">
              <span>租约结束 *</span>
              <input
                type="date"
                value={form.details.leaseEnd || ""}
                onChange={(e) => setDetail("leaseEnd", e.target.value)}
              />
            </label>
          </div>
          {upload("房产权属证明", "权属证明")}
          {upload("第三方估值依据", "估值依据")}
          {upload("租赁合同", "租赁合同")}
        </>
      )}
      {form.category === '房地产' && (
          <div className="field file-upload-field"><span>房产图片（可选，首图为封面）</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event => { void addImages(event.target.files); event.target.value = ""; }} />
            <small>图片属于资产展示资料，与权属、估值及租赁文件分开管理。拖动或使用排序按钮调整顺序。</small>
            {form.images.length > 0 && <div className="property-image-grid">{form.images.map((item, index) => <figure key={item.id} draggable onDragStart={event => event.dataTransfer.setData("text/plain", item.id)} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); moveImage(form.images.findIndex(image => image.id === event.dataTransfer.getData("text/plain")), index); }}>
              <img src={item.dataUrl} alt={`房产图片 ${index + 1}`} />
              <figcaption>{index === 0 ? "封面 · " : ""}{index + 1}. {item.name}</figcaption>
              <div className="property-image-actions"><button type="button" disabled={index === 0} onClick={() => moveImage(index, index - 1)}>上移</button><button type="button" disabled={index === form.images.length - 1} onClick={() => moveImage(index, index + 1)}>下移</button><button type="button" onClick={() => setForm(current => ({ ...current, images: current.images.filter(image => image.id !== item.id) }))}>移除</button></div>
            </figure>)}</div>}
          </div>
      )}
      {debt && (
        <>
          <div className="form-section-title">
            <b>借款合同与债权事实</b>
            <small>底层合同条款不自动成为投资者权益条款</small>
          </div>
          <div className="fields two">
            <label className="field">
              <span>合同编号 *</span>
              <input
                value={form.details.contractNumber || ""}
                onChange={(e) => setDetail("contractNumber", e.target.value)}
              />
            </label>
            <label className="field">
              <span>合同签订日 *</span>
              <input
                type="date"
                value={form.details.signedDate || ""}
                onChange={(e) => setDetail("signedDate", e.target.value)}
              />
            </label>
            <label className="field">
              <span>当前债权权利人 *</span>
              <input
                value={form.details.creditor || ""}
                onChange={(e) => setDetail("creditor", e.target.value)}
              />
            </label>
            <label className="field">
              <span>债务人 *</span>
              <input
                value={form.details.debtor || ""}
                onChange={(e) => setDetail("debtor", e.target.value)}
              />
            </label>
            <label className="field">
              <span>合同本金 USDT *</span>
              <input
                type="number"
                value={form.details.principal || ""}
                onChange={(e) => setDetail("principal", e.target.value)}
              />
            </label>
            <label className="field">
              <span>未偿本金 USDT *</span>
              <input
                type="number"
                value={form.details.outstanding || ""}
                onChange={(e) => setDetail("outstanding", e.target.value)}
              />
            </label>
            <label className="field"><span>未偿余额核对时点</span><input type="date" value={form.details.outstandingCheckedAt || ""} onChange={(e) => setDetail("outstandingCheckedAt", e.target.value)} /></label>
            <label className="field">
              <span>固定年利率（%）*</span>
              <input
                type="number"
                value={form.details.annualRate || ""}
                onChange={(e) => setDetail("annualRate", e.target.value)}
              />
            </label>
            <label className="field">
              <span>起息日 *</span>
              <input
                type="date"
                value={form.details.interestStart || ""}
                onChange={(e) => setDetail("interestStart", e.target.value)}
              />
            </label>
            <label className="field">
              <span>底层合同到期日 *</span>
              <input
                type="date"
                value={form.details.maturity || ""}
                onChange={(e) => setDetail("maturity", e.target.value)}
              />
            </label>
            <label className="field">
              <span>还本方式 *</span>
              <select
                value={form.details.repayment || ""}
                onChange={(e) => setDetail("repayment", e.target.value)}
              >
                <option value="">请选择</option>
                <option>到期一次还本</option>
              </select>
            </label>
            <label className="field">
              <span>履约状态 *</span>
              <select
                value={form.details.performance || ""}
                onChange={(e) => setDetail("performance", e.target.value)}
              >
                <option value="">请选择</option>
                <option>正常履约</option>
                <option>逾期</option>
                <option>争议中</option>
              </select>
            </label>
            <label className="field">
              <span>担保情况</span>
              <input
                value={form.details.guarantee || ""}
                onChange={(e) => setDetail("guarantee", e.target.value)}
              />
            </label>
            <label className="field">
              <span>转让 / 质押限制</span>
              <input
                value={form.details.restriction || ""}
                onChange={(e) => setDetail("restriction", e.target.value)}
              />
            </label>
            <label className="field">
              <span>债权估值 USDT *</span>
              <input
                type="number"
                value={form.details.valuation || ""}
                onChange={(e) => setDetail("valuation", e.target.value)}
              />
            </label>
            <label className="field">
              <span>估值基准日 *</span>
              <input
                type="date"
                value={form.details.valuationDate || ""}
                onChange={(e) => setDetail("valuationDate", e.target.value)}
              />
            </label>
          </div>
          {Number(form.details.outstanding) > Number(form.details.principal) && (
            <div className="banner danger">
              <AlertCircle size={17} />
              <div>
                <b>未偿本金不能超过合同本金</b>
                <p>请更正后再运行资料检查。</p>
              </div>
            </div>
          )}
          {upload("借款合同", "借款合同")}
          {upload("债权权利证明", "债权证明")}
          {upload("未偿余额证明", "余额证明")}
          {upload("债权估值依据", "估值依据")}
        </>
      )}
      {equity && <>
        <div className="info-note"><Sparkles size={17} /><p>投资者在有效登记后直接持有当前企业普通股。只需核对总股本、日期和现有名册证明；无需逐人录入原股东。</p></div>
        {form.details.equityMode !== "直接持股" && <div className="banner danger"><AlertCircle size={17} /><p>此历史股权草稿不是本期直接持股版本，保留只读历史；请新建普通股资产。</p></div>}
        <div className="fields two">
          <label className="field"><span>股份发行企业</span><input value={state.company?.name || "待核对企业资料"} readOnly /></label>
          <label className="field"><span>注册地区 / 编号</span><input value={`${state.company?.country || "待核对"} · ${state.company?.registration || "待核对"}`} readOnly /></label>
          <label className="field"><span>股份类别</span><input value="普通股 · 直接持股" readOnly /></label>
          <label className="field"><span>主营业务 *</span><input value={form.details.business || ""} onChange={e => setDetail("business", e.target.value)} /></label>
          <label className="field"><span>行业 *</span><input value={form.details.industry || ""} onChange={e => setDetail("industry", e.target.value)} /></label>
          <label className="field"><span>当前已发行总股数 *</span><input type="number" min="1" step="1" value={form.details.issuedShares || ""} onChange={e => setDetail("issuedShares", e.target.value)} /></label>
          <label className="field"><span>股本核对日 *</span><input type="date" value={form.details.shareRegisterDate || ""} onChange={e => setDetail("shareRegisterDate", e.target.value)} /></label>
          <label className="field"><span>股份转让限制 *</span><select value={form.details.restrictions || ""} onChange={e => setDetail("restrictions", e.target.value)}><option value="">请选择</option><option>无额外限制</option><option>有条件限制</option></select></label>
        </div>
        {form.details.restrictions === "有条件限制" && <label className="field"><span>限制说明 *</span><textarea value={form.details.restrictionDetails || ""} onChange={e => setDetail("restrictionDetails", e.target.value)} /></label>}
        <div className="form-section-title"><b>企业股权估值（选填）</b><small>指全部企业股权价值；不等同募资额</small></div>
        <div className="fields two">
          <label className="field"><span>估值金额（USDT）</span><input type="number" min="0" value={form.details.valuation || ""} onChange={e => setDetail("valuation", e.target.value)} /></label>
          <label className="field"><span>估值日期</span><input type="date" value={form.details.valuationDate || ""} onChange={e => setDetail("valuationDate", e.target.value)} /></label>
          <label className="field"><span>估值依据</span><input value={form.details.valuationBasis || ""} onChange={e => setDetail("valuationBasis", e.target.value)} /></label>
        </div>
        <label className="field"><span>经营摘要（选填）</span><textarea value={form.details.operatingSummary || ""} onChange={e => setDetail("operatingSummary", e.target.value)} /></label>
        {upload("现有股东名册及股本证明（仅内部）", "股东名册及股本证明")}
        {upload("章程及股份权利依据", "章程及股份权利依据")}
        {form.details.valuation && upload("估值文件", "估值依据")}
      </>}
      {!residential && !debt && !equity && <>
        <div className="info-note"><AlertCircle size={17} /><p>该模板可配置资料与公开字段，尚未完成认购和投后闭环，不可进入正式发行确认。</p></div>
        {Object.entries(assetTemplates[form.subtype as AssetTemplateName]?.fields || {}).map(([key, label]) => <label className="field" key={key}><span>{label}</span><input value={form.details[key] || ""} onChange={(e) => setDetail(key, e.target.value)} /></label>)}
        {(assetTemplates[form.subtype as AssetTemplateName]?.evidence || []).map(category => <Fragment key={category}>{upload(category, category, false)}</Fragment>)}
      </>}
      <p className="body-copy">已填写的资产模板字段将在确认发行后进入投资者公开披露；未填写字段不展示。证明文件仍单独按公开权限控制。</p>
      <div className="sticky-actions">
        <Button variant="secondary" onClick={close}>取消</Button>
        <Button onClick={save}>保存资产草稿</Button>
      </div>
    </div>
  );
}

function CreateInstrument({
  state,
  setState,
  close,
  toast,
  preferredAssetId,
  existing,
  newVersion,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  toast: (s: string) => void;
  preferredAssetId?: string;
  existing?: Instrument;
  newVersion?: boolean;
}) {
  const available = state.assets.filter((a) => a.id === existing?.assetId || (a.status === "Ready" && !state.instruments.some((i) => i.assetId === a.id)));
  const [newInstrumentId] = useState(() => existing?.id || `INS-${crypto.randomUUID()}-V1`);
  const [assetId, setAssetId] = useState(existing?.assetId || available.find((item) => item.id === preferredAssetId)?.id || available[0]?.id || "");
  const selectedAsset = available.find((asset) => asset.id === assetId);
  const directEquity = selectedAsset?.subtype === DIRECT_EQUITY_SUBTYPE && selectedAsset.details?.equityMode === "直接持股";
  const suggestedType: Instrument["type"] =
    selectedAsset?.subtype === "单笔企业借款债权" ? "债权" : selectedAsset?.subtype === "非上市企业普通股权" ? "股权" : "收益参与权";
  const [type, setType] = useState<Instrument["type"]>(existing?.type || suggestedType);
  const [name, setName] = useState(existing?.name || "");
  const [cap, setCap] = useState(existing ? String(existing.tokenCap) : "");
  const [terms, setTerms] = useState<Record<string, string>>(Object.fromEntries(Object.entries(existing?.terms || (directEquity ? {
    responsibleParty: state.company?.name || "", shareIssuer: state.company?.name || "", shareClass: "普通股", termArrangement: "无固定期限",
    votingRights: "每股一票；按公司章程和会议通知在外部行使", dividendRights: "依有效分红决议按同类普通股分配",
    informationRights: "依章程和法律文件查阅获准信息", liquidationRights: "清偿优先债权后依法参与剩余财产分配",
    preemptiveRights: "按章程及有效文件确定", lockTerms: "无额外锁定", exitArrangement: "按章程和适用规则转让，平台不保证退出",
  } : {})).map(([key,value]) => [key,String(value)])));
  const total = type === "股权" ? terms.shareCount || "" : type === "债权" ? terms.principal || "" : terms.participationRate || "";
  const mappingDraft = { type, totalRights: Number(total), tokenCap: Number(cap), terms, mappingSchemaVersion: type === "收益参与权" ? 3 as const : 2 as const };
  const unitsPerToken = mappedUnitsPerToken(mappingDraft);
  const [templateDrafts, setTemplateDrafts] = useState<NonNullable<Instrument["templateDrafts"]>>(existing?.templateDrafts || {});
  const [files, setFiles] = useState<BusinessFile[]>(existing?.files?.map(file => ({ ...file })) || []);
  const [mappingConfirmed, setMappingConfirmed] = useState(Boolean(existing?.mappingConfirmedAt && existing.mappingSchemaVersion === (existing.type === "收益参与权" ? 3 : 2) && existing?.mappingBasisFileId === existing?.files?.find(file => file.category === "核心协议")?.id && existing?.mappingBasisFileVersion === existing?.files?.find(file => file.category === "核心协议")?.version && existing?.legalUnitsPerToken === mappedUnitsPerToken(existing)));
  const [spvMode, setSpvMode] = useState<Instrument["spvMode"]>(existing?.spvMode || (directEquity ? "不涉及" : undefined));
  const [spv, setSpv] = useState<ExistingSpv>(existing?.spv ? structuredClone(existing.spv) : {
    id: `SPV-${crypto.randomUUID()}`, legalName: "", jurisdiction: "", registrationNumber: "", role: "权益发行主体", roles: [],
    assetRelationship: "", issuerRelationship: "",
    registrationFile: { id: "", name: "", category: "SPV 注册证明", status: "待扫描", version: 1 },
    assetAuthorityFile: { id: "", name: "", category: "SPV 资产持有或授权证明", status: "待扫描", version: 1 },
    rightsFile: { id: "", name: "", category: "SPV 权益法律文件", status: "待扫描", version: 1 },
  });
  useEffect(() => {
    if (existing) return;
    const asset = available.find(row => row.id === assetId);
    if (!asset) return;
    const isDirect = asset.subtype === DIRECT_EQUITY_SUBTYPE && asset.details?.equityMode === "直接持股";
    setType(asset.subtype === "单笔企业借款债权" ? "债权" : asset.subtype === DIRECT_EQUITY_SUBTYPE ? "股权" : "收益参与权");
    setSpvMode(isDirect ? "不涉及" : undefined);
    if (isDirect) setTerms({ responsibleParty: state.company?.name || "", shareIssuer: state.company?.name || "", shareClass: "普通股", termArrangement: "无固定期限", votingRights: "每股一票；按章程和会议通知在外部行使", dividendRights: "依有效分红决议按同类普通股分配", informationRights: "依章程查阅获准信息", liquidationRights: "依法在优先债权后参与剩余财产分配", preemptiveRights: "按章程及文件确定", lockTerms: "无额外锁定", exitArrangement: "按章程和适用规则转让，不保证退出" });
  }, [assetId]);
  useEffect(() => {
    if (!demoHostEnabled() || existing) return;
    const fillDemo = () => {
      if (!selectedAsset) return toast('请先选择资产');
      const requiredSubtype = type === '股权' ? '非上市企业普通股权' : type === '债权' ? '单笔企业借款债权' : '住宅物业';
      if (selectedAsset.subtype !== requiredSubtype) return toast(`请先选择${requiredSubtype}资产，再填充${type}演示条款`);
      const owner = state.company?.name || '演示发行企业';
      const common = { responsibleParty: owner, rightsDescription: `${selectedAsset.name}对应的模拟合同权益`, startDate: '2026-10-01' };
      const equity = { ...common, shareIssuer: String(selectedAsset.details?.investee || owner), shareClass: '普通股', shareCount: '100000', votingRights: '每股一票；按章程及会议通知在外部行使', dividendRights: '依有效分红决议按同类普通股分配', informationRights: '依章程查阅获准信息', liquidationRights: '依法在优先债权之后分配剩余财产', preemptiveRights: '按章程及文件确定', lockTerms: '无额外锁定', exitArrangement: '转让须符合章程及协议，不保证流动性', termArrangement: '无固定期限' };
      const debt = { ...common, maturityDate: '2027-12-31', principal: '500000', annualRate: '8', interestMethod: 'Actual/365 Fixed', frequency: '每月付息', repayment: '到期一次还本金', debtor: String(selectedAsset.details?.debtor || '演示制造有限公司') };
      const revenue = { ...common, maturityDate: '2027-09-30',
        revenueSource: '实际收到的住宅租金', participationRate: '100', frequency: '每月',
        distributableBasis: '实际收入扣除约定税费成本后的净收入', expiryArrangement: '到期终止，不承诺本金返还' };
      const terms = type === '股权' ? equity : type === '债权' ? debt : revenue;
      setName(`${selectedAsset.name}${type}`);
      setCap(type === '债权' ? '5000' : type === '股权' ? '100000' : '25000');
      setTerms(terms);
      setFiles([{ id: `DEMO-CORE-${newInstrumentId}`, name: `演示${type}核心协议.pdf`, category: '核心协议',
        status: '可引用', version: 1, visibility: '公开' }]);
      setSpvMode('不涉及');
      setMappingConfirmed(true);
      toast(`已填充${type}演示条款；请核对条款与映射后保存`);
    };
    window.addEventListener('rwa-demo-fill-instrument', fillDemo);
    return () => window.removeEventListener('rwa-demo-fill-instrument', fillDemo);
  }, [existing, newInstrumentId, selectedAsset, state.company?.name, toast, type]);
  const setSpvFile = (key: "registrationFile" | "assetAuthorityFile" | "rightsFile", name: string) =>
    setSpv(current => ({ ...current, [key]: { ...current[key], id: `FILE-MOCK-${crypto.randomUUID()}`, name, status: "待扫描", visibility: "内部" } }));
  const setTerm = (key: string, value: string) => {
    if (["shareClass", "shareCount", "principal", "participationRate"].includes(key)) setMappingConfirmed(false);
    if (directEquity && key === "shareCount") setCap(value);
    setTerms((current) => ({ ...current, [key]: value }));
  };
  const chooseCoreFile = (list: FileList | null) => {
    const file = list?.[0];
    if (!file) return;
    setMappingConfirmed(false);
    setFiles([
      {
        id: `FILE-${Date.now()}`,
        name: file.name,
        category: "核心协议",
        status: "待扫描",
        version: 1,
        visibility: "内部",
      },
    ]);
  };
  const save = () => {
    if (!assetId) return toast("每项 Asset 只能有一套当前有效 Instrument");
    if (existing && !newVersion && !canEditInstrument(state, existing.id)) return toast("当前权益版本不能直接编辑；请从更多操作创建新版本");
    if (!spvMode) return toast("请根据文件明确确认是否涉及已有 SPV；未知不等于不涉及");
    if (unitsPerToken === null)
      return toast(type === "收益参与权" ? "收益参与比例须在 8 位小数精度内与 Token 份数精确映射" : "权益总量必须能被 Token 份数精确整除");
    const a = state.assets.find((x) => x.id === assetId)!;
    const i: Instrument = {
      id: newInstrumentId,
      assetId,
      name: name || `${a.name}${type}`,
      type,
       version: existing ? `v${Number(/^v(\d+)$/.exec(existing.version)?.[1] || 0) + 1}` : "v1",
      totalRights: Number(total),
      unit: type === "股权" ? "普通股" : type === "债权" ? "USDT 本金" : "% 收益参与比例",
      tokenCap: Number(cap),
      used: existing?.used || 0,
       status: !existing || existing.status === "Draft" ? "Draft" : "Preparing",
      termsSchemaVersion: 2,
      mappingSchemaVersion: mappingDraft.mappingSchemaVersion,
      legalUnitsPerToken: unitsPerToken,
      mappingBasisFileId: files.find(file => file.category === "核心协议")?.id,
      mappingBasisFileVersion: files.find(file => file.category === "核心协议")?.version,
      mappingConfirmedAt: mappingConfirmed ? new Date().toISOString() : undefined,
      updated: "刚刚",
      templateDrafts: { ...templateDrafts, [type]: { ...terms } },
      terms: { ...terms, ...(directEquity ? { shareIssuer: state.company?.name || "", shareClass: "普通股", shareCount: Number(total), termArrangement: "无固定期限", maturityDate: "" } : {}), tokenLegalMapping: canonicalTokenMapping(mappingDraft) },
      files,
      spvMode,
      spv: spvMode === "已有SPV" ? { ...spv, role: (spv.roles?.[0] || spv.role), roles: spvRoles(spv) as ExistingSpv["roles"] } : undefined,
    };
    i.missing = instrumentMissing(i, a);
    setState((s) => {
      const result = saveInstrumentVersion(s, i, existing?.version, Boolean(newVersion));
      if (result.error) {
        queueMicrotask(() => toast(result.error!));
        return s;
      }
      queueMicrotask(() => {
        toast(i.missing?.length
          ? `权益草稿已保存，尚缺 ${i.missing.length} 项；核心协议需完成文件核验`
          : "权益草稿已保存，请运行 Ready 检查");
        close();
      });
      return ensureProjects({ ...result.state, activities: [newActivity("资产与发行", i.id, existing ? "编辑权益结构草稿" : "创建权益结构草稿"), ...s.activities] });
    });
  };
  return (
    <div className="create-form">
      {available.length ? (
        <>
          <label className="field">
            <span>选择已有 Asset *</span>
            <select value={assetId} onChange={(e) => setAssetId(e.target.value)} disabled={Boolean(existing)}>
              {available.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.name} · {a.subtype}
                </option>
              ))}
            </select>
          </label>
          {selectedAsset?.status !== "Ready" && (
            <div className="banner warning">
              <AlertCircle size={17} />
              <div>
                <b>上游 Asset 尚未 Ready</b>
                <p>允许保存 Instrument 草稿，但不能进入 Offering 最终确认。</p>
              </div>
            </div>
          )}
          <label className="field">
            <span>权益模板 *</span>
            <div className="choice-cards">
              {(["股权", "债权", "收益参与权"] as const).map((x) => (
                <button className={type === x ? "active" : ""} disabled={directEquity && x !== "股权"} onClick={() => { if (x === type) return; setTemplateDrafts(current => ({ ...current, [type]: { ...terms } })); setType(x); setMappingConfirmed(false); setTerms(Object.fromEntries(Object.entries(templateDrafts[x] || { responsibleParty: terms.responsibleParty || "", rightsDescription: terms.rightsDescription || "", startDate: terms.startDate || "" }).map(([key, value]) => [key, String(value)]))); toast("已保留原模板条款；切回可恢复，当前模板须重新确认映射"); }} key={x}>
                  <b>{x}</b>
                  <small>
                    {x === "股权"
                      ? "整数股精确映射"
                      : x === "债权"
                        ? "本金、利率与到期"
                        : "按合法收益口径参与"}
                  </small>
                </button>
              ))}
            </div>
          </label>
          <label className="field">
            <span>权益结构名称 *</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入独立法律权利名称"
            />
          </label>
          <div className="form-section-title">
            <b>法律权利与现金流条款</b>
            <small>不得把底层 Asset 事实自动复制为投资者权利</small>
          </div>
          <label className="field">
            <span>法律责任 / 偿付主体 *</span>
            <input
              value={terms.responsibleParty || ""}
              onChange={(e) => setTerm("responsibleParty", e.target.value)}
            />
          </label>
          <label className="field">
            <span>投资者取得的权利描述 *</span>
            <textarea
              rows={3}
              value={terms.rightsDescription || ""}
              onChange={(e) => setTerm("rightsDescription", e.target.value)}
            />
          </label>
          {type === "债权" ? (
            <div className="fields two">
              <label className="field">
                <span>投资者本金总额 USDT *</span>
                <input
                  type="number"
                  value={terms.principal || ""}
                  onChange={(e) => setTerm("principal", e.target.value)}
                />
              </label>
              <label className="field">
                <span>固定年利率（%）*</span>
                <input
                  type="number"
                  value={terms.annualRate || ""}
                  onChange={(e) => setTerm("annualRate", e.target.value)}
                />
              </label>
              <label className="field">
                <span>计息方式 *</span>
                <select
                  value={terms.interestMethod || ""}
                  onChange={(e) => setTerm("interestMethod", e.target.value)}
                >
                  <option value="">请选择</option>
                  <option>{ACTUAL_365_FIXED}</option>
                </select>
              </label>
              <label className="field">
                <span>付息频率 *</span>
                <select
                  value={terms.frequency || ""}
                  onChange={(e) => setTerm("frequency", e.target.value)}
                >
                  <option value="">请选择</option>
                  <option>每月付息</option>
                </select>
              </label>
              <label className="field">
                <span>本金偿还方式 *</span>
                <select
                  value={terms.repayment || ""}
                  onChange={(e) => setTerm("repayment", e.target.value)}
                >
                  <option value="">请选择</option>
                  <option>到期一次还本金</option>
                </select>
              </label>
              <label className="field"><span>债务人 *</span><input value={terms.debtor || ""} onChange={(e) => setTerm("debtor", e.target.value)} /></label>
            </div>
          ) : type === "收益参与权" ? (
            <>
              <label className="field">
                <span>收益来源 *</span>
                <textarea
                  rows={2}
                  value={terms.revenueSource || ""}
                  onChange={(e) => setTerm("revenueSource", e.target.value)}
                />
              </label>
              <div className="fields two">
                <label className="field">
                  <span>收益参与比例（%）*</span>
                  <input
                    type="number"
                    value={terms.participationRate || ""}
                    onChange={(e) => setTerm("participationRate", e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>分配频率 *</span>
                  <select
                    value={terms.frequency || ""}
                    onChange={(e) => setTerm("frequency", e.target.value)}
                  >
                    <option value="">请选择</option>
                    <option>每月</option>
                     <option>每季度</option>
                     <option>每半年</option>
                     <option>每年</option>
                  </select>
                </label>
              </div>
              <label className="field">
                <span>可分配收益计算口径 *</span>
                <textarea rows={2} value={terms.distributableBasis || ""} onChange={(e) => setTerm("distributableBasis", e.target.value)} />
              </label>
              <label className="field">
                <span>到期安排 *</span>
                <textarea
                  rows={2}
                  value={terms.expiryArrangement || ""}
                  onChange={(e) => setTerm("expiryArrangement", e.target.value)}
                />
              </label>
            </>
          ) : (
            <>
              {directEquity && <div className="info-note"><ShieldCheck size={17} /><p>投资者取得当前企业的普通股；有效股东登记后才形成持股。每 Token 对应整数股，默认一份一股。</p></div>}
              <div className="fields two">
                <label className="field"><span>股份发行主体 *</span><input value={directEquity ? state.company?.name || "" : terms.shareIssuer || ""} readOnly={directEquity} onChange={(e) => setTerm("shareIssuer", e.target.value)} /></label>
                <label className="field"><span>股份类别 *</span><input value={directEquity ? "普通股" : terms.shareClass || ""} readOnly={directEquity} onChange={(e) => setTerm("shareClass", e.target.value)} /></label>
                <label className="field"><span>{directEquity ? "本权益授权股份上限 *" : "股份数量 *"}</span><input type="number" value={terms.shareCount || ""} onChange={(e) => setTerm("shareCount", e.target.value)} /></label>
                <label className="field"><span>权益期限 *</span><select value={directEquity ? "无固定期限" : terms.termArrangement || ""} disabled={directEquity} onChange={(e) => setTerms(current => ({ ...current, termArrangement: e.target.value, maturityDate: e.target.value === "无固定期限" ? "" : current.maturityDate }))}><option value="">请选择</option><option>无固定期限</option><option>固定期限</option></select></label>
              </div>
              <label className="field"><span>表决权 *</span><textarea rows={2} value={terms.votingRights || ""} onChange={(e) => setTerm("votingRights", e.target.value)} /></label>
              <label className="field"><span>股息安排 *</span><textarea rows={2} value={terms.dividendRights || ""} onChange={(e) => setTerm("dividendRights", e.target.value)} /></label>
              {directEquity && <><label className="field"><span>知情权 *</span><textarea rows={2} value={terms.informationRights || ""} onChange={e => setTerm("informationRights", e.target.value)} /></label><label className="field"><span>优先认购权说明 *</span><textarea rows={2} value={terms.preemptiveRights || ""} onChange={e => setTerm("preemptiveRights", e.target.value)} /></label><label className="field"><span>锁定期 *</span><textarea rows={2} value={terms.lockTerms || ""} onChange={e => setTerm("lockTerms", e.target.value)} /></label></>}
              <label className="field"><span>清算安排 *</span><textarea rows={2} value={terms.liquidationRights || ""} onChange={(e) => setTerm("liquidationRights", e.target.value)} /></label>
              <label className="field"><span>{directEquity ? "退出安排 *" : "退出与锁定 *"}</span><textarea rows={2} value={terms.exitArrangement || ""} onChange={(e) => setTerm("exitArrangement", e.target.value)} /></label>
            </>
          )}
            <div className="info-note"><ShieldCheck size={17} /><p>Token 与法律权益映射由{type === "股权" ? "股份数量" : type === "债权" ? "投资者本金总额" : "收益参与比例"}和 Token 份数生成：{unitsPerToken !== null ? canonicalTokenMapping(mappingDraft).replace(" U 投资者名义债权", " USDT 投资者名义债权") : "请填写可精确分配的数量或比例"}。认购金额不用于推算债权本金。</p></div>
          <div className="form-section-title"><b>法律主体与 SPV</b><small>{directEquity ? "本期直接普通股不涉及 SPV 股权" : "仅配置已有 SPV；主体关系须有文件依据"}</small></div>
            <label className="field"><span>是否涉及已有 SPV *</span><select value={directEquity ? "不涉及" : spvMode || ""} disabled={directEquity} onChange={(e) => setSpvMode(e.target.value ? e.target.value as Instrument["spvMode"] : undefined)}><option value="">请选择</option><option value="不涉及">不涉及 SPV</option><option value="已有SPV">涉及已有 SPV</option></select></label>
          {spvMode === "已有SPV" && <>
            <label className="field"><span>SPV 法定名称 *</span><input value={spv.legalName} onChange={(e) => setSpv(s => ({ ...s, legalName: e.target.value }))} /></label>
            <div className="fields two">
              <label className="field"><span>注册国家或地区 *</span><input value={spv.jurisdiction} onChange={(e) => setSpv(s => ({ ...s, jurisdiction: e.target.value }))} /></label>
              <label className="field"><span>公司注册编号 *</span><input value={spv.registrationNumber} onChange={(e) => setSpv(s => ({ ...s, registrationNumber: e.target.value }))} /></label>
            </div>
            <fieldset className="field"><legend>SPV 在发行中的角色 *</legend>{spvRoleOptions.map(role => <label key={role}><input type="checkbox" checked={spvRoles(spv).includes(role)} onChange={event => setSpv(current => { const roles = event.target.checked ? [...spvRoles(current), role] : spvRoles(current).filter(item => item !== role); return { ...current, roles: roles as ExistingSpv["roles"], role: (roles[0] || current.role) as ExistingSpv["role"] }; })} />{role}</label>)}</fieldset>
            <label className="field"><span>与底层资产的关系 *</span><textarea rows={2} value={spv.assetRelationship} onChange={(e) => setSpv(s => ({ ...s, assetRelationship: e.target.value }))} /></label>
            <label className="field"><span>与发行企业的关系 *</span><textarea rows={2} value={spv.issuerRelationship} onChange={(e) => setSpv(s => ({ ...s, issuerRelationship: e.target.value }))} /></label>
            {([['registrationFile', 'SPV 注册证明'], ['assetAuthorityFile', '资产持有或授权证明'], ['rightsFile', '对应权益法律文件']] as const).map(([key, label]) => <label className="field file-upload-field" key={key}><span>{label} *</span><input type="file" accept=".pdf" onChange={(e) => { const f=e.target.files?.[0]; if(f) setSpvFile(key, f.name); }} /><small>{spv[key].name || "未选择"} · {spv[key].status}</small>{spv[key].id && <select aria-label={`${label}公开权限`} value={spv[key].visibility || "内部"} onChange={(e) => setSpv(current => ({ ...current, [key]: { ...current[key], visibility: e.target.value as BusinessFile["visibility"] } }))}><option>内部</option><option>公开</option><option>授权投资者</option></select>}</label>)}
          </>}
          <div className="fields two">
            <label className="field">
              <span>投资者权益起始日 *</span>
              <input
                type="date"
                value={terms.startDate || ""}
                onChange={(e) => setTerm("startDate", e.target.value)}
              />
            </label>
            <label className="field">
               <span>投资者权益到期日{type === "股权" && terms.termArrangement === "无固定期限" ? "" : " *"}</span>
              <input
                type="date"
                value={terms.maturityDate || ""}
                onChange={(e) => setTerm("maturityDate", e.target.value)}
                disabled={directEquity || (type === "股权" && terms.termArrangement === "无固定期限")}
              />
            </label>
          </div>
          <div className="fields two">
            <label className="field">
              <span>Token 最大份数 *</span>
               <input type="number" value={cap} onChange={(e) => { setCap(e.target.value); setMappingConfirmed(false); }} />
            </label>
          </div>
          <div className={`formula ${unitsPerToken !== null ? "ok" : "bad"}`}>
            <span>{type === "股权" ? "每 Token 对应股份" : type === "债权" ? "每 Token 对应债权本金" : "每 Token 对应收益参与比例"}</span>
            <b>
              {unitsPerToken === null ? "待填写" : `${unitsPerToken} ${type === "股权" ? "股" : type === "债权" ? "USDT" : "%"}`}
            </b>
            <Status value={unitsPerToken !== null ? "精确映射" : "尚未精确映射"} />
          </div>
          <label className="mapping-confirmation">
            <input type="checkbox" checked={mappingConfirmed} onChange={(e) => setMappingConfirmed(e.target.checked)} />
            <span>我已依据对应核心权益文件，核对本次权益数量/比例、Token 最大份数及每个 Token 对应的权益映射，确认准确无误。</span>
          </label>
          <label className="field file-upload-field">
            <span>{type === "债权" ? "投资者债权核心协议" : type === "股权" ? "投资者股权核心协议" : "收益参与核心协议"} *</span>
            <div className="mock-file-actions">
              <input type="file" accept=".pdf" onChange={(e) => chooseCoreFile(e.target.files)} />
            </div>
            <small>{files[0]?.name || "未选择；确认权益前文件须完成核验"}</small>
            {files[0] && <select aria-label="权益文件公开权限" value={files[0].visibility || "内部"} onChange={(e) => setFiles(current => current.map(file => ({ ...file, visibility: e.target.value as BusinessFile["visibility"] })))}><option>内部</option><option>公开</option><option>授权投资者</option></select>}
          </label>
          <div className="sticky-actions">
            <Button variant="secondary" onClick={close}>取消</Button>
            <Button onClick={save}>{existing ? "保存权益草稿修改" : "保存权益草稿"}</Button>
          </div>
        </>
      ) : (
        <Empty title="暂无可配置资产" text="现有资产均已有当前 Instrument。请先创建新 Asset。" />
      )}
    </div>
  );
}

function CreateOffering({
  state,
  setState,
  close,
  toast,
  existing,
  preferredAssetId,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  toast: (s: string) => void;
  existing?: Offering;
  preferredAssetId?: string;
}) {
  const ready = state.instruments.filter(
    (i) =>
      (["Ready", "Active"].includes(i.status) || i.id === existing?.instrumentId) &&
      state.assets.find((asset) => asset.id === i.assetId)?.status === "Ready",
  );
  const [instrumentId, setInstrumentId] = useState(existing?.instrumentId || ready.find((item) => item.assetId === preferredAssetId)?.id || ready[0]?.id || "");
  const [newOfferingId] = useState(() => nextNumericId("OFF", state.offerings, 3000));
  const ins = ready.find((i) => i.id === instrumentId);
  const isDirectEquity = state.assets.some(asset => asset.id === ins?.assetId && asset.subtype === DIRECT_EQUITY_SUBTYPE && asset.details?.equityMode === "直接持股");
  const capital = ins ? equityCapital(state, ins.assetId, state.sandboxClock) : undefined;
  const sharesPerToken = ins ? ins.totalRights / ins.tokenCap : 0;
  const [equityTransaction, setEquityTransaction] = useState<EquityTransaction>(existing?.equity?.transaction || "new_issue");
  const [authorizedShares, setAuthorizedShares] = useState(String(existing?.equity?.authorizedShares || ""));
  const [sellerName, setSellerName] = useState(existing?.equity?.seller?.name || "");
  const [sellerIdentityRef, setSellerIdentityRef] = useState(existing?.equity?.seller?.identityRef || "");
  const [sellerVerifiedShares, setSellerVerifiedShares] = useState(String(existing?.equity?.seller?.verifiedShares || ""));
  const [sellerTransferableShares, setSellerTransferableShares] = useState(String(existing?.equity?.seller?.transferableShares || ""));
  const [sellerCheckedAt, setSellerCheckedAt] = useState(existing?.equity?.seller?.checkedAt || "");
  const [sellerSourceRef, setSellerSourceRef] = useState(existing?.equity?.seller?.sourceRef || "");
  const [name, setName] = useState(existing?.name || "");
  const [tokens, setTokens] = useState(existing?.tokens === undefined ? "" : String(existing.tokens));
  const [price, setPrice] = useState(existing?.price === undefined ? "" : String(existing.price));
  const [summary, setSummary] = useState(existing?.summary || "");
  const [riskDisclosure, setRiskDisclosure] = useState(existing?.riskDisclosure || "");
  const [minimum, setMinimum] = useState(existing?.minimum === undefined ? "" : String(existing.minimum));
  const [start, setStart] = useState(existing?.start || "");
  const [end, setEnd] = useState(existing?.end || "");
  const [disclosureFiles, setDisclosureFiles] = useState<BusinessFile[]>(
    existing?.disclosureFiles?.map((file) => ({ ...file })) || [],
  );
  const addEquityFile = (category: string, file: File | undefined) => {
    if (!file) return;
    setDisclosureFiles(current => [...current.filter(row => row.category !== category), { id: `FILE-${crypto.randomUUID()}`, name: file.name, category, status: "待扫描", version: 1, visibility: "内部" }]);
  };
  const previousExpected = existing?.returnDisclosure && existing.returnDisclosure.kind !== "未提供" ? existing.returnDisclosure : undefined;
  const initialCalculationNotes = previousExpected?.calculationNotes || [previousExpected?.assumptions && `收益及估值假设：${previousExpected.assumptions}`, previousExpected?.feesAndTaxes && `费用及税费处理：${previousExpected.feesAndTaxes}`].filter(Boolean).join("\n");
  const [returnMode, setReturnMode] = useState<"未提供" | "单值" | "区间">(!previousExpected ? "未提供" : previousExpected.maxPercent === undefined ? "单值" : "区间");
   const [calculationPrice, setCalculationPrice] = useState(previousExpected?.priceAtCalculation === undefined ? "" : String(previousExpected.priceAtCalculation));
   const [expectedMin, setExpectedMin] = useState(String(previousExpected?.minPercent ?? ""));
   const [expectedMax, setExpectedMax] = useState(String(previousExpected?.maxPercent ?? ""));
  const [expectedDate, setExpectedDate] = useState(previousExpected?.calculatedAt || "");
  const [expectedPeriod, setExpectedPeriod] = useState(previousExpected?.period || "");
  const [incomeBasis, setIncomeBasis] = useState<"净收益" | "毛收益">(previousExpected?.incomeBasis || "净收益");
  const [appreciation, setAppreciation] = useState(previousExpected?.kind === "发行方预期年化回报率" || previousExpected?.includesAppreciation || false);
  const [calculationNotes, setCalculationNotes] = useState(initialCalculationNotes);
  const [evidence, setEvidence] = useState(previousExpected?.evidence || "");
  const returnDisclosure: ReturnDisclosure = returnMode === "未提供" ? { kind: "未提供" } : {
    kind: appreciation ? "发行方预期年化回报率" : "发行方预期年化收益率",
    minPercent: expectedMin.trim() === "" ? Number.NaN : Number(expectedMin),
    maxPercent: returnMode === "区间" ? expectedMax.trim() === "" ? Number.NaN : Number(expectedMax) : undefined,
    priceAtCalculation: Number(calculationPrice), calculatedAt: expectedDate, period: expectedPeriod,
    incomeBasis, includesAppreciation: appreciation, calculationNotes, assumptions: "", feesAndTaxes: "", evidence, risks: riskDisclosure,
  };
  const defaultVerifiedWalletId = state.wallets.find(w => w.isDefault && w.status === "已验证")?.id || state.wallets.find(w => w.status === "已验证")?.id || "";
  const [walletId, setWalletId] = useState(existing?.walletId || defaultVerifiedWalletId);
  const equityTerms: EquityTerms | undefined = isDirectEquity ? {
    transaction: equityTransaction,
    authorizedShares: Number(authorizedShares),
    capitalVersion: capital?.version || 0,
    seller: equityTransaction === "existing_share_transfer" ? { name: sellerName, identityRef: sellerIdentityRef, verifiedShares: Number(sellerVerifiedShares), transferableShares: Number(sellerTransferableShares), checkedAt: sellerCheckedAt, sourceRef: sellerSourceRef } : undefined,
  } : undefined;
  const plannedShares = Number(tokens) * sharesPerToken;
  useEffect(() => {
    if (!demoHostEnabled() || existing) return;
    const fillDemo = () => {
      if (!ins) return toast('请先准备 Ready 的权益结构');
      if (isDirectEquity) {
        const old = equityTransaction === "existing_share_transfer";
        setName(old ? '普通股老股转让演示' : '普通股新股增发演示');
        setTokens('100000'); setPrice('10'); setMinimum('10'); setAuthorizedShares('100000');
        setSummary(old ? '单一股东转让已持有普通股；认购款自动进入企业固定钱包，线下对价由企业处理。' : '发行企业新增普通股；股息按有效决议分配。');
        setRiskDisclosure('普通股可能亏损，股息不保证；转让受章程和适用规则限制。');
        setStart(state.sandboxClock); setEnd('2027-02-28');
        setWalletId(state.wallets.find(wallet => wallet.isDefault && wallet.status === '已验证')?.id || '');
        if (old) { setSellerName('演示出售股东'); setSellerIdentityRef('演示身份依据'); setSellerVerifiedShares('400000'); setSellerTransferableShares('100000'); setSellerCheckedAt(state.sandboxClock); setSellerSourceRef('演示持股证明'); }
        const categories = ['发行披露', ...(old ? ['出售方持股证明', '转让授权', '股份转让协议'] : ['增发决议及授权', '股份认购协议'])];
        setDisclosureFiles(categories.map((category, index) => ({ id: `DEMO-EQUITY-${newOfferingId}-${index}`, name: `演示${category}.pdf`, category, status: '可引用', version: 1, visibility: category === '发行披露' ? '公开' : '内部' })));
        toast('已填充当前股权发行方案；请在正式表单核对并保存');
        return;
      }
      setName('北京朝阳住宅租金收益首期');
      setTokens('500');
      setPrice('100');
      setMinimum('100');
      setSummary('参与演示住宅项目实际租金净收益分配；以已披露的权益条款及每期实收记录为依据。');
      setRiskDisclosure('租金可能波动或中断，净收益及本金均不保证；权属、运营和流动性存在风险。');
      setStart('2026-12-07');
      setEnd('2027-02-28');
      setWalletId(state.wallets.find(wallet => wallet.isDefault && wallet.status === '已验证')?.id || '');
      setDisclosureFiles([{ id: `DEMO-DISCLOSURE-${newOfferingId}`, name: '演示发行风险披露.pdf',
        category: '发行披露', status: '可引用', version: 1, visibility: '公开' }]);
      toast('已填充发行方案；请核对后保存草稿');
    };
    window.addEventListener('rwa-demo-fill-offering', fillDemo);
    return () => window.removeEventListener('rwa-demo-fill-offering', fillDemo);
  }, [existing, ins, isDirectEquity, equityTransaction, newOfferingId, state.wallets, state.sandboxClock, toast]);
  const remaining = ins ? ins.tokenCap - ins.used : 0;
  const dirty =
    name !== (existing?.name || "") ||
    tokens !== (existing?.tokens === undefined ? "" : String(existing.tokens)) ||
    price !== (existing?.price === undefined ? "" : String(existing.price)) ||
    summary !== (existing?.summary || "") ||
    riskDisclosure !== (existing?.riskDisclosure || "") ||
    minimum !== (existing?.minimum === undefined ? "" : String(existing.minimum)) ||
    start !== (existing?.start || "") ||
    end !== (existing?.end || "") ||
    walletId !== (existing?.walletId || defaultVerifiedWalletId) ||
    JSON.stringify(equityTerms) !== JSON.stringify(existing?.equity) ||
    JSON.stringify(disclosureFiles) !== JSON.stringify(existing?.disclosureFiles || []) ||
    returnMode !== (!previousExpected ? "未提供" : previousExpected.maxPercent === undefined ? "单值" : "区间") ||
    (returnMode !== "未提供" && (
      expectedMin !== String(previousExpected?.minPercent ?? "") ||
      (returnMode === "区间" && expectedMax !== String(previousExpected?.maxPercent ?? "")) ||
      calculationPrice !== (previousExpected?.priceAtCalculation === undefined ? "" : String(previousExpected.priceAtCalculation)) ||
      expectedDate !== (previousExpected?.calculatedAt || "") || expectedPeriod !== (previousExpected?.period || "") ||
      incomeBasis !== (previousExpected?.incomeBasis || "净收益") ||
      appreciation !== (previousExpected?.kind === "发行方预期年化回报率" || previousExpected?.includesAppreciation || false) ||
      calculationNotes !== initialCalculationNotes || evidence !== (previousExpected?.evidence || "")
    ));
  const safeClose = () => {
    if (dirty && !confirm("存在未保存的发行方案修改，确认放弃并返回？")) return;
    close();
  };
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const save = () => {
    if (existing && (existing.confirmed || existing.status !== "草稿"))
      return toast("只有未确认的 Offering 草稿可以编辑；历史发行及容量引用不能覆盖");
    if (returnMode !== "未提供" && (expectedMin.trim() === "" || !Number.isFinite(Number(expectedMin)))) return toast("请填写有效的预期年化数值；0% 与未提供不同");
    if (returnMode === "区间" && (expectedMax.trim() === "" || !Number.isFinite(Number(expectedMax)) || Number(expectedMax) < Number(expectedMin))) return toast("请填写不低于下限的有效年化上限");
    if (returnMode !== "未提供" && appreciation && ins?.type !== "股权") return toast("当前权益不包含资本增值权利，不能按总回报率披露");
    if (!ins || !name || !walletId || !summary) return toast("请完成发行名称、摘要和收款钱包");
    if (!state.wallets.some(w => w.id === walletId && w.status === "已验证")) return toast("请选择当前已验证的企业收款钱包");
    const amountIssue = minimumSubscriptionIssue(price, minimum, tokens);
    if (amountIssue) return toast(amountIssue);
    if (!start || !end || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || new Date(start) >= new Date(end)) return toast("请填写有效的认购开始与结束日期，且结束晚于开始");
    if (Number(tokens) > remaining)
      return toast(`发行份数超过剩余授权容量 ${remaining.toLocaleString()}`);
    const o: Offering = {
      id: existing?.id || "",
      assetId: existing?.assetId || ins.assetId,
      instrumentId: existing?.instrumentId || ins.id,
      name,
      round: existing?.round || "",
      tokens: Number(tokens),
      price: Number(price),
      start,
      end,
      status: existing?.status || "草稿",
      walletId,
      summary,
      riskDisclosure,
      minimum: Number(minimum),
      equity: equityTerms,
       disclosureFiles: isDirectEquity ? equityDisclosureFilesForTransaction(disclosureFiles, equityTransaction) : disclosureFiles,
      disclosureSchemaVersion: 2,
      returnDisclosure,
      confirmed: false,
      contractStatus: "未申请",
      projectId: existing?.projectId,
      assetVersion: existing?.assetVersion || state.assets.find((asset) => asset.id === ins.assetId)?.version || 1,
      instrumentVersion: existing?.instrumentVersion || ins.version,
      revision: existing?.revision || 1,
    };
    setState((s) => {
      if (!existing && s.offerings.some((item) => item.id === newOfferingId)) {
        queueMicrotask(() => { toast("同一创建请求已保存，未重复创建 Offering"); close(); });
        return s;
      }
      const latestInstrument = s.instruments.find((item) => item.id === ins.id);
      const latestAsset = s.assets.find((item) => item.id === ins.assetId);
      const current = existing && s.offerings.find((item) => item.id === existing.id);
      if (!latestInstrument || !latestAsset || !["Ready", "Active"].includes(latestInstrument.status) || latestAsset.status !== "Ready" || !s.wallets.some(w => w.id === walletId && w.status === "已验证") || Number(tokens) > latestInstrument.tokenCap - latestInstrument.used ||
          (existing && (!current || current.confirmed || current.revision !== (existing.revision || 1)))) {
        queueMicrotask(() => toast("草稿已变化或剩余容量不足，请刷新后重试"));
        return s;
      }
      const previousRounds = s.offerings.filter((item) => item.assetId === ins.assetId && item.instrumentId === ins.id)
        .map((item) => Number(/^第 (\d+) 期$/.exec(item.round)?.[1] || 0));
      const saved: Offering = {
        ...o,
        id: existing?.id || newOfferingId,
        round: existing?.round || `第 ${Math.max(0, ...previousRounds) + 1} 期`,
        assetVersion: latestAsset.version || 1,
        instrumentVersion: latestInstrument.version,
        projectId: existing?.instrumentVersion && existing.instrumentVersion !== latestInstrument.version ? undefined : existing?.projectId,
        revision: existing ? (existing.revision || 1) + 1 : 1,
      };
      const next = ensureProjects({
        ...s,
        offerings: existing
          ? s.offerings.map((item) => item.id === existing.id ? saved : item)
          : [saved, ...s.offerings],
        activities: [newActivity("资产与发行", saved.id, existing ? "编辑 Offering 草稿" : "创建 Offering 草稿"), ...s.activities],
      });
      queueMicrotask(() => { toast(existing ? "Offering 草稿已保存；Project 与版本引用保持不变" : "Offering 草稿已创建并自动关联 Project；尚未预留容量"); close(); });
      return next;
    });
  };
  return (
    <div className="create-form offering-create-form">
      <div className="form-section-title"><b>基础信息</b><small>选择已就绪权益结构，填写本期名称与投资者摘要</small></div>
      <label className="field">
        <span>关联权益结构 *</span>
        <select
          value={instrumentId}
          onChange={(e) => setInstrumentId(e.target.value)}
          disabled={Boolean(existing)}
        >
          {ready.map((i) => (
            <option value={i.id} key={i.id}>
              {state.assets.find(asset => asset.id === i.assetId)?.name || "资产待核对"} · {i.name} · 剩余 {(i.tokenCap - i.used).toLocaleString()} Token
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>发行名称 *</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例如：滨江物业收益权第三期"
        />
      </label>
      <label className="field">
        <span>项目简介 *</span>
        <textarea
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="介绍项目、本期投资权益和收益来源"
        />
      </label>
      {isDirectEquity && <>
        <div className="form-section-title"><b>普通股交易方式</b><small>本期只选择一种股份来源；投资者有效登记后直接持股</small></div>
        <label className="field"><span>股份来源 *</span><select value={equityTransaction} onChange={e => setEquityTransaction(e.target.value as EquityTransaction)}><option value="new_issue">企业新股增发</option><option value="existing_share_transfer">单一股东老股转让</option></select></label>
        <div className="fields two">
          <label className="field"><span>发行企业</span><input value={state.company?.name || "待核对"} readOnly /></label>
          <label className="field"><span>交易前已发行总股数</span><input value={capital?.issued ?? "待核对"} readOnly /></label>
          <label className="field"><span>本次授权可{equityTransaction === "new_issue" ? "增发" : "转让"}股数 *</span><input type="number" min="1" step="1" value={authorizedShares} onChange={e => setAuthorizedShares(e.target.value)} /></label>
        </div>
        {equityTransaction === "existing_share_transfer" && <>
          <div className="info-note"><ShieldCheck size={17} /><p>仅核对本次单一出售方与股份来源。认购款经本期支付合约托管，有效登记并交付后自动转入固定企业钱包；企业向原股东支付线下对价由企业自行处理。</p></div>
          <div className="fields two">
            <label className="field"><span>出售股东法定名称 *</span><input value={sellerName} onChange={e => setSellerName(e.target.value)} /></label>
            <label className="field"><span>必要身份依据 *</span><input value={sellerIdentityRef} onChange={e => setSellerIdentityRef(e.target.value)} /></label>
            <label className="field"><span>已核持有股数 *</span><input type="number" min="1" step="1" value={sellerVerifiedShares} onChange={e => setSellerVerifiedShares(e.target.value)} /></label>
            <label className="field"><span>可转让授权股数 *</span><input type="number" min="1" step="1" value={sellerTransferableShares} onChange={e => setSellerTransferableShares(e.target.value)} /></label>
            <label className="field"><span>出售方持股核对日 *</span><input type="date" value={sellerCheckedAt} onChange={e => setSellerCheckedAt(e.target.value)} /></label>
            <label className="field"><span>股份来源依据 *</span><input value={sellerSourceRef} onChange={e => setSellerSourceRef(e.target.value)} /></label>
          </div>
        </>}
        {(equityTransaction === "new_issue" ? ["增发决议及授权", "股份认购协议"] : ["出售方持股证明", "转让授权", "股份转让协议"]).map(category => <label className="field file-upload-field" key={category}><span>{category} *</span><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => addEquityFile(category, e.target.files?.[0])} /><small>{disclosureFiles.find(file => file.category === category)?.name || "未选择；确认前须可引用"}</small></label>)}
        <div className="info-note"><ShieldCheck size={17} /><p>按本期全部完成登记估算：计划 {Number.isFinite(plannedShares) ? plannedShares.toLocaleString() : "待核对"} 股；总股本 {capital ? (equityTransaction === "new_issue" ? capital.issued + plannedShares : capital.issued).toLocaleString() : "待核对"} 股；实际股本仅随有效登记更新。</p></div>
      </>}
      <div className="form-section-title"><b>发行与认购设置</b><small>按 USDT 金额填写；最低认购额须对应整数份 Token</small></div>
      <div className="fields two">
        <label className="field">
          <span>发行 Token 数量 *</span>
          <input type="number" value={tokens} onChange={(e) => setTokens(e.target.value)} />
          <small>可用授权容量 {remaining.toLocaleString()}</small>
        </label>
        <label className="field">
          <span>每 Token 价格（USDT）*</span>
          <input type="number" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
      </div>
      <div className="target">
        <span>{isDirectEquity && equityTransaction === "existing_share_transfer" ? "计划转让总额" : "计划募资目标"}</span>
        <strong>{Number.isSafeInteger(Number(tokens)) && Number(tokens) > 0 && amountCents(price) && BigInt(amountCents(price)!) * BigInt(tokens) <= BigInt(Number.MAX_SAFE_INTEGER) ? formatU(Number(tokens) * Number(price)) : "待填写有效数量和单价"}</strong>
      </div>
      <label className="field">
        <span>单笔最低认购金额（USDT）*</span>
        <input type="number" min="0.01" step="0.01" value={minimum} onChange={(e) => setMinimum(e.target.value)} />
        <small>
          {exactMinimumTokens(price, minimum) === null ? "最低认购额须为单价的整数倍" : `对应最少 ${exactMinimumTokens(price, minimum)} Token`}
        </small>
      </label>
      <label className="field">
        <span>企业收款钱包 *</span>
        <select value={walletId} onChange={(e) => setWalletId(e.target.value)}>
          <option value="">请选择有效钱包</option>
          {state.wallets
            .filter((w) => w.status === "已验证")
            .map((w) => (
              <option value={w.id} key={w.id}>
                {w.name} · {w.address.slice(0, 8)}…
              </option>
            ))}
        </select>
      </label>
      <div className="fields two">
        <label className="field">
          <span>认购开始时间 *</span>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="field">
          <span>认购结束时间 *</span>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      <div className="form-section-title"><b>投资回报披露</b><small>合同债息取自确定权益版本；预期回报不参与实际收益计算</small></div>
      {ins?.type === "债权" && <div className="info-note"><CircleDollarSign size={17} /><p>投资者合同固定年利率：{String(ins.terms?.annualRate || "待核实")}% · 非保证兑付。底层资产利率不自动转为投资者利率。</p></div>}
      <label className="field"><span>发行方预期年化回报</span><select value={returnMode} onChange={(e) => setReturnMode(e.target.value as "未提供" | "单值" | "区间")}><option>未提供</option><option>单值</option><option>区间</option></select></label>
      {returnMode !== "未提供" && <>
        <p className="body-copy">{appreciation ? "发行方预期年化总回报率（含资本增值）" : "发行方预期年化收益率（不含资本增值）"} · 非承诺；0% 需明确填写；区间下限不构成最低收益保证。</p>
        <div className="fields two"><label className="field"><span>{returnMode === "单值" ? "年化数值（%）*" : "年化下限（%）*"}</span><input type="number" value={expectedMin} onChange={(e) => setExpectedMin(e.target.value)} /></label>{returnMode === "区间" && <label className="field"><span>年化上限（%）*</span><input type="number" value={expectedMax} onChange={(e) => setExpectedMax(e.target.value)} /></label>}</div>
        <div className="fields two"><label className="field"><span>收益测算日期 *</span><input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} /></label><label className="field"><span>收益预测期间 *</span><input value={expectedPeriod} onChange={(e) => setExpectedPeriod(e.target.value)} /></label></div>
        <div className="fields two"><label className="field"><span>收益口径 *</span><select value={incomeBasis} onChange={(e) => setIncomeBasis(e.target.value as "净收益" | "毛收益")}><option>净收益</option><option>毛收益</option></select></label><label className="field"><span>是否包含资本增值</span><select value={String(appreciation)} disabled={ins?.type !== "股权"} onChange={(e) => setAppreciation(e.target.value === "true")}><option value="false">不包含</option><option value="true">包含（须有权益与测算依据）</option></select></label></div>
        <label className="field"><span>收益测算说明 *</span><textarea rows={5} value={calculationNotes} onChange={(e) => setCalculationNotes(e.target.value)} placeholder="说明收益及估值假设、费用和税费处理、测算依据；涉及资本增值时说明对应权益和退出假设" /></label>
        <label className="field"><span>依据文件引用 *</span><textarea rows={2} value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="填写已核验文件名称和版本，便于追溯" /></label>
        <p className="body-copy">主要投资风险取自下方风险披露，确认发行时与测算依据一同定版。</p>
        <p className="body-copy">测算依据价格 {calculationPrice || "待核对"} USDT；当前发行价格 {price || "待填"} USDT。草稿中的预期回报不构成实际应付收益。</p>
        {Number(calculationPrice) !== Number(price) && <Button variant="secondary" onClick={() => setCalculationPrice(price)}>已重新核对测算依据与当前价格</Button>}
      </>}
      <div className="form-section-title"><b>风险披露</b><small>主要投资风险只填写一次，并附一份公开且可引用的定版 PDF</small></div>
      <label className="field"><span>主要投资风险 *</span><textarea rows={3} value={riskDisclosure} onChange={(e) => setRiskDisclosure(e.target.value)} placeholder="说明本期最相关的风险与可能损失，不承诺收益" /></label>
      <label className="field file-upload-field">
        <span>风险披露文件（PDF）*</span>
        <div className="mock-file-actions">
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file)
                setDisclosureFiles(current => [...current.filter(row => row.category !== "发行披露"),
                  {
                    id: `FILE-${Date.now()}`,
                    name: file.name,
                    category: "发行披露",
                    status: "待扫描",
                    version: 1,
                    visibility: "内部",
                  },
                ]);
            }}
          />
        </div>
        <small>{disclosureFiles.find(file => file.category === "发行披露")?.name || "未选择；草稿可保存，确认发行前必须可引用"}</small>
        {disclosureFiles.some(file => file.category === "发行披露") && <select aria-label="发行文件公开权限" value={disclosureFiles.find(file => file.category === "发行披露")?.visibility || "内部"} onChange={(e) => setDisclosureFiles(current => current.map(file => file.category === "发行披露" ? { ...file, visibility: e.target.value as BusinessFile["visibility"] } : file))}><option>内部</option><option>公开</option><option>授权投资者</option></select>}
      </label>
      <div className="info-note">
        <ShieldCheck size={17} />
        <p>
          {existing
            ? `本期关联资产 ${existing.assetId} 与权益 ${existing.instrumentId}；编辑草稿不会改动已确认版本或历史订单。`
            : "保存后仍是草稿；最终确认时将固定资产、权益、发行条款和企业收款钱包快照。"}
        </p>
      </div>
      <div className="sticky-actions">
        <Button variant="ghost" onClick={safeClose}>
          取消
        </Button>
        <Button onClick={save}>{existing ? "保存修改" : "保存 Offering 草稿"}</Button>
      </div>
    </div>
  );
}

function CreateWallet({
  setState,
  close,
  toast,
}: {
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  toast: (s: string) => void;
}) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const safeClose = () => {
    if ((name || address) && !confirm("存在未保存的钱包信息，确认放弃？")) return;
    close();
  };
  const save = () => {
    if (!name || !/^0x[a-fA-F0-9]{40}$/.test(address))
      return toast("请填写名称和有效的 0x 钱包地址");
    setState((s) => {
      const id = `WAL-${s.wallets.length + 1}`;
      return {
        ...s,
        wallets: [
          ...s.wallets,
          {
            id,
            name,
            type: "自有钱包",
            address,
            network: "OP Mainnet",
            status: "待验证",
            isDefault: s.wallets.length === 0,
          },
        ],
        activities: [newActivity("企业管理", id, "绑定自有钱包", "待验证"), ...s.activities],
      };
    });
    toast("钱包已添加，当前待验证");
    close();
  };
  return (
    <div className="create-form">
      <div className="info-note">
        <LockKeyhole size={17} />
        <p>钱包验证服务暂未开放。请勿提供私钥或助记词，地址须取得验证结果后方可使用。</p>
      </div>
      <label className="field">
        <span>钱包名称 *</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例如：募集资金备用钱包"
        />
      </label>
      <label className="field">
        <span>钱包地址 *</span>
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x…" />
      </label>
      <label className="field">
        <span>网络</span>
        <select>
          <option>OP Mainnet</option>
        </select>
      </label>
      <div className="sticky-actions">
        <Button variant="ghost" onClick={safeClose}>
          取消
        </Button>
        <Button onClick={save}>添加钱包并等待验证</Button>
      </div>
    </div>
  );
}

function CreateRentReport({ state, setState, close, toast }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; close: () => void; toast: (message: string) => void;
}) {
  const offerings = state.offerings.filter(offering => offering.publicationStatus === "Sandbox 已发布" && state.instruments.find(row => row.id === offering.instrumentId)?.type === "收益参与权");
  const [offeringId, setOfferingId] = useState(offerings[0]?.id || "");
  const asset = state.assets.find(row => row.id === offerings.find(offering => offering.id === offeringId)?.assetId);
  const legacyCurrency = String(asset?.details?.netRentCurrency || asset?.details?.monthlyRentCurrency || "");
  const [period, setPeriod] = useState("2026-12");
  const [recordDate, setRecordDate] = useState("2026-12-31");
  const [sourceAmount, setSourceAmount] = useState("");
  const [deductions, setDeductions] = useState("0");
  const [proofFile, setProofFile] = useState<BusinessFile>();
  const net = Number(sourceAmount) - Number(deductions);
  const save = () => {
    if (!proofFile) return toast("请上传实际租金收入证明 PDF");
    const input = { offeringId, period, recordDate, sourceAmount: Number(sourceAmount), sourceCurrency: "USDT", deductionsU: Number(deductions), proofFile, at: new Date().toISOString() };
    const preview = createRentReport(state, input);
    if (preview.error) return toast(preview.error);
    setState(current => createRentReport(current, input).state);
    toast("住宅租金已上报；证明文件核验后可确认上报");
    close();
  };
  return <div className="create-form">
    <label className="field"><span>住宅 Offering *</span><select value={offeringId} onChange={event => setOfferingId(event.target.value)}>{offerings.map(offering => <option key={offering.id} value={offering.id}>{offering.name} · {offering.id}</option>)}</select></label>
    {!offerings.length && <div className="banner warning">请先完成住宅 Offering 发布。</div>}
    <div className="fields two"><label className="field"><span>收益周期 *</span><input value={period} onChange={event => setPeriod(event.target.value)} placeholder="YYYY-MM" /></label><label className="field"><span>Record Date *</span><input type="date" value={recordDate} onChange={event => setRecordDate(event.target.value)} /></label></div>
    {legacyCurrency && legacyCurrency !== "USDT" && <div className="banner warning">关联资产含历史 {legacyCurrency} 金额，当前不支持换算为 USDT 上报；请保留原值并核对有效 USDT 依据。</div>}
    <div className="fields two"><label className="field"><span>本期实际净租金（USDT）*</span><input type="number" min="0" value={sourceAmount} onChange={event => setSourceAmount(event.target.value)} /></label><label className="field"><span>费用／扣除（USDT）</span><input type="number" min="0" value={deductions} onChange={event => setDeductions(event.target.value)} /></label></div>
    <p className="body-copy">请依据实际收款证明填写 USDT 金额；资产披露的净租金不自动作为本期应付金额。</p>
    <label className="field"><span>已有收益证明引用</span><select value={proofFile?.id || ""} onChange={event => setProofFile(state.mockEvidenceFiles.find(file => file.id === event.target.value))}><option value="">不引用已有证明；选择 PDF 文件</option>{state.mockEvidenceFiles.map(file => <option key={file.id} value={file.id}>{file.name} · {file.status}</option>)}</select><small>请核对证明文件与实际收款依据；资料记录不等于收款凭证。</small></label>
    <label className="field"><span>实际租金收入证明 PDF *</span><input type="file" accept=".pdf" onChange={event => { const file = event.target.files?.[0]; if (file) setProofFile({ id: `FILE-${Date.now()}`, name: file.name, category: "收益依据", status: demoHostEnabled() ? "可引用" : "待扫描", version: 1 }); }} /><small>{proofFile?.name || "未选择文件"} · {demoHostEnabled() ? '演示文件自动核验' : '文件须完成核验'}</small></label>
    <div className="target"><span>本期可分配净额</span><strong>{Number.isFinite(net) && net > 0 ? formatU(net) : "—"}</strong></div>
    <Button onClick={save} disabled={!!legacyCurrency && legacyCurrency !== "USDT"}>保存租金上报</Button>
  </div>;
}

function EquityAnnouncementForm({ state, setState, close, toast, assetOrDraftId }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; close: () => void;
  toast: (message: string) => void; assetOrDraftId?: string;
}) {
  const existing = state.equityAnnouncements.find(row => row.id === assetOrDraftId);
  const assets = state.assets.filter(row => row.subtype === DIRECT_EQUITY_SUBTYPE);
  const [assetId, setAssetId] = useState(existing?.assetId || assetOrDraftId || assets[0]?.id || '');
  const [type, setType] = useState<EquityAnnouncementType>(existing?.type || '经营/财务信息');
  const [title, setTitle] = useState(existing?.title || '');
  const [body, setBody] = useState(existing?.body || '');
  const [audience, setAudience] = useState<'public'|'registered'>(existing?.audience || 'registered');
  const [meetingAt, setMeetingAt] = useState(existing?.meetingAt || '');
  const [meetingTimezone, setMeetingTimezone] = useState(existing?.meetingTimezone || 'Asia/Shanghai');
  const [meetingAccess, setMeetingAccess] = useState(existing?.meetingAccess || '');
  const [agenda, setAgenda] = useState(existing?.agenda || '');
  const [votingGuidance, setVotingGuidance] = useState(existing?.votingGuidance || '');
  const [attachment, setAttachment] = useState<BusinessFile|undefined>(existing?.attachment);
  const [draftId, setDraftId] = useState(existing?.id || '');
  const [preview, setPreview] = useState(false);
  const save = () => {
    const input = { id: draftId || undefined, assetId, type, title, body, audience, meetingAt, meetingTimezone, meetingAccess, agenda, votingGuidance, attachment };
    const result = saveEquityAnnouncement(state, input);
    if (!result.changed) return toast(result.error || '草稿无法保存');
    setState(result.state);
    setDraftId(result.announcement!.id);
    setPreview(true);
    toast('公告草稿已保存，请核对受众及内容后发布');
  };
  const publish = () => {
    const saved = state.equityAnnouncements.find(row=>row.id===draftId);
    if (!saved || JSON.stringify({assetId,type,title:title.trim(),body:body.trim(),audience,meetingAt,meetingTimezone,meetingAccess,agenda,votingGuidance,attachment})
      !== JSON.stringify({assetId:saved.assetId,type:saved.type,title:saved.title,body:saved.body,audience:saved.audience,meetingAt:saved.meetingAt||'',meetingTimezone:saved.meetingTimezone||'',meetingAccess:saved.meetingAccess||'',agenda:saved.agenda||'',votingGuidance:saved.votingGuidance||'',attachment:saved.attachment}))
      return toast('公告内容已变动，请重新保存草稿并预览');
    const result = publishEquityAnnouncement(state, draftId, new Date().toISOString());
    if (!result.changed) return toast(result.error || '公告无法发布');
    setState(result.state);
    toast('公告已发布，V/M 投资者按各自权限查看');
    close();
  };
  return <div className="create-form">
    <p className="body-copy">公告以当前企业为主体发布。股东会议和表决在平台外进行；已读不构成法定送达。</p>
    <label className="field"><span>普通股资产 *</span><select value={assetId} onChange={event=>setAssetId(event.target.value)}>{assets.map(asset=><option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label>
    <label className="field"><span>公告类型 *</span><select value={type} onChange={event=>setType(event.target.value as EquityAnnouncementType)}>{(['经营/财务信息','股东会议通知','会议决议','股息公告','重大事项/退出安排'] as EquityAnnouncementType[]).map(value=><option key={value}>{value}</option>)}</select></label>
    <label className="field"><span>受众 *</span><select value={audience} onChange={event=>setAudience(event.target.value as 'public'|'registered')}><option value="registered">本企业已登记股东</option><option value="public">公开</option></select></label>
    <label className="field"><span>标题 *</span><input value={title} onChange={event=>setTitle(event.target.value)} /></label>
    <label className="field"><span>正文 *</span><textarea value={body} onChange={event=>setBody(event.target.value)} /></label>
    {type==='股东会议通知'&&<><label className="field"><span>会议时间 *</span><input type="datetime-local" value={meetingAt} onChange={event=>setMeetingAt(event.target.value)} /></label><label className="field"><span>时区 *</span><input value={meetingTimezone} onChange={event=>setMeetingTimezone(event.target.value)} /></label><label className="field"><span>地点或外部会议方式 *</span><input value={meetingAccess} onChange={event=>setMeetingAccess(event.target.value)} /></label><label className="field"><span>议案摘要 *</span><textarea value={agenda} onChange={event=>setAgenda(event.target.value)} /></label><label className="field"><span>外部投票方式、资格与截止 *</span><textarea value={votingGuidance} onChange={event=>setVotingGuidance(event.target.value)} /></label></>}
    <label className="field file-upload-field"><span>关联附件{['会议决议','股息公告'].includes(type)?' *':''}</span><input type="file" accept=".pdf" onChange={event=>{const file=event.target.files?.[0];if(file)setAttachment({id:`EQ-ANN-FILE-${crypto.randomUUID()}`,name:file.name,category:'公告依据',status:demoHostEnabled()?'可引用':'待扫描',version:1,visibility:audience==='public'?'公开':'授权投资者'});}} /><small>{attachment?.name||'可选；决议及股息公告必填'} · {attachment?.status||'未上传'}；文件原件须另行核验</small></label>
    <Button onClick={save}>保存草稿并预览</Button>
    {preview&&<div className="card p-5"><h3>发布确认</h3><p>受众：{audience==='registered'?'本企业已登记股东（V/M 各自渠道）':'公开可见'}</p><p>类型：{type}</p><h4>{title}</h4><p>{body}</p>{type==='股东会议通知'&&<p>会议 {meetingAt} {meetingTimezone} · {meetingAccess} · {agenda} · {votingGuidance}</p>}{attachment&&<p>附件：{attachment.name}（{attachment.status}）</p>}<Button onClick={publish}>确认发布</Button></div>}
  </div>;
}

function UpdateEquityCapital({ state, setState, close, toast, assetId }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; close: () => void;
  toast: (message: string) => void; assetId?: string;
}) {
  const asset = state.assets.find(row => row.id === assetId && row.subtype === DIRECT_EQUITY_SUBTYPE);
  const capital = assetId ? equityCapital(state, assetId, state.sandboxClock) : undefined;
  const [issuedShares, setIssuedShares] = useState("");
  const [checkedAt, setCheckedAt] = useState(state.sandboxClock);
  const [evidence, setEvidence] = useState<BusinessFile>();
  if (!asset || !capital) return <div className="banner warning">当前股本或名册证明不可核对，不能更新版本。</div>;
  const save = () => {
    if (!evidence) return toast("请提供更新后的股东名册及股本证明");
    const input = { issuedShares: Number(issuedShares), checkedAt, evidence };
    const result = recordExternalEquityCapital(state, asset.id, input);
    if (!result.changed) return toast(result.error || "无法更新股本版本");
    setState(current => recordExternalEquityCapital(current, asset.id, input).state);
    toast("股本新版本已记录；历史登记和股息快照未改写");
    close();
  };
  return <div className="create-form">
    <p className="body-copy">仅记录有新名册证明的外部股本变动。平台已登记股份由有效登记事件计算，历史版本保留。</p>
    <div className="detail-grid"><D label="当前已发行总股数" value={`${capital.issued.toLocaleString()} 股`} /><D label="RWA 已登记股份" value={`${capital.registered.toLocaleString()} 股`} /><D label="当前股本依据" value={`${capital.evidence.name} · v${capital.evidence.version || 1}`} /></div>
    <label className="field"><span>更新后已发行总股数 *</span><input type="number" min={1} step={1} value={issuedShares} onChange={event => setIssuedShares(event.target.value)} /></label>
    <label className="field"><span>股本更新有效日 *</span><input type="date" value={checkedAt} max={state.sandboxClock} onChange={event => setCheckedAt(event.target.value)} /></label>
    <label className="field file-upload-field"><span>更新后股东名册及股本证明（仅内部）*</span><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={event => {
      const file = event.target.files?.[0];
      if (file) setEvidence({ id: `EQ-CAP-${crypto.randomUUID()}`, name: file.name, category: "股东名册及股本证明",
        status: demoHostEnabled() ? "可引用" : "待扫描", version: (capital.evidence.version || 1) + 1, visibility: "内部" });
    }} /><small>{evidence?.name || "未选择文件"} · {evidence?.status || "待上传"}</small></label>
    <Button onClick={save}>保存股本新版本</Button>
  </div>;
}

function EquityOrderActions({ state, setState, orderId, toast }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>;
  orderId: string; toast: (message: string) => void;
}) {
  const order = state.orders.find(row => row.id === orderId);
  const [units, setUnits] = useState(() => String(order?.requested || ""));
  if (!order) return null;
  const joint = state.investors.find(row => row.id === order.investorId)?.requestKey?.startsWith('joint:');
  if (!joint) return null;
  const run = (label: string, action: (current: AppState) => { state: AppState; changed: boolean; error?: string }) => {
    setState(current => {
      const result = action(current);
      queueMicrotask(() => toast(result.error || (result.changed ? `${label}已记录` : `${label}已有记录，未重复执行`)));
      return result.state;
    });
  };
  const paymentMatched = order.payment === '最终匹配';
  const allocated = state.allocations.some(row => row.orderId === orderId);
  const registered = state.holders.some(row => row.orderId === orderId && row.registration === '登记有效');
  const delivered = state.tokens.some(row => row.orderId === orderId && row.operation === 'Mint / 交付');
  return <Section title="普通股 Sandbox 履约确认">
    <p className="body-copy">投资者仅提交认购和 Mock 付款；实际配售、登记与 Token 交付以本页 Issuer 记录为准。</p>
    <div className="control-row">
      <Button disabled={paymentMatched} onClick={() => run('Mock 付款确认', current => confirmJointEquityPayment(current, localStorage, orderId, new Date().toISOString()))}>确认 Mock 付款</Button>
      <label className="field"><span>实际配售份额（认购 {order.requested}）</span><input type="number" min={1} max={order.requested} step={1} value={units} onChange={event => setUnits(event.target.value)} disabled={allocated} /></label>
      <Button disabled={!paymentMatched || allocated || !Number.isSafeInteger(Number(units)) || Number(units) < 1 || Number(units) > order.requested}
        onClick={() => run('实际配售', current => allocateMockOrder(current, orderId, `${current.sandboxClock}T09:00:00+08:00`, Number(units)))}>确认实际配售</Button>
      <Button disabled={!allocated || registered} onClick={() => run('股东登记', current => registerMockHolder(current, orderId, `${current.sandboxClock}T12:00:00+08:00`))}>确认股东登记</Button>
      <Button disabled={!registered || delivered} onClick={() => run('Token 交付', current => deliverMockTokens(current, orderId, `${current.sandboxClock}T13:00:00+08:00`))}>确认 Token 交付</Button>
    </div>
  </Section>;
}

function CreateEquityDividend({ state, setState, close, toast, preferredAssetId }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; close: () => void;
  toast: (message: string) => void; preferredAssetId?: string;
}) {
  const assets = state.assets.filter(asset => asset.subtype === DIRECT_EQUITY_SUBTYPE);
  const [assetId, setAssetId] = useState(preferredAssetId || assets[0]?.id || "");
  const [eventKey, setEventKey] = useState("");
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState("");
  const [resolutionDate, setResolutionDate] = useState(state.sandboxClock);
  const [recordDate, setRecordDate] = useState(state.sandboxClock);
  const [paymentDate, setPaymentDate] = useState(state.sandboxClock);
  const [eligibleShares, setEligibleShares] = useState(0);
  const [approvedAmountUInput, setApprovedAmountUInput] = useState("");
  const [resolutionFile, setResolutionFile] = useState<BusinessFile | undefined>();
  const [deductionsU, setDeductionsU] = useState<Record<string, string>>({});
  const [draftId, setDraftId] = useState("");
  const loadDraft = (id: string) => {
    const draft = state.equityDividendDrafts.find(row => row.id === id);
    if (!draft) { setDraftId(""); setEventKey(""); setTitle(""); setPeriod(""); setResolutionFile(undefined); return; }
    setDraftId(draft.id); setAssetId(draft.assetId); setEventKey(draft.eventKey);
    setTitle(draft.title); setPeriod(draft.period); setResolutionDate(draft.resolutionDate);
    setRecordDate(draft.recordDate); setPaymentDate(draft.paymentDate);
    setEligibleShares(draft.eligibleShares);
    setApprovedAmountUInput(draft.approvedAmountU);
    setResolutionFile(draft.resolutionFile); setDeductionsU(draft.deductionsU || {});
  };
  const approvedAmountU = approvedAmountUInput;
  const legacyDraft = state.equityDividendDrafts.find(row => row.id === draftId && row.currency && row.currency !== "U" && row.currency !== "USDT");
  const capital = equityCapital(state, assetId, recordDate);
  let preview: ReturnType<typeof calculateEquityDividend> | undefined;
  let previewError = "";
  try {
    if (capital && approvedAmountU) {
      const deductions = Object.fromEntries(Object.entries(deductionsU).filter(([, value]) => value.trim()).map(([key, value]) => {
        if (!/^\d+(?:\.\d{1,6})?$/.test(value)) throw Error("扣项最多保留六位小数");
        return [key, BigInt(value.split(".")[0]) * 1000000n + BigInt((value.split(".")[1] || "").padEnd(6, "0"))];
      }));
      preview = calculateEquityDividend(state, assetId, recordDate, eligibleShares, approvedAmountU, deductions);
    }
  } catch (error) { previewError = String(error); }
  const save = () => {
    const input = { assetId, eventKey, title, period, resolutionDate, recordDate, paymentDate,
      eligibleShares, approvedAmountU, resolutionFile: resolutionFile!, deductionsU, at: new Date().toISOString(),
      currency: "USDT" };
    const result = createEquityDividend(state, input);
    if (!result.changed) return toast(result.error || "无法创建股息批次");
    setState(current => {
      const generated = createEquityDividend(current, input);
      return generated.changed && draftId
        ? deleteEquityDividendDraft(generated.state, draftId).state : generated.state;
    });
    toast("股息明细和登记日快照已固定，请确认分配批次");
    close();
  };
  const saveDraft = () => {
    const input = { assetId, eventKey, title, period, resolutionDate, recordDate, paymentDate,
      eligibleShares, approvedAmountU, resolutionFile: resolutionFile!, deductionsU, at: new Date().toISOString(),
      currency: "USDT" };
    const result = saveEquityDividendDraft(state, input, draftId || undefined);
    if (!result.changed) return toast(result.error || "草稿未保存");
    setState(current => saveEquityDividendDraft(current, input, draftId || undefined).state);
    toast("股息草稿已保存；登记日后再生成历史快照与明细");
    close();
  };
  const removeDraft = () => {
    if (!draftId) return;
    setState(current => deleteEquityDividendDraft(current, draftId).state);
    toast("股息草稿已删除"); close();
  };
  return <div className="create-form">
    {state.equityDividendDrafts.length > 0 && <label className="field"><span>继续编辑已有股息草稿</span><select value={draftId} onChange={event => loadDraft(event.target.value)}><option value="">新建分红事项</option>{state.equityDividendDrafts.map(row => <option key={row.id} value={row.id}>{row.title} · {row.recordDate}</option>)}</select></label>}
    <p className="body-copy">依据有效分红决议，为当前企业全体合资格普通股计算。平台仅列示已登记 RWA 股东；外部股东按合计展示。</p>
    <label className="field"><span>普通股资产 *</span><select value={assetId} onChange={event => setAssetId(event.target.value)}><option value="">请选择</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label>
    <label className="field"><span>分红事项编号 *</span><input value={eventKey} onChange={event => setEventKey(event.target.value)} placeholder="企业决议或事项唯一编号" /></label>
    <label className="field"><span>分红名称 *</span><input value={title} onChange={event => setTitle(event.target.value)} placeholder="例如：2026 年度普通股分红" /></label>
    <label className="field"><span>分红所属期间 *</span><input value={period} onChange={event => setPeriod(event.target.value)} placeholder="例如：2026 年度" /></label>
    <label className="field"><span>分红决议日 *</span><input type="date" value={resolutionDate} onChange={event => setResolutionDate(event.target.value)} /></label>
    <label className="field"><span>股权登记日 *</span><input type="date" value={recordDate} onChange={event => setRecordDate(event.target.value)} /></label>
    <label className="field"><span>股息支付日 *</span><input type="date" value={paymentDate} onChange={event => setPaymentDate(event.target.value)} /></label>
    <p className="body-copy">登记日已发行总股数：{capital?.issued.toLocaleString() || "待核对"}；RWA 已登记股份：{capital?.registered.toLocaleString() || "待核对"}；股本证明：{capital?.evidence.name || "缺失"}。</p>
    <label className="field"><span>登记日全体合资格股份数 *</span><input type="number" min={1} step={1} value={eligibleShares || ""} onChange={event => setEligibleShares(Number(event.target.value))} /><small>以股本证明及决议为准；不得仅填写平台股份。</small></label>
    {legacyDraft && <div className="banner warning">历史草稿原币 {legacyDraft.originalAmount} {legacyDraft.currency}，保留原值供核对；不可按旧汇率生成新股息批次。请新建 USDT 决议草稿。</div>}
    <label className="field"><span>批准分红总额（USDT）*</span><input inputMode="decimal" value={approvedAmountUInput} onChange={event => setApprovedAmountUInput(event.target.value)} placeholder="最多六位小数" disabled={!!legacyDraft} /></label>
    <label className="field"><span>分红决议文件 PDF *</span><input type="file" accept=".pdf" onChange={event => { const file = event.target.files?.[0]; if (file) setResolutionFile({ id: `DIV-FILE-${Date.now()}`, name: file.name, category: "分红决议", status: demoHostEnabled() ? "可引用" : "待扫描", version: 1, visibility: "授权投资者" }); }} /><small>{resolutionFile?.name || "未选择文件"} · {resolutionFile?.status || "待上传"}</small></label>
    {previewError && <div className="banner warning">{previewError}</div>}
    {preview && <><div className="detail-grid"><D label="每股股息" value={formatU6(Number(approvedAmountU) / eligibleShares)} /><D label="平台毛额" value={formatU6((Number(BigInt(Math.round(Number(approvedAmountU) * 1e6))) - Number(preview.externalGrossMicroU)) / 1e6)} /><D label="外部股东毛额" value={formatU6(Number(preview.externalGrossMicroU) / 1e6)} /><D label="平台需备付净额" value={formatU6(Number(preview.platformNetMicroU) / 1e6)} /></div>{preview.lines.map(line => <div className="split-row" key={line.holderIds[0]}><span>{state.investors.find(row => row.id === line.investorId)?.name || line.investorId}<small>{line.shares.toLocaleString()} 股 · 毛额 {formatU6(Number(line.grossMicroU) / 1e6)} · 扣项 <input aria-label={`${line.holderIds[0]} 扣项 USDT`} inputMode="decimal" value={deductionsU[line.holderIds[0]] || ""} onChange={event => setDeductionsU(current => ({ ...current, [line.holderIds[0]]: event.target.value }))} placeholder="0" /></small></span><b>{formatU6(Number(line.netMicroU) / 1e6)}</b></div>)}</>}
    <div className="control-row"><Button variant="secondary" onClick={saveDraft} disabled={!!legacyDraft}>保存草稿</Button><Button onClick={save} disabled={!!legacyDraft || recordDate > state.sandboxClock}>生成股息批次</Button>{draftId && <Button variant="secondary" onClick={removeDraft}>删除草稿</Button>}</div>
    {recordDate > state.sandboxClock && <p className="body-copy">登记日尚未到达，仅可保存草稿；到日后重新核对股本与历史持有人快照。</p>}
  </div>;
}

function CreateRentBatch({ state, setState, close, toast }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; close: () => void; toast: (message: string) => void;
}) {
  const reports = state.rentReports.filter(report => report.status === "已确认");
  const [reportId, setReportId] = useState(reports[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState<"push" | "claim">("push");
  const report = reports.find(row => row.id === reportId);
  const snapshot = state.holderSnapshots.find(row => row.offeringId === report?.offeringId && row.recordDate === report?.recordDate);
  let preview: ReturnType<typeof splitBySnapshot> = [];
  try { if (report && snapshot) preview = splitBySnapshot(report.netU, snapshot.lines); } catch { /* 显示缺失快照 */ }
  const save = () => {
    const result = createRentBatch(state, reportId, new Date().toISOString(), paymentMethod);
    if (result.error) return toast(result.error);
    setState(current => createRentBatch(current, reportId, new Date().toISOString(), paymentMethod).state);
    toast("住宅租金分配批次已计算；请核对明细并确认批次");
    close();
  };
  return <div className="create-form">
    <label className="field"><span>已确认的租金上报 *</span><select value={reportId} onChange={event => setReportId(event.target.value)}>{reports.map(row => <option key={row.id} value={row.id}>{row.id} · {row.offeringId} · {row.period} · {formatU(row.netU)}</option>)}</select></label>
    {!reports.length && <div className="banner warning">尚无已确认的住宅租金上报，请先到「存续管理」完成上报和证明扫描。</div>}
    <p className="body-copy">Record Date：{report?.recordDate || "—"}；固定快照：{snapshot?.id || "缺失，请先固定持有人快照"}。金额保留六位小数，尾差分配给权益最多的持有人。</p>
    <label className="field"><span>本批支付安排 *</span><select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as "push" | "claim")}><option value="push">直接支付</option><option value="claim">投资者领取</option></select><small>确认批次后锁定。领取批次还须核验备付；未备付不会向投资者显示可领取。</small></label>
    {preview.map(line => <div className="split-row" key={line.holderId}><span>{state.investors.find(row => row.id === line.investorId)?.name || line.investorId}<small>{line.basis.toLocaleString()} 权益单位</small></span><b>{formatU6(line.amount)}</b></div>)}
    <Button onClick={save}>创建分配批次</Button>
  </div>;
}

function CreateDebtBatch({ state, setState, close, toast, kind, preferredOfferingId, preferredEventId }: {
  state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void; toast: (s: string) => void; kind: "interest" | "principal"; preferredOfferingId?: string; preferredEventId?: string;
}) {
  const debtOfferings = state.offerings.filter(offering => state.instruments.some(instrument =>
    instrument.id === offering.instrumentId && instrument.type === "债权"));
  const [offeringId, setOfferingId] = useState(preferredOfferingId || debtOfferings[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState<"push" | "claim">("push");
  const events = state.debtInterestEvents.filter(event => event.offeringId === offeringId);
  const [selectedEventId, setSelectedEventId] = useState(preferredEventId || "");
  const event = events.find(row => row.id === selectedEventId) || events.find(row =>
    !state.distributions.some(batch => batch.interestEventId === row.id)) || events[0];
  const schedule = state.debtSchedules.find(row => row.offeringId === offeringId);
  const recordDate = kind === "interest" ? event?.recordDate : schedule?.maturityDate;
  const snapshot = state.holderSnapshots.find(row => row.offeringId === offeringId && row.recordDate === recordDate);
  let preview: ReturnType<typeof debtItems> = [];
  let previewError = "";
  try { if (snapshot && schedule) preview = debtItems(state, snapshot, kind === "interest" ? event?.amount || 0 : schedule.principal); }
  catch (error) { previewError = String(error); }
  const save = () => {
    const result = kind === "interest"
      ? createDebtInterestBatch(state, event?.id || "", paymentMethod) : createDebtPrincipalBatch(state, offeringId, paymentMethod);
    if (result.error) return toast(result.error);
    setState(current => (kind === "interest"
      ? createDebtInterestBatch(current, event!.id, paymentMethod) : createDebtPrincipalBatch(current, offeringId, paymentMethod)).state);
    toast(kind === "interest" ? "债权月息批次待复核；请进入详情确认" : "到期本金偿还批次待复核；请进入详情确认");
    close();
  };
  return <div className="create-form">
    <label className="field"><span>债权 Offering *</span><select value={offeringId} onChange={e => { setOfferingId(e.target.value); setSelectedEventId(""); }}>
      {debtOfferings.map(offering => <option key={offering.id} value={offering.id}>{offering.id} · {offering.name}</option>)}
    </select></label>
    {kind === "interest" && <label className="field"><span>应付利息事件 *</span><select value={event?.id || ""} onChange={e => setSelectedEventId(e.target.value)}>
      {events.map(row => <option key={row.id} value={row.id}>{row.period} · {row.days} 天 · {formatU6(row.amount)} · 应付 {row.dueDate}</option>)}
    </select></label>}
    <div className="detail-grid"><D label="固定付息计划" value={schedule?.id || "缺失，请到存续管理生成"} />
      <D label="Record Date" value={recordDate || "—"} /><D label="持有人快照" value={snapshot?.id || "缺失，请先固定"} />
      <D label="当前业务日期" value={state.sandboxClock || "未设置"} /></div>
    {kind === "interest" && event && <p className="body-copy">Actual/365 Fixed：{schedule?.principal.toLocaleString()} USDT × {schedule?.annualRate}% × {event.days} 天 ÷ 365；{event.accrualFrom} 至 {event.accrualTo}。到期后不生成正常利息。</p>}
    <label className="field"><span>本批支付安排 *</span><select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as "push" | "claim")}><option value="push">直接支付</option><option value="claim">投资者领取</option></select><small>确认批次后锁定；领取须核验备付及原持有人资格。债权本金仍按固定计划与快照核对。</small></label>
    <div className="target"><span>{kind === "interest" ? "本期应付利息" : "到期应偿本金"}</span><strong>{formatU6(preview.reduce((sum, line) => sum + Math.round(line.amount * 1e6), 0) / 1e6)}</strong></div>
    {previewError && <div role="alert" className="banner warning">{previewError}</div>}
    <h3>固定快照分配预览</h3>{preview.map(line => <div className="split-row" key={line.holderId}><span>{state.investors.find(row => row.id === line.investorId)?.name || line.investorId}<small>{line.basis.toLocaleString()} 权益单位</small></span><b>{formatU6(line.amount)}</b></div>)}
    <Button disabled={!preview.length || Boolean(previewError)} onClick={save}>创建{kind === "interest" ? "月息" : "本金偿还"}批次</Button>
  </div>;
}

function CreateDistribution({
  state,
  setState,
  close,
  toast,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  close: () => void;
  toast: (s: string) => void;
}) {
  const eligible = state.offerings.filter((offering) =>
    state.instruments.find(instrument => instrument.id === offering.instrumentId)?.type === "债权" &&
    state.holders.some(
      (holder) => holder.offeringId === offering.id && holder.registration === "登记有效",
    ),
  );
  const [offeringId, setOfferingId] = useState(eligible[0]?.id || state.offerings[0]?.id || "");
  const offering = state.offerings.find((item) => item.id === offeringId);
  const instrument = state.instruments.find((item) => item.id === offering?.instrumentId);
  const legacyRentCurrency = String(state.assets.find(item => item.id === offering?.assetId)?.details?.netRentCurrency || state.assets.find(item => item.id === offering?.assetId)?.details?.monthlyRentCurrency || "");
  const debt = instrument?.type === "债权";
  const [eventType, setEventType] = useState<"租金收益" | "债权利息" | "债权本金">(
    debt ? "债权利息" : "租金收益",
  );
  const [period, setPeriod] = useState(debt ? "2026-12" : "2026-11");
  const [recordDate, setRecordDate] = useState(debt ? "2027-01-01" : "2026-11-30");
  const [sourceAmount, setSourceAmount] = useState("");
  const [deductions, setDeductions] = useState("0");
  const [proofFile, setProofFile] = useState<BusinessFile | undefined>();
  const holders = state.holders.filter(
    (holder) => holder.offeringId === offeringId && holder.registration === "登记有效",
  );
  const contractualPrincipal = Number(instrument?.terms?.principal || instrument?.totalRights || 0);
  const paidPrincipal = state.distributions
    .filter(
      (distribution) =>
        distribution.offeringId === offeringId &&
        distribution.eventType === "债权本金" &&
        distribution.status === "支付完成",
    )
    .reduce((sum, distribution) => sum + distribution.gross, 0);
  const outstandingPrincipal = Math.max(0, contractualPrincipal - paidPrincipal);
  let interest: ReturnType<typeof actual365MonthlyInterest> | undefined;
  let interestError = "";
  if (eventType === "债权利息" && instrument?.terms?.interestMethod === ACTUAL_365_FIXED) {
    try {
      interest = actual365MonthlyInterest({
        principal: outstandingPrincipal,
        annualRate: Number(instrument.terms.annualRate || 0),
        period,
        startDate: String(instrument.terms.startDate || ""),
        maturityDate: String(instrument.terms.maturityDate || ""),
      });
    } catch (error) {
      interestError = String(error);
    }
  }
  const interestBlockedReason =
    eventType !== "债权利息"
      ? ""
      : outstandingPrincipal <= 0
        ? "投资者债权本金已全部清偿，实际未偿本金为 0 USDT，不能继续产生正常利息"
        : instrument?.terms?.interestMethod !== ACTUAL_365_FIXED
          ? "权益条款未采用 Actual/365 Fixed，请核对历史版本"
          : interestError || (!interest?.days ? "所选月份没有有效计息天数；到期后不生成正常利息" : "");
  const gross =
    eventType === "租金收益"
      ? Math.max(0, Number(sourceAmount) - Number(deductions))
      : eventType === "债权利息"
        ? interest?.amount || 0
        : outstandingPrincipal;
  const save = () => {
    if (interestBlockedReason) return toast(`无法创建正常利息批次：${interestBlockedReason}`);
    if (eventType === "租金收益" && legacyRentCurrency && legacyRentCurrency !== "USDT") return toast("历史原币资产不能直接换算为 USDT；请核对独立 USDT 依据");
    if (!offeringId || gross <= 0) return toast("请选择 Offering 并生成大于 0 的应付金额");
    const duplicate = state.distributions.find(
      (distribution) =>
        distribution.offeringId === offeringId &&
        distribution.eventType === eventType &&
        distribution.period === period &&
        distribution.recordDate === recordDate &&
        distribution.instrumentId === instrument?.id &&
        distribution.status !== "已作废" &&
        !distribution.status.startsWith("草稿"),
    );
    if (duplicate) return toast(`相同期间的有效批次已存在：${duplicate.id}`);
    const blockers = [
      !holders.length ? "Record Date 没有有效法定持有人或权益快照" : "",
      eventType === "租金收益" && !proofFile ? "缺少实际租金收入证明" : "",
      eventType === "租金收益" && legacyRentCurrency && legacyRentCurrency !== "USDT" ? "历史原币资产不能直接换算为 USDT" : "",
    ].filter(Boolean);
    const totalBasis = holders.reduce((sum, holder) => sum + holder.rights, 0);
    const items = totalBasis
      ? holders.map((holder) => ({
          holderId: holder.id,
          investorId: holder.investorId,
          basis: holder.rights,
          amount: Number(((gross * holder.rights) / totalBasis).toFixed(2)),
          status: "待确认",
        }))
      : [];
    setState((s) => {
      const id = `DST-${1001 + s.distributions.length}`;
      return {
        ...s,
        distributions: [
          {
            id,
            offeringId,
            period,
            recordDate,
            gross,
            status: blockers.length
              ? "草稿·待补充"
              : proofFile?.status === "待扫描"
                ? "资料待扫描"
                : "待复核",
            recipients: holders.length,
            eventType,
            instrumentId: instrument?.id,
            sourceAmount: Number(sourceAmount),
            sourceCurrency: "USDT",
            exchangeRate: 1,
            proofFile,
            items,
            blockedReason: blockers.join("；") || undefined,
            ...(eventType === "债权利息" && interest ? {
              accrualFrom: interest.from,
              accrualTo: interest.to,
              interestDays: interest.days,
              dayCountBasis: ACTUAL_365_FIXED as "Actual/365 Fixed",
            } : {}),
          },
          ...s.distributions,
        ],
        activities: [
          newActivity("收益与分配", id, "创建收益分配草稿", blockers.length ? "待补充" : "成功"),
          ...s.activities,
        ],
      };
    });
    toast(
      blockers.length
        ? `${eventType}草稿已保存，不能确认：${blockers.join("；")}`
        : `${eventType}批次已创建并完成候选试算；尚未确认或支付`,
    );
    close();
  };
  return (
    <div className="create-form">
      <label className="field">
        <span>存续 Offering *</span>
        <select
          value={offeringId}
          onChange={(e) => {
            const nextId = e.target.value;
            const nextOffering = state.offerings.find((item) => item.id === nextId);
            const nextInstrument = state.instruments.find(
              (item) => item.id === nextOffering?.instrumentId,
            );
            setOfferingId(nextId);
            setEventType(nextInstrument?.type === "债权" ? "债权利息" : "租金收益");
          }}
        >
          {state.offerings.filter(o => state.instruments.find(instrument => instrument.id === o.instrumentId)?.type === "债权").map((o) => (
            <option value={o.id} key={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>事件类型 *</span>
        <select
          value={eventType}
          onChange={(e) => setEventType(e.target.value as typeof eventType)}
        >
          {debt ? (
            <>
              <option>债权利息</option>
              <option>债权本金</option>
            </>
          ) : (
            <option>租金收益</option>
          )}
        </select>
        <small>租金、利息和本金分别建批次、确认和支付。</small>
      </label>
      <div className="fields two">
        <label className="field">
          <span>收益周期 *</span>
          <input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="YYYY-MM" />
        </label>
        <label className="field">
          <span>Record Date *</span>
          <input type="date" value={recordDate} onChange={(e) => setRecordDate(e.target.value)} />
        </label>
      </div>
      {eventType === "租金收益" ? (
        <>
          <div className="fields two">
            <label className="field">
              <span>实际租金收入（USDT）*</span>
              <input
                type="number"
                value={sourceAmount}
                onChange={(e) => setSourceAmount(e.target.value)}
              />
            </label>
            <label className="field">
              <span>费用 / 扣除 USDT</span>
              <input
                type="number"
                value={deductions}
                onChange={(e) => setDeductions(e.target.value)}
              />
            </label>
          </div>
          <label className="field file-upload-field">
            <span>实际租金收入证明 *</span>
            <div className="mock-file-actions">
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file)
                    setProofFile({
                      id: `FILE-${Date.now()}`,
                      name: file.name,
                      category: "收益依据",
                      status: "待扫描",
                    });
                }}
              />
            </div>
            <small>{proofFile?.name || "未选择；请提供证明并等待核验"}</small>
          </label>
        </>
      ) : (
        <div className="info-note">
          <ShieldCheck size={17} />
          <p>
            {eventType === "债权利息"
              ? `Actual/365 Fixed：实际未偿本金 ${formatU(outstandingPrincipal)} × 年利率 ${instrument?.terms?.annualRate || 0}% × ${interest?.days || 0} 天 ÷ 365；计息日期 ${interest?.from || "—"} 至 ${interest?.to || "—"}。计息边界以正式合同为准。`
              : `本金按 Instrument 条款单独处理；当前实际未偿本金 ${formatU(outstandingPrincipal)}，不与当期利息合并。`}
          </p>
        </div>
      )}
      {interestBlockedReason && (
        <div className="banner danger">
          <AlertCircle size={17} />
          <div>
            <b>不能生成正常利息</b>
            <p>{interestBlockedReason}</p>
          </div>
        </div>
      )}
      <div className="target">
        <span>{eventType}候选应付总额</span>
        <strong>{formatU(gross)}</strong>
      </div>
      <div className="target">
        <span>名册收款人数</span>
        <strong>{holders.length} 名</strong>
      </div>
      {holders.length > 0 && (
        <div className="distribution-preview">
          {holders.map((holder) => {
            const total = holders.reduce((sum, item) => sum + item.rights, 0);
            return (
              <div key={holder.id}>
                <span>
                  {state.investors.find((investor) => investor.id === holder.investorId)?.name}
                  <small>{holder.rights.toLocaleString()} 权益单位</small>
                </span>
                <b>{formatU((gross * holder.rights) / total)}</b>
              </div>
            );
          })}
        </div>
      )}
      <div className="sticky-actions">
        <Button variant="ghost" onClick={close}>
          取消
        </Button>
        <Button onClick={save}>创建候选批次</Button>
      </div>
    </div>
  );
}

function PortalPreview({ state, close }: { state: AppState; close: () => void }) {
  const [selected, setSelected] = useState<string>();
  const visible = state.offerings.filter(o => ['Published','Active'].includes(effectiveOfferingPhase(o)) && state.publications.some(p => p.offeringId === o.id && p.confirmedOffering.issuer?.slug === state.portal.slug));
  return (
    <div className="portal-full">
      <header>
        <button className="back-admin" onClick={close}>
          <ArrowLeft size={15} />
          返回 Issuer 后台
        </button>
        <div className="portal-brand">
          <span>{state.portal.logo || "星"}</span>
          <b>{state.portal.name || state.company?.name}</b>
        </div>
        <nav>发行项目　资产披露　关于企业</nav>
        <div className="demo-tag">站点预览</div>
      </header>
      <main>
        {selected ? <IssuerPortalDetail state={state} id={selected} back={() => setSelected(undefined)} /> : <>
        <section className="portal-hero">
          <div>
            <span>REAL-WORLD ASSETS · VERIFIED DISCLOSURE</span>
            <h1>
              让优质真实资产
              <br />
              更透明地被看见
            </h1>
            <p>{state.company?.description}</p>
            <button
              onClick={() =>
                document.getElementById("portal-offerings")?.scrollIntoView({ behavior: "smooth" })
              }
            >
              浏览发行项目 <ArrowRight size={16} />
            </button>
          </div>
          <div className="portal-art">
            <div className="building">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="portal-stat">
              <small>当前展示项目</small>
              <b>{visible.length}</b>
              <span>门户内容预览</span>
            </div>
          </div>
        </section>
        <section className="portal-trust">
          <span>
            <ShieldCheck size={20} />
            <b>企业资料</b>
            <small>企业认证记录已通过</small>
          </span>
          <span>
            <FileText size={20} />
            <b>资产披露</b>
            <small>版本化材料与证据</small>
          </span>
          <span>
            <Activity size={20} />
            <b>持续更新</b>
            <small>独立业务状态记录</small>
          </span>
        </section>
        <section className="portal-offerings" id="portal-offerings">
          <div className="portal-section-title">
            <span>FEATURED OFFERINGS</span>
            <h2>当前发行项目</h2>
            <p>以下内容仅用于只读预览，不构成投资建议或真实认购邀请。</p>
          </div>
          <div className="offering-showcase">
            {visible
              .map((o, i) => (
                <article key={o.id}>
                  <div className={`property p${i + 1}`}>
                    <div className="property-shape" />
                    <Status value={effectiveOfferingStatus(o)} />
                  </div>
                  <div>
                    <small>
                      {state.assets.find((a) => a.id === o.assetId)?.subtype} · {o.round}
                    </small>
                    <h3>{o.name}</h3>
                    <p>
                      {state.assets.find((a) => a.id === o.assetId)?.location || "Asia Pacific"} ·
                      资产资料已披露
                    </p>
                    <div className="offer-numbers">
                      <span>
                        <small>目标规模</small>
                        <b>{formatU(o.tokens * o.price)}</b>
                      </span>
                      <span>
                        <small>已募集 / 剩余</small>
                        <b>
                          {formatU(offeringRaised(state, o.id))} /{" "}
                          {formatU(Math.max(0, o.tokens * o.price - offeringRaised(state, o.id)))}
                        </b>
                      </span>
                      <span>
                        <small>每 Token</small>
                        <b>{formatU(o.price)}</b>
                      </span>
                    </div>
                    <button onClick={() => setSelected(o.id)}>
                      查看项目详情 <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              ))}
          </div>
        </section>
        </>}
      </main>
      <footer>
        <div>
          <div className="portal-brand">
            <span>{state.portal.logo || "星"}</span>
            <b>{state.portal.name || state.company?.name}</b>
          </div>
          <p>项目资料以正式披露为准；投资可能损失本金，不构成收益承诺</p>
        </div>
        <small>Powered by RWA OS · Issuer Portal Preview</small>
      </footer>
    </div>
  );
}

export default function IssuerDemoApp() {
  return activeDemoIssuer() ? <App /> : <IssuerDemoAccess />;
}
