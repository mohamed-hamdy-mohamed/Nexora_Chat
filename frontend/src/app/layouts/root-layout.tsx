import { Outlet } from "react-router";
import { SocketGate } from "@/shared/socket/SocketGate";

export function RootLayout() {
  return (
    <main className="min-h-svh">
      <SocketGate />
      <Outlet />
    </main>
  );
}
