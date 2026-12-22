import { Navigate, Outlet, useLocation } from "react-router";
import { paths } from "@/app/constants";
import { useMe } from "@/features/auth/hooks/use-me";
import { AuthStatus } from "@/app/router/auth-status";

export function ProtectedRoute() {
  const location = useLocation();
  const currentUser = useMe();

  if (currentUser.isPending) {
    return <AuthStatus pending />;
  }

  if (currentUser.isError) {
    return (
      <AuthStatus
        label="Can't reach the server"
        onRetry={() => {
          void currentUser.refetch();
        }}
      />
    );
  }

  if (!currentUser.data) {
    return (
      <Navigate
        to={paths.login}
        replace
        state={{ from: requestedLocation(location) }}
      />
    );
  }

  return <Outlet />;
}

const authPaths = new Set<string>([
  paths.login,
  paths.signup,
  paths.forgotPassword,
  paths.resetPassword,
  paths.verifyEmail,
]);

function requestedLocation(location: {
  pathname: string;
  search: string;
  hash: string;
}) {
  return {
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
  };
}

export function pathAfterLogin(state: unknown): string {
  if (typeof state !== "object" || state === null || !("from" in state)) {
    return paths.home;
  }

  const from = state.from;
  if (typeof from !== "object" || from === null) {
    return paths.home;
  }

  const pathname = "pathname" in from ? from.pathname : undefined;
  const search =
    "search" in from && typeof from.search === "string" ? from.search : "";
  const hash = "hash" in from && typeof from.hash === "string" ? from.hash : "";

  if (
    typeof pathname !== "string" ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.includes("://") ||
    authPaths.has(pathname)
  ) {
    return paths.home;
  }

  return `${pathname}${search}${hash}`;
}
