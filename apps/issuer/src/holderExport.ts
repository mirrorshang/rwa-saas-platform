import {deliveryIssues} from './projectCentered.ts';
import {issuerStatus} from './issuerStatus.ts';
import type {AppState,Holder} from './data.ts';
import {holderRightsHistory} from './holderHistory.ts';
import {issuerDate} from './issuerPresentation.ts';
export function holderExportRows(state:AppState,holders:Holder[]):(string|number)[][] {
  const issues=deliveryIssues(state);
  return [['持有人引用','投资者脱敏引用','资产引用','发行期次','权益结构版本','权益类型','登记权益数量','权益单位','Token数量','登记状态','最近权益变动（UTC+8）','来源核对'],...holders.map(h=>{
    const off=state.offerings.find(o=>o.id===h.offeringId),ins=off?.confirmationSnapshot?.instrument||state.instruments.find(i=>i.id===off?.instrumentId);
    const unit=ins?.type==='股权'?'股':ins?.type==='债权'?'USDT 名义本金':ins?.mappingSchemaVersion===3?'% 收益参与比例':ins?.unit||'单位待核实';
    const history=holderRightsHistory(state,h);
    return [h.id,h.investorId,off?.assetId||'待核实',h.offeringId,ins?.version||'待核实',ins?.type||'待核实',h.rights,unit,issues.has(h.orderId)?'待核实':h.tokens,issuerStatus("registration",h.registration),issuerDate(history.entries.at(-1)?.at||h.settledAt||h.effectiveAt),issues.get(h.orderId)||history.reason||'来源一致'];
  })];
}
