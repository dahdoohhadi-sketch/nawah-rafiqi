import React, { useState } from 'react';
import { Camera, Expand, X } from 'lucide-react';
import { REAL_PHOTOS, type RealPhotoItem } from '../types';

export const RealGallerySection: React.FC = () => {
  const [activePhoto, setActivePhoto] = useState<RealPhotoItem | null>(null);

  return (
    <div id="real-gallery" className="mb-14">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#D6A24C]/35 bg-[#D6A24C]/10 px-3 py-1 text-[11px] font-bold text-[#F0C77B]">
            <Camera className="h-3.5 w-3.5" />
            <span>صور حقيقية من أرض الواقع</span>
          </div>
          <h3 className="text-2xl font-black tracking-tight text-[#F5F2EA] sm:text-3xl">
            من الواقع — لقطات حقيقية من جهاز نواة V1.1
          </h3>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
          الصورة الفعلية للوحة التجريبية أثناء تشغيل شاشة «المجلس العربي» — المرجع البصري المباشر لمطابقة كل تفصيل في المجسم ثلاثي الأبعاد.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-12">
        {REAL_PHOTOS.map((photo) => (
          <div
            key={photo.id}
            className={`glass-panel group overflow-hidden rounded-3xl ${
              REAL_PHOTOS.length === 1 ? 'md:col-span-12 md:grid md:grid-cols-12 md:items-center' : 'md:col-span-6'
            }`}
          >
            <button
              type="button"
              onClick={() => setActivePhoto(photo)}
              className={`relative block w-full overflow-hidden bg-[#0A0E16] text-right ${
                REAL_PHOTOS.length === 1 ? 'md:col-span-7' : ''
              }`}
              aria-label={`تكبير صورة: ${photo.titleAr}`}
            >
              <img
                src={photo.src}
                alt={photo.titleAr}
                className="aspect-[4/3] w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]"
                loading="lazy"
              />
              <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-[#080C14]/82 px-3 py-1 text-[11px] font-bold text-[#F0C77B] backdrop-blur-md">
                {photo.tagAr}
              </span>
              <span className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#080C14]/75 text-[#F5F2EA] backdrop-blur-md transition group-hover:border-[#D6A24C]/65 group-hover:text-[#F0C77B]">
                <Expand className="h-4 w-4" />
              </span>
            </button>

            <div className={`p-5 sm:p-7 ${REAL_PHOTOS.length === 1 ? 'md:col-span-5' : ''}`}>
              <h4 className="text-lg font-black text-[#F5F2EA] sm:text-xl">{photo.titleAr}</h4>
              <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{photo.captionAr}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['2.8" TFT Touch', 'ESP32', 'USB-C', '320×240 Native'].map((chip) => (
                  <span
                    key={chip}
                    className="font-mono-spec rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#CBD5E1]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-[11px] text-[#64748B]">
                يمكنك إضافة صور الغلاف المطبوع 3D والتغليف بسهولة في مصفوفة <span className="font-mono-spec">REAL_PHOTOS</span>.
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox modal */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setActivePhoto(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="glass-panel relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              aria-label="إغلاق الصورة"
              className="absolute left-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#080C14]/85 text-[#F5F2EA] transition hover:border-[#D6A24C]"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={activePhoto.src}
              alt={activePhoto.titleAr}
              className="max-h-[76vh] w-full object-contain bg-[#06090F]"
            />
            <div className="border-t border-white/10 p-4 text-right sm:p-5">
              <div className="text-base font-black text-[#F5F2EA]">{activePhoto.titleAr}</div>
              <p className="mt-1 text-xs text-[#94A3B8] sm:text-sm">{activePhoto.captionAr}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
