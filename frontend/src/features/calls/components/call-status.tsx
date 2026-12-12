type CallStatusProps = {
  text: string;
  live: boolean;
};

export function CallStatus({ text, live }: CallStatusProps) {
  return (
    <p
      role="status"
      aria-live={live ? "polite" : "off"}
      className="text-sm text-white/80"
    >
      {text}
    </p>
  );
}
