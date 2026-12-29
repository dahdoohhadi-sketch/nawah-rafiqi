import React, { useState } from 'react';
import { Check, Copy, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import {
  ENCLOSURES,
  INITIAL_REMAINING_UNITS,
  TOTAL_FOUNDERS_UNITS,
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
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(INITIAL_REMAINING_UNITS);
  const [reservation, setReservation] = useState<ReservationRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const reservedCount = TOTAL_FOUNDERS_UNITS - remaining;
  const fillPct = Math.round((reservedCount / TOTAL_FOUNDERS_UNITS) * 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('يرجى إدخال اسمك الكامل لتأكيد أولوية الحجز.');
      return;
    }
    if (contact.trim().length < 5) {
      setError('يرجى إدخال رقم واتساب أو بريد إلكتروني صحيح للتواصل.');
      return;
    }
    if (city.trim().length < 2) {
      setError('يرجى تحديد المدينة أو الدولة للشحن.');
      return;
    }

    setError(null);
    // Slot 14 corresponds to NAWAH-F01-014 when 7 of 20 remain (20 - 7 + 1 = 14)
    const slotNumber = Math.min(TOTAL_FOUNDERS_UNITS, TOTAL_FOUNDERS_UNITS - remaining + 1);
    const code = `NAWAH-F01-${String(slotNumber).padStart(3, '0')}`;

    setReservation({
      name: name.trim(),
      contact: contact.trim(),
      city: city.trim(),
      enclosure: selectedEnclosure,
      world: selectedWorld,
      code,
      slotNumber,
    });
    setRemaining((prev) => Math.max(1, prev - 1));
    piezo.playSuccess();
  };

  const handleCopy = async () => {
    if (!reservation) return;
    try {
      await navigator.clipboard.writeText(reservation.code);
    } catch {
      // Fallback for restricted clipboard contexts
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

  const whatsappUrl = reservation
    ? `https://wa.me/?text=${encodeURIComponent(
        `مرحباً فريق نواة، أود تأكيد حجزي في الدفعة التأسيسية لـ "نواة · رفيقي V1.1":\nرقم الأولوية: ${reservation.code}\nالاسم: ${reservation.name}\nالمدينة: ${reservation.city}\nالغلاف: ${enclosureInfo.nameAr}\nالعالم المفضل: ${worldInfo.nameAr}`,
      )}`
    : '#';

  return (
    <section id="preorder" className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
      <div className="mb-12 text-center">
        <p className="font-mono-spec mb-3 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
          FOUNDERS BATCH · EDITION 01
        </p>
        <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-5xl">
          التسجيل المسبق للدفعة التأسيسية
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#94A3B8]">
          دفعة محدودة ومرقّمة من <span className="font-bold text-[#F5F2EA]">20 قطعة فقط</span> تُصنع وتُختبر يدوياً.
          التسجيل مجاني تماماً ولا يتطلب دفع أي مبلغ الآن.
        </p>
      </div>

      {/* Live remaining stock counter bar */}
      <div className="glass-panel mx-auto mb-10 max-w-3xl rounded-2xl p-5 sm:p-6">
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
          className="glass-panel mx-auto max-w-3xl rounded-3xl p-6 sm:p-8 lg:p-10"
          noValidate
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="preorder-name" className="mb-2 block text-sm font-bold text-[#E2E8F0]">
                الاسم الكامل
              </label>
              <input
                id="preorder-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد العلي"
                className="w-full rounded-xl border border-white/12 bg-[#070B12]/70 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <label htmlFor="preorder-contact" className="mb-2 block text-sm font-bold text-[#E2E8F0]">
                واتساب أو البريد الإلكتروني
              </label>
              <input
                id="preorder-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+963 ... أو name@email.com"
                dir="ltr"
                className="w-full rounded-xl border border-white/12 bg-[#070B12]/70 px-4 py-3 text-right text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <label htmlFor="preorder-city" className="mb-2 block text-sm font-bold text-[#E2E8F0]">
                المدينة / الدولة
              </label>
              <input
                id="preorder-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="مثال: حلب، دمشق، الرياض، دبي"
                className="w-full rounded-xl border border-white/12 bg-[#070B12]/70 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-bold text-[#E2E8F0]">لون الغلاف المفضل</span>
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
              <span className="mb-2 block text-sm font-bold text-[#E2E8F0]">العالم المفضل عند التشغيل</span>
              <div className="grid grid-cols-2 gap-2">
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
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-[#F0C77B] bg-white/10 text-[#F5F2EA]'
                          : 'border-white/10 bg-white/4 text-[#94A3B8] hover:border-white/25'
                      }`}
                    >
                      <span className="truncate">{w.nameAr}</span>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: w.ambientHex }} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/35 bg-red-500/12 px-4 py-2.5 text-sm font-semibold text-red-200">
              {error}
            </p>
          )}

          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <ShieldCheck className="h-4 w-4 text-[#14B8A6]" />
              <span>حجز مجاني بدون بطاقة · يمكنك تعديل اختيارك عند التأكيد</span>
            </div>
            <button type="submit" className="brass-button w-full rounded-xl px-8 py-3.5 text-sm sm:w-auto sm:text-base">
              إصدار بطاقة الحجز التأسيسية
            </button>
          </div>
        </form>
      ) : (
        /* Metallic Foil Founders Reservation Pass */
        <div className="pass-card-bg mx-auto max-w-2xl overflow-hidden rounded-3xl p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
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

          <div className="my-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#D6A24C]/35 bg-[#070A10]/70 p-5 sm:flex-row">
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
              <div className="text-[11px] text-[#94A3B8]">الغلاف المختار</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{enclosureInfo.nameAr}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">العالم المفضل</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{worldInfo.nameAr}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">المدينة</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{reservation.city}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-[11px] text-[#94A3B8]">ترتيب الدفعة</div>
              <div className="font-mono-spec mt-1 font-bold text-[#F0C77B]">#{reservation.slotNumber} / 20</div>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="brass-button flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm"
            >
              <MessageCircle className="h-4 w-4" />
              <span>تأكيد مباشر عبر واتساب</span>
            </a>
            <button
              type="button"
              onClick={() => setReservation(null)}
              className="rounded-xl border border-white/14 bg-white/5 px-5 py-3.5 text-sm font-bold text-[#E2E8F0] transition hover:border-white/30"
            >
              تعديل بيانات الحجز
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
