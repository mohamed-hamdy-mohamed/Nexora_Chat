import { CallAvatar } from "./call-avatar";

type CallVideoPlaceholderProps = {
  name: string;
  avatarUrl: string | null;
  pulse: boolean;
};

export function CallVideoPlaceholder({
  name,
  avatarUrl,
  pulse,
}: CallVideoPlaceholderProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <CallAvatar name={name} avatarUrl={avatarUrl} pulse={pulse} />
    </div>
  );
}
