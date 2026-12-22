import { Outlet, useMatch } from "react-router";
import { paths } from "@/app/constants";
import { MobileBottomNav } from "@/features/chat/components/mobile-nav/mobile-bottom-nav";
import { AppNavRail } from "./app-nav-rail";

export function AppLayout() {
  const onSettings = Boolean(useMatch(paths.settings));

  return (
    <div
      data-layout="app"
      className="md:flex md:h-svh md:overflow-hidden"
    >
      {onSettings ? null : <AppNavRail />}
      <div className="min-w-0 md:h-full md:min-h-0 md:flex-1 md:overflow-y-auto">
        <Outlet />
      </div>
      <MobileBottomNav />
    </div>
  );
}
