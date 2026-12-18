import { useEffect, useState } from 'react';
import type { MockOrder } from './subscription.ts';

export function usePaymentClock(order: MockOrder | null) {
  const [now, setNow] = useState(Date.now);
  const deadline = order?.payment === 'not-started' ? Date.parse(order.expiresAt) : 0;
  const active = deadline > now;
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active, deadline]);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  return { now, remaining: Math.floor(seconds / 60) + ' 分 ' + seconds % 60 + ' 秒' };
}
