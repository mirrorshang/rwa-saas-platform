import type { AppState, Payment } from "./data.ts";

export interface FundsEvidence {
  environment?: 'Sandbox';
  paymentLogIndex?: number;
  observedBlock?: number;
  confirmations?: number;
  syncStatus?: '已同步'|'延迟'|'异常'|'待核实';
  paymentIntentId: string;
  payerAddress?: string;
  tokenReceiver?: string;
  escrowContract: string;
  tokenAddress: string;
  chainId: number;
  escrowTxHash: string;
  escrowFinal: boolean;
  escrowAmountMinor: number;
  deliveryIntentId?: string;
  deliveryTxHash?: string;
  mintTxHash?: string;
  mintLogIndex?: number;
  transferLogIndex?: number;
  transferTokenAddress?: string;
  transferFrom?: string;
  transferTo?: string;
  transferAmountMinor?: number;
  releaseAmountMinor?: number;
  transferChainId?: number;
  deliveryFinal?: boolean;
  deliveryConfirmedAt?: string;
  lastSyncedAt?: string;
}

export interface RefundEvidence {
  refundIntentId: string;
  originalPaymentId: string;
  /** Platform eligibility and authorization are separate from the transaction outcome. */
  eligibility?: "eligible" | "ineligible" | "unknown";
  exceptionSource?: string;
  attempts?: { number: number; txHash?: string; status: "submitted" | "unknown" | "failed" | "reverted" | "refunded"; at: string }[];
  lastUpdatedAt?: string;
  authorizationRef?: string;
  failureReason?: string;
  status: "pending_authorization" | "submitted" | "unknown" | "failed" | "refunded";
  amountMinor: number;
  recipient?: string;
  txHash?: string;
  transferLogIndex?: number;
  transferTokenAddress?: string;
  chainId?: number;
  transferFrom?: string;
  transferTo?: string;
  transferAmountMinor?: number;
  final?: boolean;
}

const address = (value?: string) => value?.toLowerCase();
const validAddress = (value?: string) => !!value && /^0x[a-f\d]{40}$/i.test(value);
const validHash = (value?: string) => !!value && /^0x[a-f\d]{64}$/i.test(value);

