import { Outlet } from "react-router";

export function AuthLayout() {
  return (
    <div data-layout="auth">
      <Outlet />
    </div>
  );
}
