import type { ReactNode } from "react"
import { appConfig } from "@/app/constants"

type AuthScreenProps = {
  title?: string
  description?: string
  children: ReactNode
  footer: ReactNode
}

export function AuthScreen({
  title,
  description,
  children,
  footer,
}: AuthScreenProps) {
  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden px-[var(--layout-page-inline)] py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--primary)_18%,transparent),transparent_55%)]"
      />
      <div className="relative w-full max-w-[28rem]">
        <header className="mb-8 text-center">
          <p className="font-brand text-xl text-primary">{appConfig.name}</p>
          {title ? (
            <h1 className="mt-3 text-3xl sm:text-4xl">{title}</h1>
          ) : null}
          {description ? (
            <p className="mt-2 text-sm text-pretty text-muted-foreground">
              {description}
            </p>
          ) : null}
        </header>
        <div className="rounded-2xl border border-border bg-surface px-5 py-6 shadow-lg sm:px-8 sm:py-8">
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
      </div>
    </div>
  )
}
