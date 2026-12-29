import {type ReactNode} from 'react';

import {Links, Meta, Outlet, Scripts, ScrollRestoration} from 'react-router';

import {appConfig, Audience} from '@pikazz/models';
import {AppProviders, FullPageSpinner, RouteErrorContent} from '@pikazz/shared';
import {themeInitScript} from '@pikazz/ui';

import type {Route} from './+types/root';
import './app.css';

export const meta: Route.MetaFunction = () => [
  {title: appConfig.brandName},
  {name: 'description', content: 'Plan your household food budget, know what to buy.'},
];

export const links: Route.LinksFunction = () => [
  {rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml'},
];

export function Layout({children}: {children: ReactNode}) {
  return (
    <html lang="en-NG" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <script dangerouslySetInnerHTML={{__html: themeInitScript}} />
        <Meta />
        <Links />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <AppProviders audience={Audience.APP}>
      <Outlet />
    </AppProviders>
  );
}

export function HydrateFallback() {
  return <FullPageSpinner />;
}

export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return <RouteErrorContent error={error} />;
}
