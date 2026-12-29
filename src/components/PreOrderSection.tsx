import React, { useState } from 'react';
import { Check, Copy, Loader2, MailCheck, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import {
  ENCLOSURES,
  INITIAL_REMAINING_UNITS,
  RESERVATION_EMAIL,
  TOTAL_FOUNDERS_UNITS,
  WHATSAPP_NUMBER,
  WORLDS,
  type EnclosureId,
  type ReservationRecord,
  type WorldId,
} from '../types';
import { piezo } from '../audio/piezoAudio';

interface PreOrderSectionProps {
  selectedEnclosure: EnclosureId;
  selectedWorld: WorldId;
  onSelectEnclosure: (id: EnclosureId) => void;
  onSelectWorld: (id: WorldId) => void;
}

export const PreOrderSection: React.FC<PreOrderSectionProps> = ({
  selectedEnclosure,
  selectedWorld,
  onSelectEnclosure,
  onSelectWorld,
}) => {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [city, setCity] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState(INITIAL_REMAINING_UNITS);
  const [reservation, setReservation] = useState<ReservationRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const reservedCount = TOTAL_FOUNDERS_UNITS - remaining;
  const fillPct = Math.round((reservedCount / TOTAL_FOUNDERS_UNITS) * 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (name.trim().length < 2) {
      setError('يرجى إدخال اسمك الكامل لتأكيد أولوية الحجز.');
      return;
    }
    if (contact.trim().length < 6) {
      setError('يرجى إدخال رقم واتساب أو هاتف صحيح للتواصل.');
      return;
    }
    if (city.trim().length < 2) {
      setError('يرجى تحديد المدينة أو الدولة للشحن.');
      return;
    }

    setError(null);
    setSubmitting(true);

    const slotNumber = Math.min(TOTAL_FOUNDERS_UNITS, TOTAL_FOUNDERS_UNITS - remaining + 1);
    const code = `NAWAH-F01-${String(slotNumber).padStart(3, '0')}`;
    const enc = ENCLOSURES.find((item) => item.id === selectedEnclosure)!;
    const wld = WORLDS.find((item) => item.id === selectedWorld)!;

    const cleanNotes = notes.trim() || 'لا توجد ملاحظات إضافية';

    const whatsappText = [
      'مرحباً فريق نواة، أود تأكيد حجزي المسبق لجهاز *نواة · رفيقي V1.1*:',
      `• رقم الحجز (Founders Pass): ${code}`,
      `• الاسم: ${name.trim()}`,
      `• رقم الهاتف / واتساب: ${contact.trim()}`,
      `• المدينة / الدولة: ${city.trim()}`,
      `• لون الغلاف: ${enc.nameAr}`,
      `• العالم المفضل: ${wld.nameAr}`,
      `• الكمية: ${quantity}`,
      `• ملاحظات: ${cleanNotes}`,
    ].join('\n');

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`;

    // 1) Send instant background email via FormSubmit AJAX endpoint
    let emailSent = false;
    let emailMessage = 'تم تسجيل حجزك بنجاح وإرسال إشعار البريد الإلكتروني إلى فريق نواة.';
    try {
      const resp = await fetch(`https://formsubmit.co/ajax/${RESERVATION_EMAIL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: 'حجز مسبق جديد — نواة · رفيقي V1.1',
          _template: 'table',
          _captcha: 'false',
          'رقم الحجز (Founders Pass ID)': code,
          'اسم العميل': name.trim(),
          'رقم الواتساب / الهاتف': contact.trim(),
          'المدينة / الدولة': city.trim(),
          'لون الغلاف المختار': enc.nameAr,
          'العالم المفضل': wld.nameAr,
          'الكمية': String(quantity),
          'الملاحظات': cleanNotes,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json().catch(() => null)) as { success?: string | boolean; message?: string } | null;
        if (data?.success === 'true' || data?.success === true || resp.status === 200) {
          emailSent = true;
          if (data?.message && /confirm|activate/i.test(data.message)) {
            emailMessage = 'تم إرسال طلب الحجز! (ملاحظة لصاحب الموقع: فعّل رابط التفعيل المرسل مرة واحدة من FormSubmit إلى dahdoohsami@gmail.com).';
          }
        }
      } else {
        emailMessage = 'تم حفظ بطاقة الحجز هنا بنجاح؛ لإتمام وصول التفاصيل فوراً اضغط زر واتساب الأخضر بالأسفل.';
      }
    } catch {
      emailMessage = 'تم إنشاء بطاقة الحجز هنا؛ تعذر الإرسال التلقائي للبريد من الشبكة الحالية — اضغط زر واتساب الأخضر بالأسفل لإرسالها فوراً.';
    }

    setReservation({
      name: name.trim(),
      contact: contact.trim(),
      city: city.trim(),
      enclosure: selectedEnclosure,
      world: selectedWorld,
      quantity,
      notes: cleanNotes,
      code,
      slotNumber,
      emailSent,
      emailMessage,
      whatsappUrl,
    });
    setRemaining((prev) => Math.max(1, prev - quantity));
    setSubmitting(false);
    piezo.playSuccess();

    // 2) Auto-open WhatsApp confirmation safely in a new tab when email succeeds
    if (emailSent) {
      try {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      } catch {
        // Popup blocked on mobile — prominent green button is always visible inside card
      }
    }
  };

  const handleCopy = async () => {
    if (!reservation) return;
    try {
      await navigator.clipboard.writeText(reservation.code);
    } catch {
      const input = document.createElement('input');
      input.value = reservation.code;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    piezo.playTick();
    window.setTimeout(() => setCopied(false), 2200);
  };

  const enclosureInfo = ENCLOSURES.find((item) => item.id === (reservation?.enclosure ?? selectedEnclosure))!;
  const worldInfo = WORLDS.find((item) => item.id === (reservation?.world ?? selectedWorld))!;

  return (
    <section id="preorder" className="scroll-section relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-10 text-center">
        <p className="font-mono-spec mb-2.5 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
          FOUNDERS BATCH · EDITION 01
        </p>
        <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-5xl">
          التسجيل المسبق للدفعة التأسيسية
        </h2>
        <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
          دفعة محدودة ومرقّمة من <span className="font-bold text-[#F5F2EA]">20 قطعة فقط</span> تُصنع وتُختبر يدوياً.
          التسجيل مجاني ويصلك إشعار التأكيد عبر البريد الإلكتروني والواتساب مباشرة.
        </p>
      </div>

      {/* Live remaining stock counter bar */}
      <div className="glass-panel mx-auto mb-8 max-w-3xl rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[#F0C77B]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <div className="text-base font-extrabold text-[#F5F2EA] sm:text-lg">
                متبقي <span className="font-mono-spec text-[#F0C77B]">{remaining}</span> قطع من أصل{' '}
                <span className="font-mono-spec">{TOTAL_FOUNDERS_UNITS}</span>
              </div>
              <div className="text-xs text-[#94A3B8]">
                أولوية الشحن والتسليم حسب تسلسل رمز الحجز التأسيسي
              </div>
            </div>
          </div>
          <span className="font-mono-spec rounded-lg border border-[#14B8A6]/35 bg-[#14B8A6]/12 px-3 py-1 text-xs font-bold text-[#5EEAD4]">
            {reservedCount}/{TOTAL_FOUNDERS_UNITS} RESERVED
          </span>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#F0C77B] via-[#D6A24C] to-[#14B8A6] transition-all duration-700"
            style={{ width: `${fillPct}%` }}
          />
        </div>
      </div>

      {!reservation ? (
        <form
          onSubmit={handleSubmit}
          className="glass-panel mx-auto max-w-3xl rounded-3xl p-5 sm:p-8 lg:p-10"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="preorder-name" className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">
                الاسم الكامل
              </label>
              <input
                id="preorder-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد العلي"
                className="w-full rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <label htmlFor="preorder-contact" className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">
                رقم الواتساب / الهاتف
              </label>
              <input
                id="preorder-contact"
                type="tel"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+963 9XX XXX XXX"
                dir="ltr"
                className="w-full rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-right text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <label htmlFor="preorder-city" className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">
                المدينة / الدولة
              </label>
              <input
                id="preorder-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="مثال: حلب، دمشق، الرياض، دبي"
                className="w-full rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">لون الغلاف المختار</span>
              <div className="grid grid-cols-3 gap-2">
                {ENCLOSURES.map((enc) => {
                  const active = enc.id === selectedEnclosure;
                  return (
                    <button
                      key={enc.id}
                      type="button"
                      onClick={() => {
                        onSelectEnclosure(enc.id);
                        piezo.playTick();
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                        active
                          ? 'border-[#F0C77B] bg-[#D6A24C]/16 text-[#F5F2EA]'
                          : 'border-white/10 bg-white/4 text-[#94A3B8] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full border-2"
                        style={{ backgroundColor: enc.swatchBody, borderColor: enc.swatchBezel }}
                      />
                      <span className="text-[11px] font-bold leading-tight">{enc.nameAr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="preorder-qty" className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">
                الكمية المطلوبة
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#070B12]/75 p-2">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setQuantity(n);
                      piezo.playTick();
                    }}
                    className={`font-mono-spec flex-1 rounded-lg py-2 text-sm font-bold transition ${
                      quantity === n
                        ? 'bg-[#D6A24C] text-[#090C12]'
                        : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  id="preorder-qty"
                  type="number"
                  min={1}
                  max={5}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(5, Number(e.target.value) || 1)))}
                  aria-label="كمية مخصصة"
                  className="font-mono-spec w-14 appearance-none rounded-lg border border-white/12 bg-white/5 px-2 py-2 text-center text-sm font-bold text-[#F5F2EA] outline-none focus:border-[#D6A24C] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">العالم المفضل عند التشغيل</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {WORLDS.map((w) => {
                  const active = w.id === selectedWorld;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        onSelectWorld(w.id);
                        piezo.playTick();
                      }}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                        active
                          ? 'border-[#F0C77B] bg-white/12 text-[#F5F2EA]'
                          : 'border-white/10 bg-white/4 text-[#94A3B8] hover:border-white/25'
                      }`}
                    >
                      <span className="leading-tight">{w.id === 'pixel' ? 'الغرفة 8-bit' : w.nameAr}</span>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: w.ambientHex }} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="preorder-notes" className="mb-1.5 block text-sm font-bold text-[#E2E8F0]">
                ملاحظات إضافية <span className="text-xs font-normal text-[#64748B]">(اختياري)</span>
              </label>
              <textarea
                id="preorder-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: اسم مخصص على البطاقة أو استفسار عن الشحن..."
                className="w-full resize-none rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-2.5 text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/35 bg-red-500/12 px-4 py-2.5 text-sm font-semibold text-red-200">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#14B8A6]" />
              <span>إشعار فوري عبر البريد الإلكتروني + فتح رسالة واتساب جاهزة</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="brass-button flex w-full items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-sm disabled:opacity-75 sm:w-auto sm:text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جارٍ تسجيل حجزك...</span>
                </>
              ) : (
                <span>تأكيد الحجز</span>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* Metallic Foil Founders Reservation Pass */
        <div className="pass-card-bg mx-auto max-w-2xl overflow-hidden rounded-3xl p-5 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="font-mono-spec text-[11px] font-bold tracking-[0.2em] text-[#F0C77B]">
                FOUNDERS RESERVATION PASS
              </div>
              <h3 className="mt-1.5 text-2xl font-black text-[#F5F2EA] sm:text-3xl">
                تم تثبيت أولويتك بنجاح
              </h3>
              <p className="mt-1 text-sm text-[#94A3B8]">
                أهلاً <span className="font-bold text-[#F5F2EA]">{reservation.name}</span> — نسختك في الدفعة الأولى جاهزة للتخصيص.
              </p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#14B8A6]/45 bg-[#14B8A6]/15 text-[#5EEAD4]">
              <Check className="h-6 w-6" />
            </span>
          </div>

          <div
            className={`mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-relaxed ${
              reservation.emailSent
                ? 'border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#99F6E4]'
                : 'border-[#F0C77B]/40 bg-[#D6A24C]/12 text-[#FDE68A]'
            }`}
          >
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{reservation.emailMessage}</span>
          </div>

          <div className="my-5 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#D6A24C]/35 bg-[#070A10]/70 p-5 sm:flex-row">
            <div>
              <div className="text-xs font-semibold text-[#94A3B8]">رقم الأولوية الفريد</div>
              <div className="font-mono-spec mt-1 text-2xl font-black tracking-wider text-[#F0C77B] sm:text-3xl">
                {reservation.code}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-2 rounded-xl border border-white/14 bg-white/8 px-4 py-2.5 text-sm font-bold text-[#F5F2EA] transition hover:border-[#D6A24C]/55 hover:bg-white/12"
            >
              {copied ? <Check className="h-4 w-4 text-[#14B8A6]" /> : <Copy className="h-4 w-4 text-[#F0C77B]" />}
              <span>{copied ? 'تم نسخ الرقم' : 'نسخ الرقم'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">الغلاف</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{enclosureInfo.nameAr}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">العالم</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{worldInfo.nameAr}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">الكمية</div>
              <div className="font-mono-spec mt-1 font-bold text-[#F5F2EA]">{reservation.quantity} pcs</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">المدينة</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{reservation.city}</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={reservation.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-5 py-3.5 text-sm font-black text-[#052E16] shadow-[0_12px_28px_-10px_rgba(34,197,94,0.65)] transition hover:bg-[#16A34A] hover:text-white"
            >
              <MessageCircle className="h-5 w-5" />
              <span>إرسال تأكيد الحجز عبر واتساب الآن</span>
            </a>
            <button
              type="button"
              onClick={() => setReservation(null)}
              className="rounded-xl border border-white/14 bg-white/5 px-5 py-3.5 text-sm font-bold text-[#E2E8F0] transition hover:border-white/30"
            >
              تعديل الحجز
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
