/** Presentation only: unverified fixture facts must never become asserted facts by deleting their label. */
export function formalFact(value: string): string {
  if (/Mock|演示|示例内容|模板检查|M Listing/.test(value)) return '待正式披露';
  return value.replaceAll('每 Token 名义本金', '每份对应名义本金').replaceAll('Token', '份额');
}
