import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { AssetsPage } from "../features/assets/AssetsPage.tsx";
import { CategoriesPage } from "../features/categories/CategoriesPage.tsx";
import { DashboardPage } from "../features/dashboard/DashboardPage.tsx";
import { SignInPage } from "../features/auth/SignInPage.tsx";
import { Shell } from "../features/shell/Shell.tsx";
import { UsersPage } from "../features/users/UsersPage.tsx";
import { keepDraft } from "../features/assets/draft.ts";
import { onForbidden, onUnauthenticated } from "./api.ts";
import { meKey, RequireAdmin, RequireAuth, signInPath } from "./auth.tsx";
import { NotFound } from "./pages.tsx";
import { queryClient } from "./query.ts";
import { onOtherTabs } from "./session.ts";

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/dev/components",
        HydrateFallback: () => null,
        lazy: async () => ({ Component: (await import("../dev/Components.tsx")).DevComponents }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  { path: "/signin", element: <SignInPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <Shell />,
        children: [
          { index: true, element: <Navigate to="/assets" replace /> },
          { path: "/assets", element: <AssetsPage /> },
          { path: "/dashboard", element: <DashboardPage /> },
          {
            element: <RequireAdmin />,
            children: [
              { path: "/categories", element: <CategoriesPage /> },
              { path: "/users", element: <UsersPage /> },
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
  const endSession = () => {
    const { pathname, search } = router.state.location;
    if (pathname === "/signin") return;
    keepDraft();
    queryClient.clear();
    void router.navigate(signInPath(pathname + search, true), { replace: true });
  };
  onUnauthenticated(endSession);
  onOtherTabs(queryClient, endSession);
  // B-47: refused as a Viewer → read the role again, so the screens match it (BRL-23).
  onForbidden(() => void queryClient.invalidateQueries({ queryKey: meKey }));
  return router;
}
