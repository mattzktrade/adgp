import { useState } from "react";

import type { FaqItem } from "@/lib/packages";

export function FaqList({ faqs, defaultOpen = 0 }: { faqs: FaqItem[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  return (
    <div>
      {faqs.map((faq, i) => {
        const showGroup = Boolean(faq.group) && faq.group !== faqs[i - 1]?.group;
        return (
          <div key={faq.q} className={showGroup && i > 0 ? "mt-8" : undefined}>
            {showGroup ? <div className="eyebrow mb-1 text-primary">{faq.group}</div> : null}
            <div className={`border-t border-border ${i === faqs.length - 1 ? "border-b" : ""}`}>
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left"
              >
                <span className="font-display text-xl font-semibold uppercase md:text-2xl">{faq.q}</span>
                <span className={`text-2xl text-primary transition-transform ${open === i ? "rotate-45" : ""}`}>+</span>
              </button>
              <div className={`grid transition-all duration-500 ${open === i ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <p className="whitespace-pre-line text-muted-foreground">{faq.a}</p>
                  {faq.link ? (
                    <a
                      href={faq.link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-block text-foreground underline-offset-4 hover:underline"
                    >
                      {faq.link.label}
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
