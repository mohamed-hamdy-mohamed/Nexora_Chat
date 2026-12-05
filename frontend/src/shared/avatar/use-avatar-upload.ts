import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import type { AuthUser } from "@/features/auth";
import { useMe } from "@/features/auth";
import { setConversationAvatar } from "@/features/chat/lib/conversation-cache";
import { apiClient } from "@/lib/api-client";
import { getErrorMessage, isRecord } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";

const maxImageBytes = 10 * 1024 * 1024;

export type AvatarUploadTarget =
  | { kind: "user" }
  | { kind: "group"; conversationId: string };

type AvatarSignature = {
  cloudName: string;
  apiKey: string;
  resourceType: string;
  params: Record<string, string>;
  signature: string;
};

function readSignature(data: unknown): AvatarSignature {
  if (!isRecord(data) || !isRecord(data.signature)) {
    throw new Error("Could not prepare the photo upload.");
  }

  const signature = data.signature;
  const { cloudName, apiKey, resourceType, params, signature: signed } =
    signature;

  if (
    typeof cloudName !== "string" ||
    typeof apiKey !== "string" ||
    typeof resourceType !== "string" ||
    typeof signed !== "string" ||
    !isRecord(params)
  ) {
    throw new Error("Could not prepare the photo upload.");
  }

  const normalized: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean"
    ) {
      throw new Error("Could not prepare the photo upload.");
    }
    normalized[key] = String(value);
  }

  return {
    cloudName,
    apiKey,
    resourceType,
    params: normalized,
    signature: signed,
  };
}

function postCloudinary(
  signature: AvatarSignature,
  file: Blob,
  onProgress: (percent: number) => void,
) {
  const body = new FormData();
  const extension = file.type === "image/webp" ? "webp" : "jpg";
  body.append("file", file, `avatar.${extension}`);
  body.append("api_key", signature.apiKey);
  body.append("signature", signature.signature);
  for (const [key, value] of Object.entries(signature.params)) {
    body.append(key, value);
  }

  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/${encodeURIComponent(signature.resourceType)}/upload`;

  return new Promise<{ secureUrl: string; publicId: string }>(
    (resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || event.total === 0) return;
        onProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onerror = () => {
        reject(
          new Error(
            "Could not upload the photo. Check your connection and try again.",
          ),
        );
      };
      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          reject(new Error("Photo upload failed. Please try again."));
          return;
        }

        let payload: unknown;
        try {
          payload = JSON.parse(xhr.responseText) as unknown;
        } catch {
          reject(
            new Error("Cloudinary returned an invalid photo upload response."),
          );
          return;
        }

        if (
          !isRecord(payload) ||
          typeof payload.secure_url !== "string" ||
          typeof payload.public_id !== "string"
        ) {
          reject(
            new Error("Cloudinary returned an invalid photo upload response."),
          );
          return;
        }

        resolve({
          secureUrl: payload.secure_url,
          publicId: payload.public_id,
        });
      };
      xhr.send(body);
    },
  );
}

export function useAvatarUpload(target: AvatarUploadTarget) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const isSavingRef = useRef(false);

  function updateMe(avatarUrl: string | null) {
    queryClient.setQueryData<AuthUser | null>(queryKeys.me, (current) =>
      current ? { ...current, avatarUrl } : current,
    );
  }

  function updateGroup(avatarUrl: string | null) {
    if (target.kind !== "group" || !me?.id) return;
    setConversationAvatar(
      queryClient,
      me.id,
      target.conversationId,
      avatarUrl,
    );
  }

  const cancelCrop = useCallback(() => {
    if (isSavingRef.current) return;
    setCropFile(null);
  }, []);

  function chooseFile(file: File) {
    if (isSavingRef.current) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (file.size > maxImageBytes) {
      toast.error("Image must be 10 MB or smaller.");
      return;
    }
    setCropFile(file);
  }

  async function upload(file: Blob) {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);
    setProgress(null);

    try {
      const signatureUrl =
        target.kind === "user"
          ? "/users/me/avatar-signature"
          : `/conversations/${encodeURIComponent(target.conversationId)}/avatar-signature`;
      const { data } = await apiClient.post<unknown>(signatureUrl);
      const signature = readSignature(data);
      const uploaded = await postCloudinary(signature, file, setProgress);

      if (target.kind === "user") {
        const { data: saved } = await apiClient.put<{ avatarUrl?: unknown }>(
          "/users/me/avatar",
          { url: uploaded.secureUrl, publicId: uploaded.publicId },
        );
        const avatarUrl =
          isRecord(saved) && typeof saved.avatarUrl === "string"
            ? saved.avatarUrl
            : uploaded.secureUrl;
        updateMe(avatarUrl);
        toast.success("Profile photo updated");
      } else {
        await apiClient.put(
          `/conversations/${encodeURIComponent(target.conversationId)}/avatar`,
          { url: uploaded.secureUrl, publicId: uploaded.publicId },
        );
        updateGroup(uploaded.secureUrl);
        toast.success("Group photo updated");
      }

      setCropFile(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
      setProgress(null);
    }
  }

  async function remove() {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);
    setProgress(null);

    try {
      if (target.kind === "user") {
        await apiClient.delete("/users/me/avatar");
        updateMe(null);
        toast.success("Profile photo removed");
      } else {
        await apiClient.delete(
          `/conversations/${encodeURIComponent(target.conversationId)}/avatar`,
        );
        updateGroup(null);
        toast.success("Group photo removed");
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
      setProgress(null);
    }
  }

  return {
    isSaving,
    progress,
    cropFile,
    chooseFile,
    cancelCrop,
    upload,
    remove,
  };
}
