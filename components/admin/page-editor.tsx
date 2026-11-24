"use client";

import { resetPageContentAction, savePageContentAction } from "@/app/admin/actions";
import { ContentForm } from "@/components/admin/content-form";
import { PAGE_FORMS } from "@/components/admin/page-forms";
import { PAGE_LABELS, type PageKey } from "@/lib/content/page-content";

/** The editable text of one website page (opened from its own entry in the admin sidebar). */
export function PageEditor({ page, doc }: { page: PageKey; doc: Record<string, unknown> }) {
  return (
    <ContentForm
      key={page}
      def={PAGE_FORMS[page]}
      initial={doc}
      viewHref={PAGE_LABELS[page].href}
      onSave={(d) => savePageContentAction(page, d)}
      onReset={() => resetPageContentAction(page)}
    />
  );
}
