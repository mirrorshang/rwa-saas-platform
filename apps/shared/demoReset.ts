const demoStorageKey = /^(?:rwa-mock-|rwa-demo-balance(?:-micro)?:|rwa-demo-charge:|rwa-demo-credit:|rwa-demo-payment-outcome:|rwa-demo-claim-outcome:|rwa-v11-joint-|rwa-v11-demo-business-date$)/;

function clearMatching(storage: Storage, matches: (key: string) => boolean): void {
  for (let index = storage.length - 1; index >= 0; index -= 1) {
    const key = storage.key(index);
    if (key && matches(key)) storage.removeItem(key);
  }
}

export function clearJointDemoStorage(storage: Storage, session: Storage): void {
  clearMatching(storage, key => demoStorageKey.test(key));
  clearMatching(session, key => key.startsWith('rwa-mock-active:'));
}
