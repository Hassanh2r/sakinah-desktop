import type { Language, ObligatoryPrayer, PrayerName, CalculationMethodId } from './types';

export const PRAYER_LABELS: Record<PrayerName, { ar: string; en: string }> = {
  fajr: { ar: 'الفجر', en: 'Fajr' },
  sunrise: { ar: 'الشروق', en: 'Sunrise' },
  dhuhr: { ar: 'الظهر', en: 'Dhuhr' },
  asr: { ar: 'العصر', en: 'Asr' },
  maghrib: { ar: 'المغرب', en: 'Maghrib' },
  isha: { ar: 'العشاء', en: 'Isha' },
};

export const CALCULATION_METHOD_LABELS: Record<
  CalculationMethodId,
  { ar: string; en: string; descAr: string; descEn: string }
> = {
  Egyptian: {
    ar: 'الهيئة المصرية العامة للمساحة',
    en: 'Egyptian General Authority of Survey',
    descAr: 'الفجر 19.5° — العشاء 17.5° (المعتمدة في مصر وأفريقيا)',
    descEn: 'Fajr 19.5° — Isha 17.5° (Standard for Egypt & Africa)',
  },
  MuslimWorldLeague: {
    ar: 'رابطة العالم الإسلامي',
    en: 'Muslim World League (MWL)',
    descAr: 'الفجر 18° — العشاء 17°',
    descEn: 'Fajr 18° — Isha 17°',
  },
  UmmAlQura: {
    ar: 'تقويم أم القرى (مكة المكرمة)',
    en: 'Umm Al-Qura University, Makkah',
    descAr: 'الفجر 18.5° — العشاء 90 دقيقة بعد المغرب',
    descEn: 'Fajr 18.5° — Isha 90 min after Maghrib',
  },
  NorthAmerica: {
    ar: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    en: 'Islamic Society of North America (ISNA)',
    descAr: 'الفجر 15° — العشاء 15°',
    descEn: 'Fajr 15° — Isha 15°',
  },
  Karachi: {
    ar: 'جامعة العلوم الإسلامية بكراتشي',
    en: 'University of Islamic Sciences, Karachi',
    descAr: 'الفجر 18° — العشاء 18°',
    descEn: 'Fajr 18° — Isha 18°',
  },
  Dubai: {
    ar: 'دائرة الشؤون الإسلامية بدبي',
    en: 'Dubai',
    descAr: 'الفجر 18.2° — العشاء 18.2°',
    descEn: 'Fajr 18.2° — Isha 18.2°',
  },
  Kuwait: {
    ar: 'الكويت',
    en: 'Kuwait',
    descAr: 'الفجر 18° — العشاء 17.5°',
    descEn: 'Fajr 18° — Isha 17.5°',
  },
  Qatar: {
    ar: 'قطر',
    en: 'Qatar',
    descAr: 'الفجر 18° — العشاء 90 دقيقة بعد المغرب',
    descEn: 'Fajr 18° — Isha 90 min after Maghrib',
  },
  Singapore: {
    ar: 'سنغافورة (MUIS)',
    en: 'Singapore (MUIS)',
    descAr: 'الفجر 20° — العشاء 18°',
    descEn: 'Fajr 20° — Isha 18°',
  },
  Turkey: {
    ar: 'رئاسة الشؤون الدينية التركية (Diyanet)',
    en: 'Turkey (Diyanet)',
    descAr: 'الفجر 18° — العشاء 17°',
    descEn: 'Fajr 18° — Isha 17°',
  },
  Tehran: {
    ar: 'معهد الجيوفيزياء بجامعة طهران',
    en: 'Institute of Geophysics, Tehran',
    descAr: 'الفجر 17.7° — العشاء 14°',
    descEn: 'Fajr 17.7° — Isha 14°',
  },
  MoonsightingCommittee: {
    ar: 'لجنة تحري الهلال العالمية',
    en: 'Moonsighting Committee Worldwide',
    descAr: 'الفجر 18° — العشاء 18°',
    descEn: 'Fajr 18° — Isha 18°',
  },
  Custom: {
    ar: 'إعدادات زوايا مخصصة',
    en: 'Custom Angles',
    descAr: 'تخصيص زاوية الفجر وزاوية العشاء يدوياً',
    descEn: 'Manually configure Fajr and Isha solar angles',
  },
};

export const PRAYER_MOTIVATIONS: Record<
  ObligatoryPrayer,
  { ar: string; en: string }
> = {
  fajr: {
    ar: 'من صلى الصبح فهو في ذمة الله — ابدأ يومك بالسكينة والبركة.',
    en: 'Whoever prays Fajr is under the protection of Allah — begin your day in serenity.',
  },
  dhuhr: {
    ar: 'اترك مشاغل منتصف اليوم للحظات، وجدد قلبك بين يدي الله.',
    en: 'Step away from midday tasks for a few minutes and renew your heart before Allah.',
  },
  asr: {
    ar: 'حافظ على الصلاة الوسطى — استراحة روحية تملأ مساءك بالطمأنينة.',
    en: 'Guard the middle prayer — a peaceful pause that fills your afternoon with calm.',
  },
  maghrib: {
    ar: 'عند غروب الشمس، أقبل على ربك بالشكر والسكينة.',
    en: 'As the sun sets, turn to your Lord in gratitude and tranquility.',
  },
  isha: {
    ar: 'اختم يومك بصلاة العشاء؛ نورٌ وطمأنينة لليلتك.',
    en: 'Conclude your day with Isha — light and peace for your night.',
  },
};

export function toArabicDigits(input: string | number, lang: Language): string {
  const str = String(input);
  if (lang !== 'ar') return str;
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.replace(/\d/g, (d) => map[Number(d)]);
}

export function formatTimeInTimezone(
  iso: string,
  timezone: string,
  lang: Language
): string {
  try {
    const d = new Date(iso);
    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone,
    }).format(d);
  } catch {
    const d = new Date(iso);
    return d.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }
}

export function formatDurationCountdown(ms: number, lang: Language): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const raw = hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  return toArabicDigits(raw, lang);
}

export function getLocalDateStr(date = new Date(), timezone?: string): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      ...(timezone ? { timeZone: timezone } : {}),
    });
    return fmt.format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

