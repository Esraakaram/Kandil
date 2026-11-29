'use client';

import React, { useState, useEffect } from 'react';
import { Link } from '@/lib/navigation';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  Handshake,
  Users,
  Building,
  Target,
  Sparkles,
  Phone,
  ArrowLeft
} from 'lucide-react';
import { api, getImageUrl } from '@/services/api';

function cleanHtml(html) {
  if (!html || html === 'undefined' || html === 'null') return '';
  let cleaned = String(html)
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<section[^>]*class="[^"]*DiscoverArea[^"]*"[\s\S]*?<\/section>/gi, '')
    .replace(/<div[^>]*id="widgetWrapper"[\s\S]*$/gi, '')
    .replace(/\sclassName=/gi, ' class=')
    .replace(/\sstyle="[^"]*"/gi, '')
    .replace(/\sstyle='[^']*'/gi, '')
    .trim();

  if (cleaned && !/<[a-z][\s\S]*>/i.test(cleaned)) {
    cleaned = cleaned
      .split(/\r?\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${p}</p>`)
      .join('');
  }
  return cleaned;
}

function getYouTubeEmbedUrl(url) {
  if (!url) return 'https://www.youtube.com/embed/5oXlbsDoiPE';
  const trimmed = url.trim();
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|shorts\/|&v=)([^#&?]*).*/;
  const match = trimmed.match(regExp);
  if (match && match[2] && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}`;
  }
  return trimmed;
}

function isPillarTitle(title = '') {
  return (
    title.includes('الثقة') ||
    title.includes('ثقة') ||
    title.includes('التزام') ||
    title.includes('إلتزام') ||
    title.includes('الجودة') ||
    title.includes('جودة') ||
    title.includes('المصداقية') ||
    title.includes('مصداقية')
  );
}

