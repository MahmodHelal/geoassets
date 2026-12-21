import { createBrowserRouter, Navigate, Outlet, type RouteObject } from "react-router";
import { onUnauthenticated } from "./api.ts";
import { RequireAdmin, RequireAuth, signInPath } from "./auth.tsx";
import { NotFound, Pending } from "./pages.tsx";
import { queryClient } from "./query.ts";

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/dev/components",
        lazy: async () => ({ Component: (await import("../dev/Components.tsx")).DevComponents }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  { path: "/signin", element: <Pending titleKey="auth.title" /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <Outlet />,
        children: [
          { index: true, element: <Navigate to="/assets" replace /> },
          { path: "/assets", element: <Pending titleKey="nav.assets" /> },
          { path: "/dashboard", element: <Pending titleKey="nav.dashboard" /> },
          {
            element: <RequireAdmin />,
            children: [
              { path: "/categories", element: <Pending titleKey="nav.categories" /> },
              { path: "/users", element: <Pending titleKey="nav.users" /> },
            ],
          },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
  ...devRoutes,
];

export function createRouter() {
  const router = createBrowserRouter(routes);
  // PS §9: a 401 on any call (session ended or account deactivated) → sign-in, then back here.
  onUnauthenticated(() => {
    const { pathname, search } = router.state.location;
    if (pathname === "/signin") return;
    queryClient.clear();
    void router.navigate(signInPath(pathname + search, true), { replace: true });
  });
  return router;
}
