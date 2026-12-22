import type { RouteObject } from "react-router";
import { GuestRoute } from "@/app/router/guest-route";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage, VerifyEmailPage } from "./pages";

export const authRoutes: RouteObject[] = [
  {
    element: <GuestRoute />,
    children: [
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "signup",
        element: <SignupPage />,
      },
    ],
  },
  {
    path: "forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "verify-email",
    element: <VerifyEmailPage />,
  },
];
