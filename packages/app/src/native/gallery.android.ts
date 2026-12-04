import { randomUUID } from "expo-crypto";
import { File, Paths } from "expo-file-system";
import { deleteAsync, EncodingType, writeAsStringAsync } from "expo-file-system/legacy";
import { Image } from "expo-image";
import { requireNativeModule } from "expo-modules-core";
import { parseDataUrl } from "@/attachments/utils";
import { i18n } from "@/i18n/i18next";

const gallery = requireNativeModule<{
  saveFile(uri: string, fileName: string | null, mimeType: string | null): Promise<boolean>;
}>("PaseoGallery");

export function saveFileToGallery(uri: string, fileName: string, mimeType: string | null) {
  return gallery.saveFile(uri, fileName, mimeType);
}

export async function savePreviewToGallery(uri: string): Promise<void> {
  let temporary: File | undefined;
  let mimeType: string | null = null;
  try {
    let localUri = uri;
    if (!uri.startsWith("file://")) {
      const remote = /^https?:\/\//i.test(uri);
      const cached = remote ? await Image.getCachePathAsync(uri) : null;
      if (cached) {
        localUri = cached;
      } else {
        temporary = new File(Paths.cache, `paseo-image-${randomUUID()}`);
        if (uri.startsWith("data:")) {
          const parsed = parseDataUrl(uri);
          await writeAsStringAsync(temporary.uri, parsed.base64, { encoding: EncodingType.Base64 });
          mimeType = parsed.mimeType;
        } else if (remote) {
          await File.downloadFileAsync(uri, temporary);
        } else {
          throw new Error(i18n.t("downloads.failed"));
        }
        localUri = temporary.uri;
      }
    }
    if (!(await gallery.saveFile(localUri, null, mimeType))) {
      throw new Error(i18n.t("downloads.failed"));
    }
  } finally {
    if (temporary) await deleteAsync(temporary.uri, { idempotent: true }).catch(() => {});
  }
}
