import { paths } from "@/app/constants";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";
import { SignupForm } from "../components/signup-form";

export function SignupPage() {
  return (
    <AuthScreen
      title="Create your account"
      description="Choose a username and password to join Nexora."
      footer={
        <>
          Already have an account? <AuthLink to={paths.login}>Sign in</AuthLink>
        </>
      }
    >
      <SignupForm />
    </AuthScreen>
  );
}
