import { paths } from "@/app/constants";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";
import { LoginForm } from "../components/login-form";

export function LoginPage() {
  return (
    <AuthScreen
      title="Welcome back"
      description="Sign in with the email and password on your Nexora account."
      footer={
        <>
          New to Nexora?{" "}
          <AuthLink to={paths.signup}>Create an account</AuthLink>
        </>
      }
    >
      <LoginForm />
    </AuthScreen>
  );
}
