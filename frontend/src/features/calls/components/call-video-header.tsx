import { CallStatus } from "./call-status";

type CallVideoHeaderProps = {
  name: string;
  status: string;
  live: boolean;
};

export function CallVideoHeader({ name, status, live }: CallVideoHeaderProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/60 to-transparent px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-16 text-center">
      <h2 className="truncate font-heading text-xl font-semibold">{name}</h2>
      <div className="mt-1">
        <CallStatus text={status} live={live} />
      </div>
    </div>
  );
}
