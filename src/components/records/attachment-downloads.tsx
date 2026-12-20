"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import type { RecordAttachment } from "@/lib/api";
import { downloadRecordAttachment } from "@/lib/endpoints";

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Secure attachment downloads for a consultation note.
 *
 * Files are fetched through the authenticated API (never a public URL) and
 * saved via a temporary object URL. Only the patient who owns the record, the
 * authoring doctor and administrators can download them.
 */
export function AttachmentDownloads({ attachments }: { attachments: RecordAttachment[] | undefined }) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const items = attachments ?? [];
  if (items.length === 0) return null;

  async function download(item: RecordAttachment) {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const { blob } = await downloadRecordAttachment(item.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = item.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not download the attachment",
        description: cause instanceof Error ? cause.message : "Please try again in a moment.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Consultation note attachments">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => void download(item)}
            disabled={busyId === item.id}
            className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-60 xl:min-h-0"
          >
            {busyId === item.id ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-3.5 shrink-0 text-primary-600" aria-hidden="true" />
            )}
            <span className="truncate">{item.label}</span>
            <span className="shrink-0 text-muted-foreground">
              ({item.fileName} · {formatBytes(item.size)})
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
