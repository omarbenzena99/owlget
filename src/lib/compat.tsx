// Small replacements for the two `@hatch/space-sdk/client` helpers the
// app used, so the standalone build needs no Muse runtime:
//   • SafeAreaTopScrim — a fixed strip behind the phone's notch area,
//     painted in the header colour.
//   • fileToBase64 — File → { dataBase64, mimeType } via FileReader.

export function SafeAreaTopScrim({ backgroundColor }: { backgroundColor?: string }) {
  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "env(safe-area-inset-top, 0px)",
        backgroundColor: backgroundColor ?? "transparent",
        zIndex: 70,
        pointerEvents: "none",
      }}
    />
  );
}

export function fileToBase64(file: File): Promise<{ dataBase64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve({
        dataBase64: comma >= 0 ? result.slice(comma + 1) : result,
        mimeType: file.type || "application/octet-stream",
      });
    };
    reader.readAsDataURL(file);
  });
}
