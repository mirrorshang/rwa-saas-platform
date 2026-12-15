import {specialistStorage,specialistRoute} from './postInvestmentDemoStorage';
import {useState} from 'react';
import type {AppState} from './data';
import {readRasterImage} from './imageUpload';
import {issuerSiteIssue,issuerSiteUrl,saveIssuerSite} from './issuerSite';

export function IssuerSiteSettings({state,setState,toast,onSaved}:{onSaved?:()=>void;state:AppState;setState:React.Dispatch<React.SetStateAction<AppState>>;toast:(text:string)=>void}){
 const savedForm={name:state.portal.name,slug:state.portal.slug,logo:state.portal.logo.startsWith('data:image/')?state.portal.logo:''};
 const [form,setForm]=useState(savedForm),[opening,setOpening]=useState(false);
 const dirty=form.name!==savedForm.name||form.slug!==savedForm.slug||form.logo!==savedForm.logo;
 const issue=issuerSiteIssue(state,form,specialistStorage(localStorage));
 const savedIssue=issuerSiteIssue(state,state.portal,specialistStorage(localStorage));
 const savedUrl=state.portal.saved&&!savedIssue?new URL(specialistRoute(issuerSiteUrl(window.location.origin,state.portal.slug)),window.location.origin).href:'';
 const upload=async(file?:File)=>{if(!file)return;try{const logo=await readRasterImage(file);setForm(current=>({...current,logo}));}catch(e){toast(e instanceof Error?e.message:'Logo上传失败');}};
 const save=()=>{
   const result=saveIssuerSite(state,form,specialistStorage(localStorage));
   if(result.error)return toast(result.error);
   setState(current=>({...current,portal:result.state.portal}));
   toast(onSaved?'网站配置已保存，已返回原发行方案':'网站配置已保存；正式域名开通仍由工程师处理');
   onSaved?.();
 };
 const open=async()=>{
   if(!savedUrl||dirty)return toast('请先保存当前配置，再打开投资者网站');
   const tab=window.open('about:blank','_blank');
   if(!tab)return toast('浏览器阻止新标签页，请允许本站打开新标签页后重试');
   tab.opener=null;
   setOpening(true);
   try{
     const response=await fetch(savedUrl,{signal:AbortSignal.timeout(5000),cache:'no-store'});
     const html=await response.text();
     if(!response.ok||!html.includes('investor-site-app'))throw Error('当前企业V端服务不可访问，请联系工程师启动同源V端入口；未打开其他企业或模拟页面');
     tab.location.href=savedUrl;
   }catch(e){tab.close();toast(e instanceof Error?e.message:'投资者网站暂不可访问');}finally{setOpening(false);}
 };
 return <div className="issuer-site-settings">
 <div className="page-header"><div><div className="eyebrow">INVESTOR WEBSITE</div><h1>投资者门户</h1><p>配置当前企业投资者网站品牌与专属网址，并访问实际企业V端。</p></div></div>
 <section className="card form-card"><h3>网站配置</h3><p>{state.portal.saved?'配置已保存':'尚未保存网站配置'}</p>
 <div className="logo-upload"><div className="logo-preview">{/^data:image\//.test(form.logo)?<img src={form.logo} alt="企业Logo预览"/>:'未上传'}</div><label className="field"><span>企业Logo（PNG、JPG、WebP）</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/></label>{form.logo&&<button className="btn secondary" onClick={()=>setForm({...form,logo:''})}>移除Logo</button>}</div>
 <label className="field"><span>网站展示名称 *</span><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
 <label className="field"><span>企业专属URL前缀 *</span><div className="url-field"><em>{window.location.origin}/v/</em><input value={form.slug} onChange={e=>setForm({...form,slug:e.target.value.toLowerCase()})}/></div><small>仅支持平台统一网址下的前缀；正式域名及部署由工程师配置。本地前缀占用只在当前受控记录中核对。</small></label>
 {issue&&<p role="status" className="banner warning">{issue}</p>}
 <div className="form-actions"><button className="btn secondary" disabled={!dirty} onClick={()=>setForm(savedForm)}>取消修改</button><button className="btn primary" disabled={!dirty||!!issue} onClick={save}>保存配置</button></div>
 </section>
 <section className="card form-card"><h3>企业投资者网站</h3>
 {savedUrl?<><p>已保存网站地址</p><p className="site-address">{savedUrl}</p></>:<p role="status">{savedIssue||'请先保存配置，尚无已生效的网站地址。'}</p>}
 {dirty&&<p className="banner warning">存在未保存修改；上方地址仍为已保存配置，请保存或取消修改后访问。</p>}
 <div className="control-row"><button className="btn secondary" disabled={!savedUrl||dirty} onClick={()=>{void navigator.clipboard.writeText(savedUrl).then(()=>toast('网站地址已复制'),()=>toast('复制失败，请选中完整网址手动复制'));}}>复制网站地址</button><button className="btn primary" disabled={!savedUrl||dirty||opening} onClick={()=>{void open();}}>{opening?'正在检查网站…':'打开投资者网站'}</button></div>
 <p className="body-copy">新标签页进入当前企业实际V端，仅展示已授权公开的发布资料。未接入正式域名、DNS或真实金融服务。</p></section>
 </div>;
}
