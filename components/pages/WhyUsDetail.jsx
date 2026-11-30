'use client';

import React, { useState, useEffect } from 'react';
import { useParams, Link } from '@/lib/navigation';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  Handshake,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Phone,
  Quote
} from 'lucide-react';
import { api, getImageUrl } from '@/services/api';

function cleanLegacyHtml(html) {
  if (!html || html === 'undefined' || html === 'null') return '';
  let cleaned = String(html)
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<section[^>]*class="[^"]*DiscoverArea[^"]*"[\s\S]*?<\/section>/gi, '')
    .replace(/<div[^>]*id="widgetWrapper"[\s\S]*?<\/div>\s*<\/div>/gi, '')
    .replace(/<div[^>]*id="widgetWrapper"[\s\S]*$/gi, '')
    .replace(/\sclassName=/gi, ' class=')
    .replace(/\sstyle="[^"]*"/gi, '')
    .replace(/\sstyle='[^']*'/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();

  if (!/<[a-z][\s\S]*>/i.test(cleaned)) {
    cleaned = cleaned
      .split(/\r?\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${p}</p>`)
      .join('');
  }
  return cleaned;
}

function getPillarIcon(title = '') {
  if (title.includes('الثقة') || title.includes('ثقة')) return ShieldCheck;
  if (title.includes('التزام') || title.includes('إلتزام')) return CheckCircle2;
  if (title.includes('الجودة') || title.includes('جودة')) return Award;
  if (title.includes('المصداقية') || title.includes('مصداقية')) return Handshake;
  return Sparkles;
}

export const WhyUsDetail = () => {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hotline, setHotline] = useState('19473');

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    Promise.all([
      api.getWhyUs().catch(() => []),
      api.getSocialLinks().catch(() => null)
    ])
      .then(([listRes, socRes]) => {
        if (Array.isArray(listRes)) {
          setAllItems(listRes);
          const found = listRes.find((x) => String(x.id) === String(id));
          setItem(found || null);
        }
        if (socRes?.socialLinks && Array.isArray(socRes.socialLinks)) {
          const phone = socRes.socialLinks.find((l) => l.type === 6)?.url;
          if (phone) setHotline(phone);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center space-y-3">
        <div className="inline-block animate-spin rounded-full h-9 w-9 border-4 border-[#d61c23] border-t-transparent"></div>
        <p className="text-sm text-gray-500 font-bold">جاري تحميل التفاصيل...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-black text-gray-900">القسم غير متوفر</h1>
        <p className="text-sm text-gray-500">لم نتمكن من العثور على الصفحة المطلوبة.</p>
        <Link
          to="/whyus"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#d61c23] text-white font-bold text-xs shadow hover:bg-[#b7151b] transition"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى صفحة لماذا قنديل</span>
        </Link>
      </div>
    );
  }

  const IconComp = getPillarIcon(item.title);
  const cleanQuote = item.quote && item.quote !== 'undefined' && item.quote !== 'null' ? item.quote.trim() : '';
  const cleanDescHtml = cleanLegacyHtml(item.description);
  const cleanFullHtml = cleanLegacyHtml(item.fullDescription);
  const otherItems = allItems
    .filter((x) => String(x.id) !== String(item.id) && !(x.quote || '').startsWith('BOARD'))
    .slice(0, 4);

  return (
    <div className="pb-20 bg-gray-50/50 space-y-12">
      {/* Hero Banner */}
      <div className="relative min-h-[280px] md:min-h-[340px] bg-[#26070a] text-white overflow-hidden flex items-center">
        {item.imageUrl && (
          <img
            src={getImageUrl(item.imageUrl)}
            alt={item.title}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#26070a] via-[#26070a]/75 to-black/30"></div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 w-full py-12 space-y-4">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <Link to="/home" className="hover:text-white transition">الرئيسية</Link>
            <span>/</span>
            <Link to="/whyus" className="hover:text-white transition">لماذا قنديل</Link>
            <span>/</span>
            <span className="text-[#f59e0b] font-bold">{item.title}</span>
          </div>

          <div className="inline-flex items-center gap-2 bg-[#d61c23]/25 border border-[#d61c23]/50 text-[#f59e0b] px-4 py-1.5 rounded-full text-xs font-bold">
            <IconComp className="w-4 h-4" />
            <span>قيم ومبادئ شركة قنديل للاستثمار العقاري</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white leading-tight">
            {item.title}
          </h1>
        </div>
      </div>

      {/* Main Content Card */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {item.imageUrl && (
            <div className="relative w-full h-64 sm:h-80 md:h-[400px] bg-slate-900 overflow-hidden">
              <img
                src={getImageUrl(item.imageUrl)}
                alt={item.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.parentElement.style.display = 'none';
                }}
              />
            </div>
          )}

          <div className="p-6 sm:p-10 md:p-12 space-y-8">
            {/* Quote Highlight */}
            {cleanQuote && (
              <div className="p-6 rounded-2xl bg-gradient-to-l from-red-50 to-orange-50/70 border-r-4 border-[#d61c23] flex items-start gap-4">
                <Quote className="w-7 h-7 text-[#d61c23] shrink-0 mt-0.5 opacity-80" />
                <p className="text-base sm:text-lg font-black text-gray-900 leading-relaxed">
                  {cleanQuote}
                </p>
              </div>
            )}

            {/* Short Description */}
            {cleanDescHtml && (
              <div
                className="article-content prose prose-lg max-w-none text-gray-800 leading-relaxed text-right"
                dangerouslySetInnerHTML={{ __html: cleanDescHtml }}
              />
            )}

            {/* Full Detailed Description */}
            {cleanFullHtml && (
              <div className="pt-6 border-t border-gray-100">
                <div
                  className="article-content prose prose-lg max-w-none text-gray-800 leading-relaxed text-right"
                  dangerouslySetInnerHTML={{ __html: cleanFullHtml }}
                />
              </div>
            )}

            {/* Back & CTA Row */}
            <div className="pt-6 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
              <Link
                to="/whyus"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-600 hover:text-[#d61c23] transition"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة إلى صفحة لماذا قنديل</span>
              </Link>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/unit"
                  className="px-5 py-2.5 rounded-full bg-[#d61c23] hover:bg-[#b7151b] text-white font-bold text-xs shadow transition"
                >
                  تصفح الوحدات المتاحة
                </Link>
                <a
                  href={`tel:${hotline}`}
                  className="px-5 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-[#d61c23]" />
                  <span>الخط الساخن: {hotline}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Other Pillars Navigation */}
      {otherItems.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 space-y-6">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900">
            اكتشف المزيد عن ركائز وقيم قنديل
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {otherItems.map((other) => {
              const OtherIcon = getPillarIcon(other.title);
              return (
                <Link
                  key={other.id}
                  to={`/whyus/${other.id}`}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    {other.imageUrl ? (
                      <div className="h-32 bg-slate-900 overflow-hidden relative">
                        <img
                          src={getImageUrl(other.imageUrl)}
                          alt={other.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      </div>
                    ) : (
                      <div className="h-24 bg-red-50 flex items-center justify-center text-[#d61c23]">
                        <OtherIcon className="w-8 h-8" />
                      </div>
                    )}
                    <div className="p-4 space-y-1.5">
                      <h3 className="font-black text-base text-gray-900 group-hover:text-[#d61c23] transition-colors">
                        {other.title}
                      </h3>
                      <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                        {other.description?.replace(/<[^>]*>/g, '') || ''}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-1 flex items-center gap-1 text-xs font-bold text-[#d61c23]">
                    <span>اقرأ المزيد</span>
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export default WhyUsDetail;
