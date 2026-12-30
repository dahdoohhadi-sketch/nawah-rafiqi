import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Loader2, MessageCircle, ShieldCheck } from 'lucide-react';
import {
  ENCLOSURES,
  FORMSUBMIT_ALIAS,
  PRICE_OPTIONS,
  WHATSAPP_NUMBER,
  WORLDS,
  type EnclosureId,
  type InterestSubmission,
  type WorldId,
} from '../types';
import { piezo } from '../audio/piezoAudio';

interface InterestSectionProps {
  selectedEnclosure: EnclosureId;
  selectedWorld: WorldId;
  onSelectEnclosure: (id: EnclosureId) => void;
  onSelectWorld: (id: WorldId) => void;
}

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

const SUBMIT_TIMEOUT_MS = 15_000;

export const InterestSection: React.FC<InterestSectionProps> = ({
  selectedEnclosure,
  selectedWorld,
  onSelectEnclosure,
  onSelectWorld,
}) => {
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [priceOption, setPriceOption] = useState('');
  const [favoriteFeature, setFavoriteFeature] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const [submission, setSubmission] = useState<InterestSubmission | null>(null);

  const submittingRef = useRef(false);
  const activeControllerRef = useRef<AbortController | null>(null);
  const activeTimeoutRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (activeTimeoutRef.current !== null) {
        window.clearTimeout(activeTimeoutRef.current);
        activeTimeoutRef.current = null;
      }
      if (activeControllerRef.current) {
        activeControllerRef.current.abort();
        activeControllerRef.current = null;
      }
    };
  }, []);

  const buildWhatsappUrl = (payload: Omit<InterestSubmission, 'whatsappUrl'>) => {
    const enc = ENCLOSURES.find((item) => item.id === payload.enclosure)!;
    const wld = WORLDS.find((item) => item.id === payload.world)!;
    const lines = [
      'مرحباً، أود تسجيل اهتمامي بجهاز *نواة · رفيقي V1.1* (المنتج قيد التطوير):',
      `• الاسم: ${payload.name}`,
      `• رقم واتساب: ${payload.whatsapp}`,
      `• المدينة: ${payload.city}`,
      `• اللون المفضل: ${enc.nameAr}`,
      `• العالم المفضل: ${wld.nameAr}`,
      `• السعر المناسب من رأيي: ${payload.priceOption}`,
    ];
    if (payload.favoriteFeature) {
      lines.push(`• أكثر ميزة تهمني: ${payload.favoriteFeature}`);
    }
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const submitForm = async () => {
    if (submittingRef.current || submitState === 'submitting') return;

    // Honeypot check against automated bots
    if (honeypot.trim() !== '') {
      return;
    }

    if (name.trim().length < 2) {
      setValidationError('يرجى كتابة الاسم.');
      return;
    }
    if (whatsapp.trim().length < 6) {
      setValidationError('يرجى كتابة رقم واتساب صحيح.');
      return;
    }
    if (city.trim().length < 2) {
      setValidationError('يرجى تحديد المدينة.');
      return;
    }
    if (!priceOption) {
      setValidationError('يرجى اختيار إجابة لسؤال: ما السعر الذي تراه مناسباً؟');
      return;
    }

    submittingRef.current = true;
    setValidationError(null);
    setSubmitErrorMsg(null);
    setSubmitState('submitting');

    const enc = ENCLOSURES.find((item) => item.id === selectedEnclosure)!;
    const wld = WORLDS.find((item) => item.id === selectedWorld)!;
    const cleanFeature = favoriteFeature.trim();

    const recordBase = {
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      city: city.trim(),
      enclosure: selectedEnclosure,
      world: selectedWorld,
      priceOption,
      favoriteFeature: cleanFeature,
    };
    const whatsappUrl = buildWhatsappUrl(recordBase);

    const controller = new AbortController();
    activeControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SUBMIT_TIMEOUT_MS);
    activeTimeoutRef.current = timeoutId;

    try {
      const resp = await fetch(`https://formsubmit.co/ajax/${FORMSUBMIT_ALIAS}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          _subject: 'تسجيل اهتمام جديد — نواة · رفيقي V1.1',
          _template: 'table',
          _honey: honeypot,
          'الاسم': recordBase.name,
          'واتساب': recordBase.whatsapp,
          'المدينة': recordBase.city,
          'اللون المفضل': enc.nameAr,
          'العالم المفضل': wld.nameAr,
          'السعر المناسب': recordBase.priceOption,
          'أكثر ميزة تهمه': cleanFeature || 'لم يُحدد',
        }),
      });

      const data = (await resp.json().catch(() => null)) as { success?: string | boolean; message?: string } | null;

      if (timedOut) {
        throw new DOMException('Request timed out', 'AbortError');
      }
      if (unmountedRef.current) return;

      const isStrictSuccess = resp.ok && (data?.success === true || data?.success === 'true');

      if (!isStrictSuccess) {
        setSubmission({ ...recordBase, whatsappUrl });
        setSubmitState('error');
        setSubmitErrorMsg(
          'تعذّر إرسال النموذج تلقائياً في الوقت الحالي، لذلك لم تُحفظ بياناتك عبر البريد بعد. يمكنك إرسالها مباشرة عبر زر واتساب بالأسفل أو إعادة المحاولة.',
        );
        return;
      }

      setSubmission({ ...recordBase, whatsappUrl });
      setSubmitState('success');
      piezo.playSuccess();
    } catch {
      if (unmountedRef.current) return;
      setSubmission({ ...recordBase, whatsappUrl });
      setSubmitState('error');
      setSubmitErrorMsg(
        timedOut
          ? 'الإرسال تأخر ولم نتأكد من وصوله'
          : 'حدث خطأ في الاتصال ولم يصل النموذج عبر البريد. يمكنك إرسال اهتمامك مباشرة عبر زر واتساب بالأسفل أو إعادة المحاولة.',
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (activeTimeoutRef.current === timeoutId) {
        activeTimeoutRef.current = null;
      }
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      submittingRef.current = false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitForm();
  };

  const handleResetForm = () => {
    setSubmitState('idle');
    setSubmitErrorMsg(null);
    setValidationError(null);
  };

  const enclosureInfo = ENCLOSURES.find((item) => item.id === (submission?.enclosure ?? selectedEnclosure))!;
  const worldInfo = WORLDS.find((item) => item.id === (submission?.world ?? selectedWorld))!;

  return (
    <section id="interest" className="scroll-section relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-10 text-center">
        <p className="font-mono-spec mb-2.5 text-xs font-semibold tracking-[0.2em] text-[#F0C77B]">
          INTEREST CHECK
        </p>
        <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-5xl">
          سجّل اهتمامك
        </h2>
        <p className="mx-auto mt-3.5 max-w-2xl text-base leading-relaxed text-[#CBD5E1]">
          المنتج حالياً قيد التطوير ونقيس اهتمام الناس قبل التصنيع.
          التسجيل <span className="font-bold text-[#F0C77B]">مجاني، دون دفع أو التزام</span>.
        </p>
      </div>

      {submitState !== 'success' ? (
        <form
          onSubmit={handleSubmit}
          className="glass-panel mx-auto max-w-3xl rounded-3xl p-5 sm:p-8 lg:p-10"
          noValidate
        >
          {/* Honeypot anti-spam field hidden from humans */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="interest-honey">لا تملأ هذا الحقل</label>
            <input
              id="interest-honey"
              name="_honey"
              type="text"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="interest-name" className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">
                الاسم
              </label>
              <input
                id="interest-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد العلي"
                className="min-h-[48px] w-full rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-base text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <label htmlFor="interest-whatsapp" className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">
                واتساب
              </label>
              <input
                id="interest-whatsapp"
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+963 9XX XXX XXX"
                dir="ltr"
                className="min-h-[48px] w-full rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-right text-base text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div>
              <label htmlFor="interest-city" className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">
                المدينة
              </label>
              <input
                id="interest-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="مثال: حلب، دمشق، الرياض"
                className="min-h-[48px] w-full rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-base text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">اللون</span>
              <div className="grid grid-cols-3 gap-2.5">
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
                      className={`flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                        active
                          ? 'border-[#F0C77B] bg-[#D6A24C]/16 text-[#F5F2EA]'
                          : 'border-white/10 bg-white/4 text-[#CBD5E1] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full border-2"
                        style={{ backgroundColor: enc.swatchBody, borderColor: enc.swatchBezel }}
                      />
                      <span className="text-xs font-bold leading-tight sm:text-sm">{enc.nameAr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <span className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">العالم المفضل</span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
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
                      className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                        active
                          ? 'border-[#F0C77B] bg-white/12 text-[#F5F2EA]'
                          : 'border-white/10 bg-white/4 text-[#CBD5E1] hover:border-white/25'
                      }`}
                    >
                      <span className="leading-tight">{w.id === 'pixel' ? 'الغرفة 8-bit' : w.nameAr}</span>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: w.ambientHex }} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price sensitivity question with [TODO] values + لن أشتريه */}
            <div className="sm:col-span-2">
              <span className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">
                ما السعر الذي تراه مناسباً؟
              </span>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {PRICE_OPTIONS.map((opt) => {
                  const active = priceOption === opt.label;
                  const isWontBuy = opt.id === 'wont-buy';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setPriceOption(opt.label);
                        piezo.playTick();
                      }}
                      className={`flex min-h-[48px] items-center justify-between rounded-xl border px-4 py-3 text-right text-sm font-bold transition sm:text-base ${
                        isWontBuy ? 'sm:col-span-2' : ''
                      } ${
                        active
                          ? 'border-[#F0C77B] bg-[#D6A24C]/18 text-[#F5F2EA]'
                          : 'border-white/10 bg-white/4 text-[#CBD5E1] hover:border-white/25'
                      }`}
                    >
                      <span className={isWontBuy ? '' : 'font-mono-spec'}>{opt.label}</span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active ? 'border-[#F0C77B] bg-[#D6A24C] text-[#090C12]' : 'border-white/25'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional favorite feature question */}
            <div className="sm:col-span-2">
              <label htmlFor="interest-feature" className="mb-2 block text-sm font-bold text-[#E2E8F0] sm:text-base">
                ما أكثر ميزة تهمك؟ <span className="text-sm font-normal text-[#94A3B8]">(اختياري)</span>
              </label>
              <textarea
                id="interest-feature"
                rows={2}
                value={favoriteFeature}
                onChange={(e) => setFavoriteFeature(e.target.value)}
                placeholder="مثال: الرفيق التفاعلي، ستريم ديك، مواقيت الصلاة، المهام..."
                className="min-h-[76px] w-full resize-none rounded-xl border border-white/12 bg-[#070B12]/75 px-4 py-3 text-base text-[#F5F2EA] placeholder:text-[#64748B] outline-none transition focus:border-[#D6A24C]"
              />
            </div>
          </div>

          {validationError && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-amber-400/40 bg-amber-500/12 px-4 py-3 text-sm font-semibold text-amber-200"
            >
              {validationError}
            </p>
          )}

          {submitState === 'error' && submitErrorMsg && (
            <div
              role="alert"
              data-testid="interest-error"
              className="mt-5 rounded-2xl border border-red-500/45 bg-red-500/12 p-4 text-right"
            >
              <div className="flex items-start gap-2.5 text-sm font-bold leading-relaxed text-red-100 sm:text-base">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
                <span>{submitErrorMsg}</span>
              </div>
              {submission && (
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <a
                    href={submission.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-5 py-3 text-sm font-extrabold text-[#052E16] transition hover:bg-[#16A34A] hover:text-white"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span>إرسال عبر واتساب</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void submitForm()}
                    className="min-h-[46px] rounded-xl border border-white/15 bg-white/6 px-5 py-3 text-sm font-bold text-[#F5F2EA] hover:border-white/30"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-col items-stretch gap-3">
            <button
              type="submit"
              disabled={submitState === 'submitting'}
              aria-busy={submitState === 'submitting'}
              className="brass-button flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-base disabled:opacity-75"
            >
              {submitState === 'submitting' ? (
                <>
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
                  <span>جارٍ الإرسال، قد يستغرق بضع ثوانٍ</span>
                </>
              ) : (
                <span>سجّل اهتمامك</span>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-center text-sm text-[#94A3B8]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#14B8A6]" />
              <span>نستخدم بياناتك للتواصل معك بخصوص المنتج فقط</span>
            </div>
          </div>
        </form>
      ) : (
        <div
          data-testid="interest-success"
          className="glass-panel mx-auto max-w-2xl rounded-3xl border border-[#14B8A6]/45 p-6 sm:p-9"
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <h3 className="text-2xl font-black text-[#F5F2EA] sm:text-3xl">
                وصلنا اهتمامك، شكراً لك
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                أهلاً <span className="font-bold text-[#F5F2EA]">{submission?.name}</span> — تم إرسال بياناتك بنجاح.
                سنتواصل معك عند توفر تحديثات أو تفاصيل جديدة حول تطوير الجهاز.
              </p>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#14B8A6]/45 bg-[#14B8A6]/15 text-[#5EEAD4]">
              <Check className="h-6 w-6" />
            </span>
          </div>

          <div className="my-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-xs text-[#94A3B8]">اللون</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{enclosureInfo.nameAr}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-xs text-[#94A3B8]">العالم</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{worldInfo.nameAr}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-xs text-[#94A3B8]">المدينة</div>
              <div className="mt-1 font-bold text-[#F5F2EA]">{submission?.city}</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/4 p-3">
              <div className="text-xs text-[#94A3B8]">السعر المناسب</div>
              <div className="mt-1 font-bold text-[#F0C77B]">{submission?.priceOption}</div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {submission && (
              <a
                href={submission.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-5 py-3 text-sm font-extrabold text-[#052E16] transition hover:bg-[#16A34A] hover:text-white"
              >
                <MessageCircle className="h-5 w-5" />
                <span>تواصل عبر واتساب</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleResetForm}
              className="min-h-[48px] rounded-xl border border-white/15 bg-white/6 px-5 py-3 text-sm font-bold text-[#F5F2EA] transition hover:border-white/30"
            >
              تعديل البيانات
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
