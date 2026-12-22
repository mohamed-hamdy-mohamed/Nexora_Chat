import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, type PropsWithChildren } from "react";
import { Toaster } from "react-hot-toast";
import { paths } from "@/app/constants";
import { clearUserQueries, queryClient } from "@/app/query-client";
import { router } from "@/app/router/router";
import { resetChatSession } from "@/features/chat/realtime/reset-session";
import { setSessionExpiredHandler } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import { disconnectSocket } from "@/shared/socket/socket";
import { ThemeProvider } from "@/lib/theme-provider";

const publicAuthPaths = new Set<string>([
  paths.login,
  paths.signup,
  paths.forgotPassword,
  paths.resetPassword,
  paths.verifyEmail,
]);

export function AppProviders({ children }: PropsWithChildren) {
  useEffect(() => {
    setSessionExpiredHandler(() => {
      // Keep /auth/me as logged-out. Wiping it would restart the session
      // check and send a second refresh.
      queryClient.setQueryData(queryKeys.me, null);
      clearUserQueries(queryClient);
      resetChatSession();
      disconnectSocket();

      const { pathname } = router.state.location;
      if (!publicAuthPaths.has(pathname)) {
        void router.navigate(paths.login, { replace: true });
      }
    });
  }, []);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--surface-elevated)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
            },
          }}
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
