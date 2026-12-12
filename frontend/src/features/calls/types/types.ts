export type CallPeer = {
  id: string;
  username: string;
  avatarUrl: string | null;
};

export type CallEndReason =
  | "ended"
  | "declined"
  | "cancelled"
  | "missed"
  | "dropped";

export type CallRole = "caller" | "callee";

export type CallDetails = {
  callId: string | null;
  conversationId: string;
  video: boolean;
  peer: CallPeer;
  role: CallRole;
  muted: boolean;
  cameraEnabled: boolean;
  cameraCount: number;
  mirrored: boolean;
  previewEpoch: number;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  remoteCameraOff: boolean;
  connectedAt: number | null;
};

export type CallState =
  | { phase: "idle" }
  | (CallDetails & { phase: "calling" })
  | (CallDetails & { phase: "incoming" })
  | (CallDetails & { phase: "connecting" })
  | (CallDetails & { phase: "connected" })
  | (CallDetails & { phase: "ended"; reason: CallEndReason });

export type CallAck = {
  ok: boolean;
  callId?: string;
  error?: string;
};

export type IncomingCallEvent = {
  callId: string;
  conversationId: string;
  video: boolean;
  from: CallPeer;
};

export type CallSignalEvent = {
  callId: string;
  type: "offer" | "answer" | "candidate";
  data: RTCSessionDescriptionInit | RTCIceCandidateInit;
};
