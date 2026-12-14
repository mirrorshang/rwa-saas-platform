import type { Asset } from './data.ts';
import { residentialMoneyIssue } from './assetMoney.ts';

export function validPropertyImage(src: string): boolean {
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src)) return true;
  // Existing local Sandbox illustrations remain readable; new uploads accept raster images only.
  if (!src.startsWith('data:image/svg+xml;charset=utf-8,')) return false;
  try {
    const svg=decodeURIComponent(src.slice(src.indexOf(',')+1));
    return /^<svg\s/.test(svg)&&!/<script|<foreignObject|\bon\w+\s*=|(?:href|url)\s*[=(]/i.test(svg);
  } catch { return false; }
}

/** New Ready / issuance checks. Never migrates or changes fixed historical snapshots. */
export function residentialReferenceIssues(asset: Asset): string[] {
  const issues:string[]=[];
  if(asset.category==='房地产'&&!asset.images?.some(image=>validPropertyImage(image.dataUrl)))issues.push('至少上传1张有效房产图片（首图为封面）');
  if(asset.subtype!=='住宅物业')return issues;
  for(const [kind,required]of [['monthlyRent',false],['netRent',true]] as const){
    const issue=residentialMoneyIssue(asset,kind,required);if(issue)issues.push(issue);
  }
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(asset.details?.netRentPeriod||'')))issues.push('净租金参考期间须选择有效月份');
  if(!['按月','按季度','按半年','按年','每月'].includes(String(asset.details?.frequency||'')))issues.push('租金收取周期须选择按月、按季度、按半年或按年');
  return issues;
}
