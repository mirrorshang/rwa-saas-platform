import React from 'react';
import { createRoot } from 'react-dom/client';
import { createRootRoute, createRoute, createRouter, RouterProvider } from '@tanstack/react-router';
import { marketplaceIsOpen, marketplaceLink } from './config';
import { App } from './site';
import { Home } from './pages/Home';
import { Features } from './pages/Features';
import { Solutions } from './pages/Solutions';
import { Pricing } from './pages/Pricing';
import { Help } from './pages/Help';
import { Contact } from './pages/Contact';
import { Policies } from './pages/Policies';
import { Register } from './pages/Register';
import { VerifyEmail } from './pages/VerifyEmail';
import { Login } from './pages/Login';
import { StandardUpgrade } from './pages/StandardUpgrade';
import { InvestorPlatform } from './pages/InvestorPlatform';
import './utilities.css';
import './styles.scss';
import './issuer.scss';

const rootRoute = createRootRoute({ component: App });
const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Home });
const featuresRoute = createRoute({ getParentRoute: () => rootRoute, path: '/features', component: Features });
const solutionsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/solutions', component: Solutions });
const pricingRoute = createRoute({ getParentRoute: () => rootRoute, path: '/pricing', component: Pricing });
const helpRoute = createRoute({ getParentRoute: () => rootRoute, path: '/help', component: Help });
const contactRoute = createRoute({ getParentRoute: () => rootRoute, path: '/contact', component: Contact });
const policiesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/policies', component: Policies });
const policyRoute = createRoute({ getParentRoute: () => rootRoute, path: '/policies/$policy', component: Policies });
const registerRoute = createRoute({ getParentRoute: () => rootRoute, path: '/register', component: Register });
const verifyRoute = createRoute({ getParentRoute: () => rootRoute, path: '/verify-email', component: VerifyEmail });
const loginRoute = createRoute({ getParentRoute: () => rootRoute, path: '/login', component: Login });
const upgradeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/standard-upgrade', component: StandardUpgrade });
const investorPlatformRoute = createRoute({ getParentRoute: () => rootRoute, path: '/investor-platform', beforeLoad: () => { if (marketplaceIsOpen) location.replace(marketplaceLink); }, component: InvestorPlatform });
const routeTree = rootRoute.addChildren([homeRoute, featuresRoute, solutionsRoute, pricingRoute, investorPlatformRoute, helpRoute, contactRoute, policiesRoute, policyRoute, registerRoute, verifyRoute, loginRoute, upgradeRoute]);
const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
