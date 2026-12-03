/** Danish labels for `projects.status`. The DB values stay as they are. */
export function statusLabel(status: string | null | undefined): string {
  switch (status) {
    case "active":
      return "Live";
    case "draft":
      return "Kladde";
    case "archived":
      return "Arkiveret";
    default:
      return status || "Kladde";
  }
}

/** Date as Danes write it, e.g. 3.12.2026. */
export const formatDate = (iso: string): string => new Date(iso).toLocaleDateString("da-DK");
