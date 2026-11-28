import type { RouteObject } from "react-router";
import { paths } from "@/app/constants";
import { AppLayout } from "@/app/layouts/app-layout";
import { AuthLayout } from "@/app/layouts/auth-layout";
import { RootLayout } from "@/app/layouts/root-layout";
import { ProtectedRoute } from "@/app/router/protected-route";
import { RouteError } from "@/app/router/route-error";
import { protectedRoutes, publicRoutes } from "@/features/routes";

export const appRoutes: RouteObject[] = [
  {
    path: paths.home,
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AuthLayout />,
        children: publicRoutes,
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: protectedRoutes,
          },
        ],
      },
    ],
  },
];
