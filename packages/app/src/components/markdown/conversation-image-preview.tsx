import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AttachmentLightbox, type ImageLightboxSource } from "@/components/attachment-lightbox";

const OpenImageContext = createContext<((image: ImageLightboxSource) => void) | null>(null);

export function useOpenConversationImage() {
  return useContext(OpenImageContext);
}

// Keep the native lightbox mounted when streaming or virtualization removes the Markdown row.
export function ConversationImagePreview({ children }: { children: ReactNode }) {
  const [image, setImage] = useState<ImageLightboxSource | null>(null);
  const close = useCallback(() => setImage(null), []);
  return (
    <OpenImageContext.Provider value={setImage}>
      {children}
      {image ? <AttachmentLightbox source={image} onClose={close} /> : null}
    </OpenImageContext.Provider>
  );
}
