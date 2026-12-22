import type { RouteObject } from "react-router"
import { authRoutes } from "./auth"
import { chatRoutes } from "./chat"
import { settingsRoutes } from "./settings"

/**
 * Feature modules add their route objects here.
 * Paths are relative to `/`, such as `login` or `conversations/:conversationId`.
 * Public routes render in AuthLayout. Protected routes render in AppLayout.
 */
export const publicRoutes: RouteObject[] = [...authRoutes]

export const protectedRoutes: RouteObject[] = [
  ...chatRoutes,
  ...settingsRoutes,
]
