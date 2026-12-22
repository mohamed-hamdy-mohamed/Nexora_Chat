import { useSearchParams } from "react-router";
import { paths } from "@/app/constants";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";
import { ResetPasswordForm } from "../components/reset-password-form";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  if (!token) {
    return (
      <AuthScreen
        title="Invalid link"
        description="This reset link is invalid."
        footer={
          <>
            Remembered it? <AuthLink to={paths.login}>Back to login</AuthLink>
          </>
        }
      >
        <AuthLink to={paths.forgotPassword}>Request a new link</AuthLink>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Reset password"
      description="Choose a new password for your account."
      footer={
        <>
          Remembered it? <AuthLink to={paths.login}>Back to login</AuthLink>
        </>
      }
    >
      <ResetPasswordForm token={token} />
    </AuthScreen>
  );
}
