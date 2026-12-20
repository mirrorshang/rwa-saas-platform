// Capability is supplied only by the opt-in loopback test host, never by localStorage.
export function testHostEnabled(): boolean {
  return typeof document !== 'undefined' && (document.querySelector('meta[name="rwa-test-host"]')?.getAttribute('content') === 'isolated-v1' || demoHostEnabled());
}
export function demoHostEnabled(): boolean {
  return typeof document !== 'undefined' && document.querySelector('meta[name="rwa-demo-host"]')?.getAttribute('content') === 'v1.1';
}
export function internalControlAllowed(): boolean {
  if (!testHostEnabled() || typeof location === 'undefined' || !['127.0.0.1','localhost'].includes(location.hostname)) return false;
  try { return window.top !== window && window.top?.location.origin === location.origin && window.top.location.pathname === '/test-console'; }
  catch { return false; }
}
