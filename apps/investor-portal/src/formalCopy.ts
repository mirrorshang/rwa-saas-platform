/** Presentation only: unverified fixture facts must never become asserted facts by deleting their label. */
export function formalFact(value: string, publishedDemo = false): string {
  if (!publishedDemo && /Mock|Sandbox|演示|示例内容|模板检查|M Listing/.test(value)) return '待正式披露';
  return value.replaceAll('每 Token 名义本金', '每份对应名义本金').replaceAll('Token', '份额');
}

/** Preserve failure semantics while keeping test implementation names out of normal forms. */
export function formalServiceError(value: string): string {
  return value.replace('页面显示的六位 Mock 验证码', '已取得的六位验证码')
    .replace(' Mock 容量锁', '所需的并发保护能力').replace('Token 接收地址', '权益凭证接收地址');
}
