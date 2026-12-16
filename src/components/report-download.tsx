import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Download, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { deliverFile } from "@/lib/download";
import { canUse } from "@/lib/plans";
import { billingQuery } from "@/lib/queries";
import type { AiReport } from "@/lib/report-schema";

export function ReportDownloadButton({ report }: { report: AiReport }) {
  const { data: billing } = useSuspenseQuery(billingQuery);
  const allowed = canUse(billing.plan, "exports");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    setBlob(null);
    setFailed(false);
    void (async () => {
      try {
        const pdf = await import("@/lib/report-pdf");
        const generated = await pdf.createReportPdf(report);
        if (active) setBlob(generated);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [allowed, report, attempt]);

  if (!allowed) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link to="/settings">
          <Lock /> PDF export · Premium
        </Link>
      </Button>
    );
  }

  if (failed) {
    return (
      <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
        Retry PDF export
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={!blob}
      onClick={() => {
        if (!blob) return;
        void deliverFile(blob, reportPdfName(report)).catch(() =>
          toast.error("Could not download this PDF"),
        );
      }}
    >
      <Download /> {blob ? "Download PDF" : "Preparing PDF…"}
    </Button>
  );
}

function reportPdfName(report: AiReport): string {
  const name = report.propertyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
  return `estateiq-${name || "investment-report"}.pdf`;
}
