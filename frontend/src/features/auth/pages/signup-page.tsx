import { useState } from "react";
import { paths } from "@/app/constants";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";
import { CheckInbox } from "../components/check-inbox";
import { SignupForm } from "../components/signup-form";

export function SignupPage() {
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  if (pendingEmail) {
    return (
      <AuthScreen
        footer={<AuthLink to={paths.login}>Back to sign in</AuthLink>}
      >
        <CheckInbox email={pendingEmail} />
      </AuthScreen>
    );
  }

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
      <SignupForm onSuccess={setPendingEmail} />
    </AuthScreen>
  );
}
