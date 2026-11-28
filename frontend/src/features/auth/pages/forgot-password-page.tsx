import { paths } from "@/app/constants";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";
import { ForgetPasswordForm } from "../components/forget-password-form";

export function ForgotPasswordPage() {
  return (
    <AuthScreen
      title="Forgot password"
      description="Enter the email on your account. Nexora will send the reset request to the server."
      footer={
        <>
          Remembered it? <AuthLink to={paths.login}>Back to sign in</AuthLink>
        </>
      }
    >
      <ForgetPasswordForm />
    </AuthScreen>
  );
}
