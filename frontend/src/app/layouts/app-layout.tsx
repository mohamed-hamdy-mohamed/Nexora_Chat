import { Outlet } from "react-router";

export function AppLayout() {
  return (
    <div data-layout="app">
      <Outlet />
    </div>
  );
}
