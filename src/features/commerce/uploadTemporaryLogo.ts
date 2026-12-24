import { optimizeImage } from "@/utils/imageOptimization";
import { postTemporaryLogo } from "@/api/temporaryUploads";
import type { UploadedLogo } from "./temporaryUploads";

export async function uploadTemporaryLogo(file: File): Promise<UploadedLogo> {
  const optimizedFile = await optimizeImage(file, "logo");
  return postTemporaryLogo(optimizedFile);
}
