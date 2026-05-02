"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";

export function FileUploadBox({
  name,
  label,
  helper,
  accept = ".pdf,.png,.jpg,.jpeg,.webp,.txt"
}: {
  name: string;
  label: string;
  helper: string;
  accept?: string;
}) {
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <label className="grid min-h-36 cursor-pointer place-items-center rounded-xl border border-dashed border-stone-300 bg-white p-4 text-center transition hover:border-brand-500 hover:bg-brand-50">
      <input
        className="sr-only"
        type="file"
        name={name}
        accept={accept}
        onChange={(event) => setFileName(event.currentTarget.files?.[0]?.name ?? null)}
      />
      <FileUp className="mb-3 size-7 text-brand-700" />
      <span className="font-black text-ink">{label}</span>
      <span className="mt-1 max-w-full overflow-hidden text-ellipsis text-sm text-stone-500">{fileName ?? helper}</span>
    </label>
  );
}
