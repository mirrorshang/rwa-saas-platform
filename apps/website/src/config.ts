import { demoOrigin } from './demoEnvironment';

export const site = {
  brand: 'WDEX SaaS',
  demoLabel: 'UI预览 / 模拟演示，不代表实际服务完成',
} as const;

// 公开站点按发布配置开放。本机整合演示通过独立端口进入 M。
export const marketplace = {
  status: 'prelaunch' as 'prelaunch' | 'open',
  opportunitiesUrl: '',
};

export const paths = {
  home: '/',
  features: '/features',
  investorPlatform: '/investor-platform',
  solutions: '/solutions',
  pricing: '/pricing',
  help: '/help',
  contact: '/contact',
  policies: '/policies',
  register: '/register',
  verify: '/verify-email',
  login: '/login',
  onboarding: '/free-onboarding',
  organizations: '/organizations',
  issuer: '/issuer',
  issuerAssets: '/issuer/assets',
  issuerInstruments: '/issuer/instruments',
  issuerSettings: '/issuer/settings',
  issuerProfile: '/issuer/profile',
  issuerSubscription: '/issuer/subscription',
  issuerUpgrade: '/issuer/upgrade',
  issuerKyb: '/issuer/kyb',
  issuerKybReview: '/issuer/kyb-review',
  issuerContract: '/issuer/contract',
  issuerPayment: '/issuer/payment',
  issuerBilling: '/issuer/billing',
  upgrade: '/standard-upgrade',
} as const;

const marketOrigin = demoOrigin(import.meta.env.VITE_DEMO_MARKET_PORT);
const publicMarketOpen = marketplace.status === 'open' && /^https:\/\//i.test(marketplace.opportunitiesUrl);
export const marketplaceIsOpen = !!marketOrigin || publicMarketOpen;
export const marketplaceLink = marketOrigin
  ? marketOrigin + '/m'
  : publicMarketOpen ? marketplace.opportunitiesUrl : paths.investorPlatform;
