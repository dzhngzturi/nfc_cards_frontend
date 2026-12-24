import { createContext } from "react";

export type SiteUploadScope = {
  beginUpload: () => boolean;
  finishUpload: () => void;
  isMounted: () => boolean;
};

export const SiteUploadContext = createContext<SiteUploadScope | null>(null);