export function receiptView(state: AppState, payment: Payment) {
  const order = state.orders.find(row => row.id === payment.orderId);
  const offering = state.offerings.find(row => row.id === order?.offeringId);
  const holder = state.holders.find(row => row.orderId === order?.id);
  const allocation = state.allocations.find(row => row.orderId === order?.id);
  const evidence = payment.fundsEvidence;
  const fixedWallet = offering?.confirmationSnapshot?.walletAddress;
  const duplicateTransfer = !!evidence?.deliveryTxHash && evidence.transferLogIndex !== undefined
    && state.payments.some(other => other.id !== payment.id
      && other.fundsEvidence?.transferChainId === evidence.transferChainId
      && other.fundsEvidence?.deliveryTxHash?.toLowerCase() === evidence.deliveryTxHash?.toLowerCase()
      && other.fundsEvidence?.transferLogIndex === evidence.transferLogIndex);
  const escrowed = !!evidence && !!payment.intentId && payment.intentId === evidence.paymentIntentId
    && validAddress(evidence.escrowContract) && validAddress(evidence.tokenAddress)
    && validHash(evidence.escrowTxHash) && evidence.chainId > 0 && evidence.escrowFinal
    && Number.isSafeInteger(evidence.escrowAmountMinor) && evidence.escrowAmountMinor > 0;
  const registered = !!holder && holder.registration === "登记有效" && !!holder.effectiveAt;
  const registrationAtDelivery = registered || (!!holder?.effectiveAt && holder.registration === '模拟已清偿'
    && Number.isFinite(Date.parse(evidence?.deliveryConfirmedAt || ''))
    && Date.parse(holder.effectiveAt) <= Date.parse(evidence!.deliveryConfirmedAt!)
    && Date.parse(evidence!.deliveryConfirmedAt!) < Date.parse(holder.settledAt || ''));
  const fixedPrice = offering?.confirmationSnapshot?.offeringTerms?.price ?? order?.quotedPrice
    ?? (order && order.requested > 0 ? order.amount / order.requested : undefined);
  const allocatedAmountMinor = allocation && fixedPrice !== undefined ? Math.round(allocation.quantity * fixedPrice * 1_000_000) : undefined;
  const orderReleases=new Map<string,number>();
  for(const p of state.payments.filter(p=>p.orderId===payment.orderId)){const v=p.fundsEvidence;if(v?.deliveryFinal&&v.transferChainId===evidence?.chainId&&address(v.transferTo)===address(fixedWallet)&&validHash(v.deliveryTxHash)&&Number.isSafeInteger(v.transferAmountMinor))orderReleases.set([v.transferChainId,v.deliveryTxHash!.toLowerCase(),v.transferLogIndex].join(':'),v.transferAmountMinor!);}
  const excessiveRelease=allocatedAmountMinor!==undefined&&[...orderReleases.values()].reduce((n,v)=>n+v,0)>allocatedAmountMinor;
  const received = escrowed && !duplicateTransfer && !excessiveRelease && !!offering?.confirmationSnapshot && !!allocation && registrationAtDelivery
    && !!evidence?.deliveryIntentId && validHash(evidence.deliveryTxHash)
    && evidence.deliveryTxHash === evidence.mintTxHash
    && validHash(evidence.mintTxHash)
    && Number.isSafeInteger(evidence.mintLogIndex) && evidence.mintLogIndex! >= 0
    && Number.isSafeInteger(evidence.transferLogIndex) && evidence.transferLogIndex! >= 0
    && evidence.mintLogIndex !== evidence.transferLogIndex
    && evidence.deliveryFinal === true
    && evidence.transferChainId === evidence.chainId
    && address(evidence.transferTokenAddress) === address(evidence.tokenAddress)
    && address(evidence.transferFrom) === address(evidence.escrowContract)
    && validAddress(fixedWallet) && address(evidence.transferTo) === address(fixedWallet)
    && Number.isSafeInteger(evidence.transferAmountMinor)
    && evidence.transferAmountMinor! > 0
    && evidence.transferAmountMinor === evidence.releaseAmountMinor
    && evidence.transferAmountMinor === allocatedAmountMinor
    && evidence.transferAmountMinor! <= evidence.escrowAmountMinor;
  return {
    order, offering, holder, allocation, evidence,
    paymentStatus: payment.status,
    escrowStatus: escrowed ? "已托管（最终确认）" : "待核实",
    allocationStatus: allocation?.status || "待核实",
    registrationStatus: registered ? "登记有效" : holder?.registration || "待核实",
    mintStatus: received ? "已最终确认" : registered && !evidence?.deliveryIntentId ? '待交付' : "待核实",
    receiptStatus: received ? "企业实际到账" : "待核实",
    receivedAmountMinor: received ? evidence!.transferAmountMinor! : 0,
    lastSyncedAt: evidence?.lastSyncedAt || "未记录",
  };
}

export function refundView(payment: Payment) {
  const evidence = payment.refundEvidence;
  const original = payment.fundsEvidence;
  const refunded = !!evidence && evidence.status === "refunded" && !!evidence.authorizationRef
    && evidence.originalPaymentId === payment.id
    && !!original?.escrowFinal && validAddress(original.payerAddress)
    && evidence.chainId === original.chainId
    && address(evidence.transferTokenAddress) === address(original.tokenAddress)
    && address(evidence.transferFrom) === address(original.escrowContract)
    && address(evidence.recipient) === address(original.payerAddress)
    && Number.isSafeInteger(original.escrowAmountMinor)
    && evidence.amountMinor <= original.escrowAmountMinor
    && validHash(evidence.txHash) && Number.isSafeInteger(evidence.transferLogIndex)
    && evidence.transferLogIndex! >= 0 && validAddress(evidence.transferTokenAddress)
    && validAddress(evidence.transferFrom)
    && validAddress(evidence.recipient) && address(evidence.transferTo) === address(evidence.recipient)
    && evidence.final === true && evidence.transferAmountMinor === evidence.amountMinor
    && Number.isSafeInteger(evidence.amountMinor) && evidence.amountMinor > 0;
  return {
    intentId: evidence?.refundIntentId || "未创建退款意图",
    eligibility: evidence?.eligibility === "eligible" ? "可申请平台授权" : evidence?.eligibility === "ineligible" ? "不符合退款资格" : "待核实",
    exceptionSource: evidence?.exceptionSource || payment.status,
    attempts: evidence?.attempts || [],
    lastUpdatedAt: evidence?.lastUpdatedAt || "未记录",
    authorization: evidence?.authorizationRef || "待核实",
    status: refunded ? "退款成功（最终确认）" : evidence?.status === "unknown" ? "退款结果待核实" : evidence?.status === "submitted" ? "退款处理中" : evidence?.status === "failed" ? "退款失败" : evidence?.status === "pending_authorization" ? "待平台授权" : "待核实",
    refundedAmountMinor: refunded ? evidence!.amountMinor : 0,
  };
}
