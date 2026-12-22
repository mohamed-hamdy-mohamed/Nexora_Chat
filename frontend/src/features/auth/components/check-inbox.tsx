import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";
import { resendVerification } from "../api";

const resendDelaySeconds = 60;
const resendSentMessage = "If the account exists, a new link was sent";

const mailboxByDomain: Record<
  string,
  { name: string; href: (email: string) => string }
> = {
  "gmail.com": {
    name: "Gmail",
    href: (email) => `https://mail.google.com/mail/u/${email}/`,
  },
  "outlook.com": {
    name: "Outlook",
    href: () => "https://outlook.live.com/mail/",
  },
  "hotmail.com": {
    name: "Outlook",
    href: () => "https://outlook.live.com/mail/",
  },
  "live.com": {
    name: "Outlook",
    href: () => "https://outlook.live.com/mail/",
  },
  "yahoo.com": {
    name: "Yahoo",
    href: () => "https://mail.yahoo.com",
  },
  "icloud.com": {
    name: "iCloud",
    href: () => "https://www.icloud.com/mail",
  },
};

function mailboxForEmail(email: string) {
  const domain = email.split("@").at(-1)?.trim().toLowerCase() ?? "";
  return mailboxByDomain[domain] ?? null;
}

type CheckInboxProps = {
  email: string;
};

export function CheckInbox({ email }: CheckInboxProps) {
  const mailbox = mailboxForEmail(email);
  const [secondsLeft, setSecondsLeft] = useState(resendDelaySeconds);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((value) => value - 1);
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [secondsLeft]);

  async function onResend() {
    if (secondsLeft > 0 || resending) {
      return;
    }

    setResending(true);
    try {
      await resendVerification({ email });
      setResendNotice(resendSentMessage);
      setSecondsLeft(resendDelaySeconds);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="flex flex-col items-center text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        <Mail aria-hidden="true" className="size-5" />
      </span>
      <h1 className="font-heading text-base font-semibold text-foreground">
        Check your inbox
      </h1>
      <p className="mt-1.5 text-sm leading-relaxed break-words text-muted-foreground">
        We sent a verification link to{" "}
        <span className="font-semibold text-foreground">{email}</span>
      </p>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Can't find it? Check your spam folder.
      </p>
      <div className="mt-5 flex w-full flex-col gap-3">
        {mailbox ? (
          <Button
            nativeButton={false}
            className="w-full"
            render={
              <a
                href={mailbox.href(email)}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            Open {mailbox.name}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={secondsLeft > 0 || resending}
          aria-busy={resending}
          onClick={() => {
            void onResend();
          }}
        >
          {resending ? <Spinner size="sm" label="" /> : null}
          {secondsLeft > 0 ? `Resend email in ${secondsLeft}s` : "Resend email"}
        </Button>
        {resendNotice ? (
          <p role="status" className="text-sm text-foreground">
            {resendNotice}
          </p>
        ) : null}
      </div>
    </div>
  );
}
