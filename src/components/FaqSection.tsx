import React, { useState } from 'react';
import { Check, ChevronDown, MessageCircle } from 'lucide-react';
import { FAQ_ITEMS, WHATSAPP_DEFAULT_URL } from '../types';

export const FaqSection: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  return (
    <section id="faq" className="scroll-section mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
      <div className="mb-8 text-center">
        <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.2em] text-[#F0C77B]">
          FAQ
        </p>
        <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl">
          أسئلة شائعة
        </h2>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
          إجابات مباشرة حول مرحلة التطوير وتسجيل الاهتمام.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="glass-panel overflow-hidden rounded-2xl">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-right text-base font-bold text-[#F5F2EA] transition hover:bg-white/[0.03]"
              >
                <span>{item.questionAr}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#F0C77B] transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-white/8 px-5 py-4 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                  {item.answerAr}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="glass-panel mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl p-5 text-center sm:flex-row sm:text-right">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/12 text-[#4ADE80]">
            <Check className="h-5 w-5" />
          </span>
          <div className="text-sm text-[#CBD5E1] sm:text-base">
            عندك سؤال إضافي حول الجهاز أو الفكرة؟ راسلنا مباشرة.
          </div>
        </div>
        <a
          href={WHATSAPP_DEFAULT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-5 py-2.5 text-sm font-extrabold text-[#052E16] transition hover:bg-[#16A34A] hover:text-white sm:w-auto"
        >
          <MessageCircle className="h-5 w-5" />
          <span>تواصل عبر واتساب</span>
        </a>
      </div>
    </section>
  );
};
