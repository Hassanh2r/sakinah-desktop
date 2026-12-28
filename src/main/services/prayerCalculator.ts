import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
} from 'adhan';
import { getLocalDateStr } from '@shared/i18n';
import type {
  AppSettings,
  CalculationMethodId,
  DailyPrayerTimes,
  LocationRecord,
  ObligatoryPrayer,
  PrayerName,
} from '@shared/types';

export function buildCalculationParameters(settings: AppSettings): CalculationParameters {
  let params: CalculationParameters;

  switch (settings.calculationMethod) {
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'MoonsightingCommittee':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'Custom':
      params = CalculationMethod.Other();
      params.fajrAngle = settings.customFajrAngle;
      params.ishaAngle = settings.customIshaAngle;
      break;
    default:
      params = CalculationMethod.Egyptian();
  }

  params.madhab = settings.asrMadhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  switch (settings.highLatitudeRule) {
    case 'SeventhOfTheNight':
      params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
      break;
    case 'TwilightAngle':
      params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
      break;
    default:
      params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  params.adjustments.fajr = settings.adjustments.fajr || 0;
  params.adjustments.sunrise = settings.adjustments.sunrise || 0;
  params.adjustments.dhuhr = settings.adjustments.dhuhr || 0;
  params.adjustments.asr = settings.adjustments.asr || 0;
  params.adjustments.maghrib = settings.adjustments.maghrib || 0;
  params.adjustments.isha = settings.adjustments.isha || 0;

  return params;
}

export function getHijriDateInfo(
  date: Date,
  offsetDays = 0,
  timezone?: string
): {
  hijriDateAr: string;
  hijriDateEn: string;
  hijriDay: number;
  hijriMonth: number;
  hijriYear: number;
} {
  const adjusted = new Date(date.getTime() + offsetDays * 86400000);
  const tzOpt = timezone ? { timeZone: timezone } : {};

  let hijriDateAr = '';
  let hijriDateEn = '';
  let hijriDay = 1;
  let hijriMonth = 1;
  let hijriYear = 1448;

  try {
    hijriDateAr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...tzOpt,
    }).format(adjusted);

    hijriDateEn = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...tzOpt,
    }).format(adjusted);

    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      ...tzOpt,
    }).formatToParts(adjusted);

    const dayPart = parts.find((p) => p.type === 'day')?.value;
    const monthPart = parts.find((p) => p.type === 'month')?.value;
    const yearPart = parts.find((p) => p.type === 'year')?.value;
    if (dayPart) hijriDay = parseInt(dayPart, 10) || 1;
    if (monthPart) hijriMonth = parseInt(monthPart, 10) || 1;
    if (yearPart) hijriYear = parseInt(yearPart, 10) || 1448;
  } catch {
    hijriDateAr = adjusted.toDateString();
    hijriDateEn = adjusted.toDateString();
  }

  return { hijriDateAr, hijriDateEn, hijriDay, hijriMonth, hijriYear };
}

/**
 * Parses a YYYY-MM-DD calendar date into a noon UTC Date so adhan computes the exact
 * intended solar date regardless of host local offset.
 */
function dateStrToCalculationDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function calculateDailyPrayers(
  location: LocationRecord,
  settings: AppSettings,
  dateOrStr: Date | string = new Date(),
  now: Date = new Date()
): DailyPrayerTimes {
  const dateStr =
    typeof dateOrStr === 'string'
      ? dateOrStr
      : getLocalDateStr(dateOrStr, location.timezone);

  const calcDate = dateStrToCalculationDate(dateStr);
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildCalculationParameters(settings);
  const pt = new PrayerTimes(coords, calcDate, params);

  const prayers: Record<PrayerName, string> = {
    fajr: pt.fajr.toISOString(),
    sunrise: pt.sunrise.toISOString(),
    dhuhr: pt.dhuhr.toISOString(),
    asr: pt.asr.toISOString(),
    maghrib: pt.maghrib.toISOString(),
    isha: pt.isha.toISOString(),
  };

  const nowMs = now.getTime();
  const order: ObligatoryPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let nextPrayer: ObligatoryPrayer | null = null;
  for (const p of order) {
    if (new Date(prayers[p]).getTime() > nowMs) {
      nextPrayer = p;
      break;
    }
  }

  let currentPrayer: PrayerName | null = null;
  const fullOrder: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (let i = fullOrder.length - 1; i >= 0; i--) {
    const p = fullOrder[i];
    if (nowMs >= new Date(prayers[p]).getTime()) {
      currentPrayer = p;
      break;
    }
  }

  const hijri = getHijriDateInfo(calcDate, settings.hijriOffset, location.timezone);

  return {
    dateStr,
    ...hijri,
    locationNameAr: location.nameAr,
    locationNameEn: location.nameEn,
    calculationMethod: settings.calculationMethod as CalculationMethodId,
    timezone: location.timezone,
    prayers,
    nextPrayer,
    currentPrayer,
  };
}

export function calculateMonthPrayers(
  location: LocationRecord,
  settings: AppSettings,
  year: number,
  month: number // 1-12
): DailyPrayerTimes[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  const results: DailyPrayerTimes[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    results.push(calculateDailyPrayers(location, settings, ds));
  }
  return results;
}

