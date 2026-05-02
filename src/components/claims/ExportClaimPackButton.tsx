"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExportClaimPackButton({ fileName, content }: { fileName: string; content: string }) {
  function exportPack() {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button type="button" variant="secondary" onClick={exportPack}>
      <Download className="size-4" />
      Export claim pack
    </Button>
  );
}
