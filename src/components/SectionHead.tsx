import type { ReactNode } from "react";
import { MaskTitle } from "./Reveal";

/** The one heading layout every section uses: label + masked title on the left, a short note on the right. */
export function SectionHead({ label, title, note }: { label: string; title: (string | { em: string })[]; note?: ReactNode }) {
  return (
    <div className="sec-head">
      <div>
        <div className="sec-label mono" data-inspect>
          {label}
        </div>
        <MaskTitle lines={title} />
      </div>
      {note && (
        <p className="sec-note" data-inspect>
          {note}
        </p>
      )}
    </div>
  );
}
