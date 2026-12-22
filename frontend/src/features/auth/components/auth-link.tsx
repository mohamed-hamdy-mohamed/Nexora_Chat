import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/shared/components";

type AuthLinkProps = {
  to: string;
  children: ReactNode;
};

export function AuthLink({ to, children }: AuthLinkProps) {
  return (
    <Button
      variant="link"
      nativeButton={false}
      className="h-auto px-0"
      render={<Link to={to} />}
    >
      {children}
    </Button>
  );
}
