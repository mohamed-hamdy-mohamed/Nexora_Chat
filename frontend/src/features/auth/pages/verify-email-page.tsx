import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { paths } from "@/app/constants";
import { getErrorMessage, isRecord } from "@/lib/api-error";
import { Spinner } from "@/shared/components";
import { verifyEmail } from "../api";
import { AuthLink } from "../components/auth-link";
import { AuthScreen } from "../components/auth-screen";

type VerifyStatus = "loading" | "invalid";

const invalidLinkMessage = "This link is invalid or expired.";

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const started = useRef(false);
  const [status, setStatus] = useState<VerifyStatus>(
    token ? "loading" : "invalid",
  );
  const [message, setMessage] = useState(invalidLinkMessage);

  useEffect(() => {
    if (!token || started.current) {
      return;
    }

    // StrictMode runs this effect twice. The ref blocks the second call.
    started.current = true;

    void verifyEmail({ token })
      .then((data) => {
        const purpose = isRecord(data) ? data.purpose : undefined;
        navigate(
          purpose === "email_change"
            ? paths.settings
            : `${paths.login}?verified=1`,
          { replace: true },
        );
      })
      .catch((error: unknown) => {
        setMessage(getErrorMessage(error));
        setStatus("invalid");
      });
  }, [navigate, token]);

  return (
    <AuthScreen
      title={status === "invalid" ? "Invalid link" : "Verifying email"}
      description={
        status === "invalid"
          ? "Request a new link from the sign-in page."
          : "Checking your verification link."
      }
      footer={
        <>
          <AuthLink to={paths.login}>Back to login</AuthLink>
        </>
      }
    >
      {status === "loading" ? (
        <div className="flex justify-center">
          <Spinner label="Verifying your email" />
        </div>
      ) : null}
      {status === "invalid" ? (
        <div className="flex flex-col gap-5">
          <p role="alert" className="text-sm text-destructive">
            {message}
          </p>
          <AuthLink to={paths.login}>Back to login</AuthLink>
        </div>
      ) : null}
    </AuthScreen>
  );
}
