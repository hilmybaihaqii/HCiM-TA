// src/lib/downloadReport.ts
// Pengunduhan laporan per run (PDF atau Excel) langsung dari backend.
// Mengikuti konvensi rewrite Next.js same-origin (/api/api/history/runs/{id}/export?format=...).

export type ReportExportFormat = "pdf" | "xlsx";
export type ReportKind = "digital_lab" | "pipeline";

export async function downloadReportFile(
  predictionId: string,
  format: ReportExportFormat,
  kind: ReportKind,
): Promise<void> {
  const cleanId = predictionId.trim();
  if (!cleanId) {
    throw new Error("Report record not found.");
  }

  // Next.js rewrite memetakan /api/:path* -> ${backendOrigin}/:path*.
  // Karena rute backend ada di /api/history/runs/... maka path browser diawali /api/api/...
  const url = `/api/api/history/runs/${encodeURIComponent(cleanId)}/export?format=${encodeURIComponent(format)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "GET",
      credentials: "include",
    });
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error("Could not connect to the server. Check your connection and try again.");
    }
    throw err;
  }

  if (!res.ok) {
    const status = res.status;
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;

    if (status === 401) {
      throw new Error("Session expired. Reload the page to sign in again.");
    }
    if (status === 404) {
      throw new Error("Report record not found.");
    }
    if (status === 422) {
      throw new Error("Invalid report format requested.");
    }
    if (status === 429) {
      throw new Error("Too many requests. Wait a few seconds and try again.");
    }
    if (status >= 500) {
      throw new Error("The server could not generate the report. Please try again later.");
    }

    let detailMsg: string | undefined;
    if (data) {
      if (typeof data.error === "string") detailMsg = data.error;
      else if (typeof data.detail === "string") detailMsg = data.detail;
      else if (typeof data.message === "string") detailMsg = data.message;
    }

    throw new Error(detailMsg || "Failed to download the report.");
  }

  // Ambil nama berkas dari Content-Disposition jika disediakan backend
  let filename: string | null = null;
  const disposition = res.headers.get("content-disposition");
  if (disposition) {
    const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match && utf8Match[1]) {
      try {
        filename = decodeURIComponent(utf8Match[1].trim());
      } catch {
        /* abaikan error decode dan coba nama standar */
      }
    }
    if (!filename) {
      const standardMatch = disposition.match(/filename=["']?([^"';]+)["']?/i);
      if (standardMatch && standardMatch[1]) {
        filename = standardMatch[1].trim();
      }
    }
  }

  // Fallback nama berkas aman jika Content-Disposition kosong atau tidak valid
  if (!filename) {
    const now = new Date();
    const yyyymmdd = now.toISOString().slice(0, 10).replace(/-/g, "");
    const id8 = cleanId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 8) || "run";
    const slugKind = kind === "digital_lab" ? "digital-lab" : "full-pipeline";
    filename = `cardivex-${slugKind}-${id8}-${yyyymmdd}.${format}`;
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 1500);
  }
}
