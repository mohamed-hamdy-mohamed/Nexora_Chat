import { useRef } from "react";
import { Navigate, Outlet } from "react-router";
import { paths } from "@/app/constants";

import { AuthStatus } from "@/app/router/auth-status";
import { useMe } from "@/features/auth/hooks/use-me";

export function GuestRoute() {
  const currentUser = useMe();
  const arrivedAuthenticated = useRef<boolean | null>(null);

  if (!currentUser.isPending && arrivedAuthenticated.current === null) {
    arrivedAuthenticated.current = Boolean(currentUser.data);
  }

  if (currentUser.isPending) {
    return <AuthStatus pending />;
  }

  if (arrivedAuthenticated.current && currentUser.data) {
    return <Navigate to={paths.home} replace />;
  }

  return <Outlet />;
}
