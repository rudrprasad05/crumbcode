import { Media } from "@/types";

export const HandleMediaDownload = (media: Partial<Media>) => {
  if (!media.uuid) return;
  const a = document.createElement("a");
  a.href = `/api/media/download?uuid=${encodeURIComponent(media.uuid)}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};
