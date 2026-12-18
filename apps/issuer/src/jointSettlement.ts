import type { AppState } from './data.ts';
import { deliverMockTokens, recordMockPayment, type MockResult } from './issuerModule03.ts';
import { receiptView } from './fundsView.ts';

// Synthetic observations for the final local candidate only. Never call a wallet or network.
const mockHash = (id: string, event: number) => '0x' + (event * 1_000_000 + Number(id.split('-').at(-1))).toString(16).padStart(64, '0');
const reject = (state: AppState, error: string): MockResult => ({state, changed:false, error});
export function escrowJointPayment(state: AppState, id: string, intent: string, at: string, payer?: string, tokenReceiver?: string): MockResult {
  const result = recordMockPayment(state, id, intent, 'success', at);
  if (!result.changed) return result;
  const order = state.orders.find(o=>o.id===id)!;
  const evidence = state.tokenQueryEvidence;
  const contracts = evidence?.contracts.filter(c=>c.kind==='subscription' && c.offeringIds.includes(order.offeringId) && c.status==='已部署');
  if (!evidence || contracts?.length!==1 || !contracts[0].address || !payer)
    return reject(state, '请核对本期模拟认购合约和付款钱包');
  const payment = result.state.payments.find(p=>p.orderId===id && p.intentId===intent)!;
  const block = 700000 + state.payments.length;
  const funds = {
    environment:'Sandbox' as const, paymentLogIndex:0, observedBlock:block, confirmations:64,
    syncStatus:'已同步' as const, paymentIntentId:intent, payerAddress:payer, tokenReceiver,
    escrowContract:contracts[0].address, tokenAddress:'0x'+'55d7'.padStart(40,'0'), chainId:10,
    escrowTxHash:mockHash(id,1), escrowFinal:true, escrowAmountMinor:Math.round(order.amount*1e6), lastSyncedAt:at,
  };
  const next: AppState = {...result.state,
    payments:result.state.payments.map(p=>p.id===payment.id?{...p,fundsEvidence:funds}:p),
    tokenQueryEvidence:{...evidence,observations:[...evidence.observations,{
      source:'payment', sourceId:payment.id, contractId:contracts[0].id, chainId:10,
      txHash:funds.escrowTxHash,logIndex:0,blockNumber:block,confirmedAt:at,
    }]},
  };
  return {state:next,changed:true};
}

export function deliverJointOrder(state: AppState, id: string, at: string): MockResult {
  const result = deliverMockTokens(state,id,at);
  if (!result.changed) return result;
  const order = state.orders.find(o=>o.id===id)!;
  const fixed = state.offerings.find(o=>o.id===order.offeringId)?.confirmationSnapshot;
  const payment = state.payments.find(p=>p.orderId===id && p.status==='最终匹配');
  const escrow = payment?.fundsEvidence;
  const evidence = state.tokenQueryEvidence, ledger=state.sandboxWalletLedger;
  const token = result.state.tokens.find(t=>t.orderId===id && t.operation==='Mint / 交付')!;
  const contract = evidence?.contracts.find(c=>c.kind==='token' && c.offeringIds.includes(order.offeringId) && c.status==='已部署');
  const wallet = state.wallets.find(w=>w.id===fixed?.walletId && w.address===fixed?.walletAddress);
  if (!fixed || !wallet || !payment || !escrow || !contract || !evidence || !ledger ||
    escrow.escrowAmountMinor!==Math.round(order.amount*1e6) || !escrow.escrowFinal)
    return reject(state,'请核对本期模拟托管、合约和固定收款钱包');
  const amountMinor = Math.round(order.confirmed * fixed.offeringTerms.price * 1e6);
  const tx = mockHash(id,2), deliveryIntentId='JOINT-'+id;
  const fundsEvidence = {...escrow,deliveryIntentId,deliveryTxHash:tx,mintTxHash:tx,mintLogIndex:1,
    transferLogIndex:2,transferTokenAddress:escrow.tokenAddress,transferFrom:escrow.escrowContract,
    transferTo:wallet.address,transferAmountMinor:amountMinor,releaseAmountMinor:amountMinor,
    transferChainId:10,deliveryFinal:true,deliveryConfirmedAt:at,lastSyncedAt:at};
  const next:AppState = {...result.state,
    payments:state.payments.map(p=>p.id===payment.id?{...p,fundsEvidence}:p),
    tokens:result.state.tokens.map(t=>t.id===token.id?{...t,tx}:t),
    tokenQueryEvidence:{...evidence,observations:[...evidence.observations,{
      source:'token',sourceId:token.id,contractId:contract.id,chainId:10,txHash:tx,
      logIndex:1,blockNumber:800000+state.tokens.length,to:escrow.tokenReceiver ?? escrow.payerAddress,confirmedAt:at,
    }]},
    sandboxWalletLedger:{...ledger,transactions:[...ledger.transactions,{
      id:'JOINT-RECEIPT-'+id,walletId:wallet.id,direction:'in',type:'subscription_proceeds_auto_receipt',
      amountMinor,from:escrow.escrowContract,to:wallet.address,txHash:tx,logIndex:2,at,
      sourceRef:[id,payment.id,deliveryIntentId].join(' / '),status:'Sandbox 最终确认',
    }]},
  };
  if (receiptView(next,{...payment,fundsEvidence}).receivedAmountMinor!==amountMinor)
    return reject(state,'模拟交付与放款不一致，未入账');
  return {state:next,changed:true};
}

/** Bind only a verified Mock issuance. A second round reuses its instrument token, never its escrow. */
export function bindJointContracts(state:AppState, id:string): AppState {
  const q=state.tokenQueryEvidence;
  const publication=state.publications.find(p=>p.offeringId===id && p.environment==='Sandbox');
  if (!q || !publication || q.contracts.some(c=>c.kind==='subscription' && c.offeringIds.includes(id))) return state;
  const fixed=publication.confirmedOffering.instrument;
  const token=q.contracts.find(c=>c.kind==='token' && c.instrumentId===fixed.id &&
    c.compatibleVersions?.includes(fixed.version) && c.status==='已部署');
  const contracts=q.contracts.map(c=>c===token ? {...c,offeringIds:[...new Set([...c.offeringIds,id])]} : c);
  const common={chainId:10,sourceRef:publication.id,status:'已部署',deployedAt:publication.publishedAt,offeringIds:[id]};
  const address=()=> '0x'+(9000000+contracts.length).toString(16).padStart(40,'0');
  if (!token) contracts.push({...common,kind:'token',id:'JOINT-TOKEN-'+id,address:address(),
    instrumentId:fixed.id,compatibleVersions:[fixed.version],standard:'ERC-20',name:fixed.name,symbol:'CG'+contracts.length});
  contracts.push({...common,kind:'subscription',id:'JOINT-SUB-'+id,address:address()});
  return {...state,tokenQueryEvidence:{...q,contracts}};
}
