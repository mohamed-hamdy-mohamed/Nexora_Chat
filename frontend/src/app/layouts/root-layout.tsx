import { Outlet } from "react-router";
import { NotificationStartup } from "@/features/notifications/notification-startup";
import { SocketGate } from "@/shared/socket/SocketGate";

export function RootLayout() {
  return (
    <main className="min-h-svh">
      <SocketGate />
      <NotificationStartup />
      <Outlet />
    </main>
  );
}
