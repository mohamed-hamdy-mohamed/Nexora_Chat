import { useSearchParams } from "react-router";
import { paths } from "@/app/constants";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";
import { LoginForm } from "../components/login-form";

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const verified = searchParams.get("verified") === "1";
  const created = searchParams.get("created") === "1";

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
      {verified || created ? (
        <p
          role="status"
          className="mb-5 rounded-lg border border-border bg-secondary px-3 py-2 text-center text-sm text-foreground"
        >
          {created
            ? "Account created. Sign in to continue."
            : "Your email is verified. Sign in to continue."}
        </p>
      ) : null}
      <LoginForm />
    </AuthScreen>
  );
}
