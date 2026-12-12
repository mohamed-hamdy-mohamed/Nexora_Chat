import { CallAvatar } from "./call-avatar";
import { CallStatus } from "./call-status";

type CallCenterStageProps = {
  name: string;
  avatarUrl: string | null;
  pulse: boolean;
  status: string;
  live: boolean;
};

export function CallCenterStage({
  name,
  avatarUrl,
  pulse,
  status,
  live,
}: CallCenterStageProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 pb-28">
      <CallAvatar name={name} avatarUrl={avatarUrl} pulse={pulse} />
      <h2 className="max-w-full truncate font-heading text-2xl font-semibold">
        {name}
      </h2>
      <CallStatus text={status} live={live} />
    </div>
  );
}
