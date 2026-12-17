import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

type LightboxImage = {
  url: string;
};

type ImageLightboxProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  image: LightboxImage;
  alt: string;
};

export function ImageLightbox({
  open,
  onOpenChange,
  image,
  alt,
}: ImageLightboxProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-black/95" />
        <Dialog.Popup className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 outline-none">
          <Dialog.Title className="sr-only">Image preview</Dialog.Title>
          <Dialog.Close
            aria-label="Close image preview"
            className="absolute top-4 right-4 inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X aria-hidden="true" />
          </Dialog.Close>
          <img
            src={image.url}
            alt={alt}
            className="max-h-full max-w-full object-contain"
          />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
