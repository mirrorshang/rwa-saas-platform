import {issuerEpoch} from './issuerPresentation.ts';
import type { AppState, Instrument } from './data.ts';
import { inIssuerPeriod } from './fundsSummary.ts';

export type TokenQuery = { assetId?: string; instrumentId?: string; offeringId?: string; operation?: string; status?: string; deployment?:string; reconciliation?:string; network?:string; from?: string; to?: string; search?: string };
export function filterTokenRecords(state: AppState, query: TokenQuery = {}) {
  return state.tokens.filter(row => {
    const offering = state.offerings.find(o => o.id === row.offeringId);
    return (!query.assetId || offering?.assetId === query.assetId)
      && (!query.instrumentId || offering?.instrumentId === query.instrumentId)
      && (!query.offeringId || row.offeringId === query.offeringId)
      && (!query.operation || row.operation === query.operation)
      && (!query.status || row.status === query.status)
      && (!(query.from || query.to) || inIssuerPeriod(row.time, query.from, query.to))
      && (!query.search || [row.id,row.orderId,row.tx,row.offeringId].join(' ').toLowerCase().includes(query.search.toLowerCase()));
  }).sort((a,b) => issuerEpoch(b.time)-issuerEpoch(a.time) || a.id.localeCompare(b.id));
}
export function rightsUnit(instrument?: Pick<Instrument,'type'|'unit'>) {
  if (!instrument) return '权益单位待核实';
  if (instrument.type === '股权') return '股';
  if (instrument.type === '债权') return 'USDT 名义本金';
  return instrument.unit.startsWith('%') ? '%（绝对收益参与比例）' : `${instrument.unit}（合同映射待核实）`;
}
export const fixedInstrument = (state:AppState,offeringId:string) => {
  const o=state.offerings.find(o=>o.id===offeringId);
  return o?.confirmationSnapshot?.instrument || state.instruments.find(i=>i.id===o?.instrumentId);
};
