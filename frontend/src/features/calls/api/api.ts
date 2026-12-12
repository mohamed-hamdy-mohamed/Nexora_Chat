import { apiClient } from "@/lib/api-client";

export async function fetchIceServers(): Promise<RTCIceServer[]> {
  const { data } = await apiClient.get<{ iceServers?: RTCIceServer[] }>(
    "/calls/ice-servers",
  );
  return Array.isArray(data.iceServers) ? data.iceServers : [];
}
