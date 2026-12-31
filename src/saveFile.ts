const ios = () => {
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

/** Phones ignore a blob download that starts after encoding, without a fresh tap. */
export function needsTapToSave() {
  return ios() || window.matchMedia("(pointer: coarse)").matches;
}

export function anchorDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * Save a file from a click or tap.
 * iPhone and iPad only accept video blobs through the system share sheet.
 */
export async function saveFromTap(blob: Blob, name: string) {
  const file = new File([blob], name, {
    type: blob.type || "application/octet-stream",
  });
  const data: ShareData = { files: [file] };
  if (needsTapToSave() && navigator.share) {
    try {
      if (!navigator.canShare || navigator.canShare(data)) {
        await navigator.share(data);
        return "shared" as const;
      }
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return "cancelled" as const;
    }
  }
  if (ios()) return "failed" as const;
  anchorDownload(blob, name);
  return "saved" as const;
}
