export type IssuerModule='dashboard'|'assets'|'portal'|'investors'|'funds'|'token'|'revenue'|'reports'|'company';
const owners:Record<string,[IssuerModule,string]>={
 'asset-detail':['assets','资产管理'],'asset-create':['assets','资产管理'],'asset-edit':['assets','资产管理'],
 'instrument-detail':['assets','权益结构'],'instrument-create':['assets','权益结构'],
 'offering-detail':['assets','发行管理'],'offering-create':['assets','发行管理'],'offering-edit':['assets','发行管理'],'issuance-readiness':['assets','发行管理'],
 'distribution-create':['revenue','分配记录'],'order-detail':['investors','认购订单'],'holder-detail':['investors','RWA 股东名册'],
 'payment-detail':['funds','收款记录'],'wallet-detail':['company','钱包管理'],
 'contract-detail':['token','合约管理'],'token-detail':['token','交易记录'],'token-transaction-detail':['token','交易记录'],
 'lifecycle-detail':['revenue','项目运营'],'distribution-detail':['revenue','分配记录']};
export const surfaceOwner=(type:string)=>owners[type];

const forms=new Set(['asset-create','asset-edit','instrument-create','offering-create','offering-edit','distribution-create']);
export function formRoute(surface:{type:string;id?:string;newVersion?:boolean;returnOfferingId?:string}):string|undefined {
 if(!forms.has(surface.type))return;
 const owner=surfaceOwner(surface.type);if(!owner)return;
 const q=new URLSearchParams({tab:owner[1],record:surface.type});
 if(surface.id)q.set('id',surface.id);if(surface.newVersion)q.set('newVersion','1');if(surface.returnOfferingId)q.set('returnOffering',surface.returnOfferingId);
 return '/'+owner[0]+'?'+q;
}