export const WhyUs = () => {
  const [whyUsItems, setWhyUsItems] = useState([]);
  const [coverImage, setCoverImage] = useState('');
  const [videoUrl, setVideoUrl] = useState('https://www.youtube.com/embed/5oXlbsDoiPE');
  const [hotline, setHotline] = useState('19473');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getWhyUs().catch(() => []),
      api.getCoverImages().catch(() => []),
      api.getLandingPage().catch(() => null),
      api.getSocialLinks().catch(() => null)
    ])
      .then(([whyUsRes, coversRes, lpRes, socRes]) => {
        if (Array.isArray(whyUsRes)) {
          setWhyUsItems(whyUsRes);
        }
        if (Array.isArray(coversRes)) {
          const cover = coversRes.find((c) => c.pageName && c.pageName.includes('لماذا قنديل'));
          if (cover && cover.imageName) setCoverImage(getImageUrl(cover.imageName));
        }
        if (lpRes?.videoUrl) {
          setVideoUrl(getYouTubeEmbedUrl(lpRes.videoUrl));
        }
        if (socRes?.socialLinks && Array.isArray(socRes.socialLinks)) {
          const phone = socRes.socialLinks.find((l) => l.type === 6)?.url;
          if (phone) setHotline(phone);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching WhyUs:', err);
        setLoading(false);
      });
  }, []);

  // Split DB items into: Intro (id=1 or "لماذا قنديل"), 4 Core Pillars, and Editorial Sections (Philosophy/Mission/Vision/Custom)
  const introItem =
    whyUsItems.find((i) => i.id === 1 || (i.title || '').includes('لماذا قنديل')) || whyUsItems[0] || null;
  const pillarItems = whyUsItems.filter((i) => i.id !== introItem?.id && isPillarTitle(i.title));
  const editorialItems = whyUsItems.filter(
    (i) => i.id !== introItem?.id && !pillarItems.some((p) => p.id === i.id)
  );

  // Board Leadership
  const boardMembers = [
    {
      title: 'رئيس مجلس الإدارة',
      name: 'م / أشرف بكر قنديل',
      image: '/assets/Images/whyus/fb22a711-1636-41c8-9266-d6530d87f084.jpg',
      points: [
        'خبرة أكثر من 28 عاماً في الهندسة والتشييد',
        'عضو مؤسس جمعية مطوري القاهرة الجديدة',
        'رئيس لجنة اللائحة وميثاق الشرف للمطورين'
      ],
      featured: true
    },
    {
      title: 'نائب رئيس مجلس الإدارة',
      name: 'أ / محمود حلمي محمد',
      image: null,
      points: [
        'عضو مجلس الإدارة',
        'مدير تسويق القطاع الداخلي والخارجي بشركة قنديل للإستثمار العقاري وإدارة المشروعات',
        'استراتيجيات تسويقية متقدمة لأكثر من 20 عاماً'
      ],
      featured: false
    },
    {
      title: 'نائب ثان رئيس مجلس الإدارة',
      name: 'أ / منه الله وحيد علي',
      image: null,
      points: [
        'العضو المنتدب لشركة قنديل للإستثمار العقاري',
        'مديرة المبيعات والتطوير التجاري',
        'محامٍ بالنقض (تخصص عقود عقارية واستثمارية)'
      ],
      featured: false
    }
  ];

  const introFullHtml = cleanHtml(introItem?.fullDescription);
  const introDescHtml = cleanHtml(introItem?.description);

  return (
    <div className="space-y-20 pb-20 bg-gray-50/50">
      {/* 1. Hero Banner */}
      <div className="relative min-h-[340px] md:min-h-[420px] bg-[#26070a] text-white overflow-hidden flex items-center">
        {coverImage && (
          <img
            src={coverImage}
            alt="لماذا قنديل"
            className="absolute inset-0 w-full h-full object-cover filter brightness-40 transition-opacity duration-700 animate-in fade-in"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#26070a] via-[#26070a]/70 to-transparent"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 w-full py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 bg-[#d61c23]/20 border border-[#d61c23]/40 text-[#f59e0b] px-4 py-1.5 rounded-full font-bold text-xs md:text-sm">
              <Sparkles className="w-4 h-4" />
              <span>خبرة تمتد لأكثر من 24 عاماً منذ 2001</span>
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white leading-tight">
              {introItem?.title || 'لماذا قنديل للإستثمار العقاري وإدارة المشروعات؟'}
            </h1>
            <p className="text-gray-200 text-sm md:text-base leading-relaxed">
              {introItem?.description
                ? introItem.description.replace(/<[^>]*>/g, '').trim()
                : 'تاريخ عريق ورؤية حديثة في صدارة التطوير العقاري وبناء المجتمعات السكنية الراقية بالقاهرة الجديدة ومدينة الشروق.'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Main Company Overview (Dynamic from DB Intro Item #1) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-3xl p-6 sm:p-10 md:p-12 shadow-sm border border-gray-100 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-[#d61c23] font-black text-xs uppercase tracking-wider bg-red-50 px-3 py-1.5 rounded-lg">
              <Building className="w-4 h-4" />
              <span>نبذة عن الشركة ومسيرتها</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 leading-snug">
              {introItem?.quote && introItem.quote !== 'undefined'
                ? introItem.quote
                : 'شركة قنديل للإستثمار العقاري وإدارة المشروعات'}
            </h2>

            {introFullHtml ? (
              <div
                className="article-content prose max-w-none text-gray-600 text-sm sm:text-base leading-relaxed text-right"
                dangerouslySetInnerHTML={{ __html: introFullHtml }}
              />
            ) : (
              <div className="space-y-4 text-gray-600 text-sm sm:text-base leading-relaxed">
                {introDescHtml && (
                  <div
                    className="article-content prose max-w-none text-gray-700 font-medium"
                    dangerouslySetInnerHTML={{ __html: introDescHtml }}
                  />
                )}
                <p>
                  تأسست <strong>شركة قنديل للإستثمار العقاري وإدارة المشروعات</strong> في عام <strong>2001</strong> بخبرة تزيد عن <strong>24 عاماً</strong> في مجال الاستثمار العقاري، حيث قامت بتسليم أكثر من <strong>40 مشروعاً في التجمع الخامس</strong> و<strong>28 مشروعاً في مدينة الشروق</strong> بتصميمات هندسية فريدة تجمع بين الكلاسيكية الفخمة والحداثة العصرية.
                </p>
                <p>
                  تركز الشركة حالياً على التوسع في أرقى أحياء <strong>القاهرة الجديدة</strong>، خاصة في مناطق واعدة ذات مستقبل استثماري رفيع مثل: <strong>النرجس الجديدة</strong>، <strong>النورث هاوس</strong>، و<strong>بيت الوطن</strong>.
                </p>
                <p className="p-4 bg-red-50/70 border-r-4 border-[#d61c23] rounded-l-xl text-gray-800 font-medium">
                  جميع مشاريع الشركة <strong>مقاومة للزلازل</strong> ومصممة وفق أحدث الأكواد الإنشائية المعتمدة، مما يعكس التزامنا الأبدي بمعايير الأمان والجودة العالمية.
                </p>
              </div>
            )}

            {/* Quick stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
              <div className="bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                <span className="block text-2xl sm:text-3xl font-black text-[#d61c23] font-mono">+24</span>
                <span className="text-xs font-bold text-gray-600">عاماً من الخبرة</span>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                <span className="block text-2xl sm:text-3xl font-black text-[#d61c23] font-mono">+68</span>
                <span className="text-xs font-bold text-gray-600">مشروعاً تم تسليمها</span>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                <span className="block text-2xl sm:text-3xl font-black text-[#d61c23] font-mono">100%</span>
                <span className="text-xs font-bold text-gray-600">تنفيذ بأيدينا</span>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                <span className="block text-2xl sm:text-3xl font-black text-[#d61c23] font-mono">100%</span>
                <span className="text-xs font-bold text-gray-600">مقاومة للزلازل</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden shadow-xl border border-gray-100 bg-white group h-[320px] sm:h-[380px] md:h-[420px]">
              <img
                src={
                  introItem?.imageUrl
                    ? getImageUrl(introItem.imageUrl)
                    : '/uploads/c0e82ea2-2b62-4d93-9803-d29ef73ac030.png'
                }
                alt={introItem?.title || 'شركة قنديل للاستثمار العقاري'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Board of Directors / Leadership */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 text-[#d61c23] font-black text-xs uppercase tracking-wider bg-red-50 px-3 py-1.5 rounded-lg mb-2">
            <Users className="w-4 h-4" />
            <span>القيادة ورؤية المستقبل</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 mb-3">
            مجلس الإدارة
          </h2>
          <p className="text-gray-500 text-sm">
            كفاءات هندسية واستثمارية تقود مسيرة النجاح وبناء الثقة على مدار عقود.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {boardMembers.map((member, idx) => (
            <div
              key={idx}
              className={`rounded-3xl p-6 sm:p-8 transition-all flex flex-col justify-between ${
                member.featured
                  ? 'bg-gradient-to-b from-[#26070a] to-[#3a0b10] text-white shadow-xl ring-2 ring-[#d61c23]/40'
                  : 'bg-white text-gray-800 shadow-sm border border-gray-100 hover:shadow-md'
              }`}
            >
              <div>
                <div className="mb-6 flex justify-center">
                  {member.image ? (
                    <div className="relative w-36 h-36 rounded-2xl overflow-hidden border-4 border-[#d61c23] shadow-lg">
                      <img
                        src={member.image}
                        alt={member.name}
                        className="w-full h-full object-cover object-top"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-36 h-36 rounded-2xl bg-gray-100 text-[#d61c23] border-4 border-gray-200 flex flex-col items-center justify-center font-black shadow-inner">
                      <Users className="w-12 h-12 mb-2 text-[#d61c23]" />
                      <span className="text-[11px] text-gray-500 font-bold">قيادة قنديل</span>
                    </div>
                  )}
                </div>

                <div className="text-center mb-6">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full inline-block mb-2 ${
                      member.featured
                        ? 'bg-[#d61c23] text-white'
                        : 'bg-red-50 text-[#d61c23]'
                    }`}
                  >
                    {member.title}
                  </span>
                  <h3
                    className={`text-xl font-black ${
                      member.featured ? 'text-white' : 'text-gray-900'
                    }`}
                  >
                    {member.name}
                  </h3>
                </div>

                <ul className="space-y-3 text-xs sm:text-sm">
                  {member.points.map((pt, pIdx) => (
                    <li
                      key={pIdx}
                      className={`flex items-start gap-2.5 ${
                        member.featured ? 'text-gray-300' : 'text-gray-600'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          member.featured ? 'text-[#f59e0b]' : 'text-[#d61c23]'
                        }`}
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 mt-6 border-t border-gray-100/10 text-center">
                <span className="text-[11px] font-bold text-gray-400">
                  شركة قنديل للإستثمار العقاري
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4, 5, 6+. Dynamic Editorial Sections from Dashboard (Philosophy, Mission, Vision, and any added sections) */}
      {editorialItems.map((sec, idx) => {
        const isImageLeft = idx % 2 === 0;
        const secFullHtml = cleanHtml(sec.fullDescription);
        const secDescHtml = cleanHtml(sec.description);
        const BadgeIcon = idx === 0 ? Award : idx === 1 ? Target : Sparkles;

        return (
          <section key={sec.id} className="max-w-7xl mx-auto px-4">
            <div className="bg-white rounded-3xl p-6 sm:p-10 md:p-12 shadow-sm border border-gray-100 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className={`lg:col-span-5 ${isImageLeft ? 'order-2 lg:order-1' : 'order-2 lg:order-2'}`}>
                <div className="rounded-3xl overflow-hidden shadow-xl border border-gray-100 bg-white group h-[300px] sm:h-[360px] md:h-[400px]">
                  <img
                    src={
                      sec.imageUrl
                        ? getImageUrl(sec.imageUrl)
                        : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={sec.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';
                    }}
                  />
                </div>
              </div>

              <div className={`lg:col-span-7 space-y-5 ${isImageLeft ? 'order-1 lg:order-2' : 'order-1 lg:order-1'}`}>
                <div className="inline-flex items-center gap-2 text-[#d61c23] font-black text-xs uppercase tracking-wider bg-red-50 px-3.5 py-1.5 rounded-full border border-red-100">
                  <BadgeIcon className="w-4 h-4" />
                  <span>{sec.title}</span>
                </div>

                {sec.quote && sec.quote !== 'undefined' && (
                  <h2 className="text-2xl sm:text-3xl font-black text-gray-900 leading-snug">
                    {sec.quote}
                  </h2>
                )}

                {secFullHtml ? (
                  <div
                    className="article-content prose max-w-none text-gray-600 text-sm sm:text-base leading-relaxed text-right"
                    dangerouslySetInnerHTML={{ __html: secFullHtml }}
                  />
                ) : secDescHtml ? (
                  <div
                    className="article-content prose max-w-none text-gray-600 text-sm sm:text-base leading-relaxed text-right"
                    dangerouslySetInnerHTML={{ __html: secDescHtml }}
                  />
                ) : null}
              </div>
            </div>
          </section>
        );
      })}

      {/* 7. Pillars Section: 4 Core Pillars (Dynamic from DB + Clickable to /whyus/[id]) */}
      <section className="bg-white py-16 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[#d61c23] font-black text-xs uppercase tracking-wider block mb-2">
              ثوابتنا الراسخة
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 mb-3">
              الركائز الأساسية لشركة قنديل
            </h2>
            <p className="text-gray-500 text-sm">
              مبادئ مهنية وأخلاقية وضعناها كدستور عمل متكامل منذ أول يوم عمل لنا — اضغط على أي ركيزة لقراءة التفاصيل الكاملة.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {pillarItems.map((pillar) => {
              const t = pillar.title || '';
              const IconComp =
                t.includes('الثقة') || t.includes('ثقة')
                  ? ShieldCheck
                  : t.includes('التزام') || t.includes('إلتزام')
                  ? CheckCircle2
                  : t.includes('الجودة') || t.includes('جودة')
                  ? Award
                  : Handshake;
              const plainDesc = (pillar.description || '').replace(/<[^>]*>/g, '').trim();

              return (
                <Link
                  key={pillar.id}
                  to={`/whyus/${pillar.id}`}
                  className="bg-gray-50 hover:bg-white rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 border border-gray-100 text-center transition-all group overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {pillar.imageUrl ? (
                      <div className="relative h-36 bg-slate-900 overflow-hidden">
                        <img
                          src={getImageUrl(pillar.imageUrl)}
                          alt={pillar.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-12 h-12 rounded-2xl bg-white text-[#d61c23] shadow-md flex items-center justify-center border border-red-50 group-hover:bg-[#d61c23] group-hover:text-white transition-colors">
                          <IconComp className="w-6 h-6" />
                        </div>
                      </div>
                    ) : (
                      <div className="pt-8">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#d61c23]/10 text-[#d61c23] flex items-center justify-center group-hover:scale-110 transition-transform">
                          <IconComp className="w-8 h-8" />
                        </div>
                      </div>
                    )}

                    <div className={`px-6 ${pillar.imageUrl ? 'pt-8 pb-4' : 'py-5'}`}>
                      <h3 className="text-xl font-black text-gray-900 group-hover:text-[#d61c23] transition-colors mb-2">
                        {pillar.title}
                      </h3>
                      <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-3">
                        {plainDesc}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d61c23] group-hover:gap-2.5 transition-all">
                      <span>اقرأ التفاصيل الكاملة</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Corporate Video Tour */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">
            جولة تعريفية داخل مشروعات قنديل
          </h2>
          <p className="text-gray-500 text-sm">
            شاهد على أرض الواقع معايير التشطيب الفندقي والتصميمات المعمارية الراقية.
          </p>
        </div>

        <div className="rounded-3xl overflow-hidden shadow-2xl max-w-4xl mx-auto aspect-video bg-black">
          <iframe
            src={videoUrl}
            title="فيديو شركة قنديل"
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          ></iframe>
        </div>
      </section>

      {/* 9. Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 text-center">
        <div className="bg-gradient-to-r from-[#d61c23] to-[#991b1b] text-white p-10 md:p-14 rounded-3xl shadow-xl">
          <h3 className="text-2xl md:text-3xl font-black mb-3">
            هل تبحث عن مستشارك العقاري الموثوق في القاهرة الجديدة؟
          </h3>
          <p className="text-white/80 text-sm md:text-base max-w-2xl mx-auto mb-8">
            فريق استشاري قنديل متاح على مدار الساعة للإجابة على كافة استفساراتكم وتقديم أنسب خطط السداد والاستثمار.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link
              to="/callus"
              className="px-8 py-3.5 rounded-full bg-[#f59e0b] hover:bg-[#d97706] text-[#26070a] font-black text-sm shadow transition-all hover:scale-105"
            >
              تواصل معنا الآن
            </Link>
            <a
              href={`tel:${hotline}`}
              className="px-8 py-3.5 rounded-full bg-white/10 hover:bg-white text-white hover:text-[#d61c23] font-bold text-sm border border-white/20 transition-all flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>اتصل بالخط الساخن: {hotline}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default WhyUs;
