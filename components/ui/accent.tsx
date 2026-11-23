import { Fragment } from "react";
import { accentParts } from "@/lib/content/page-content";

/** Renders text where *starred* words get the accent style (titles edited in /admin → Pages). */
export function Accent({ text, className = "text-gradient-primary" }: { text: string; className?: string }) {
  return (
    <>
      {accentParts(text).map((p, i) =>
        p.accent ? (
          <span key={i} className={className}>
            {p.text}
          </span>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}
