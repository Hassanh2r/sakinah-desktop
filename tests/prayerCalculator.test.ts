import { describe, expect, it } from 'vitest';
import { calculateDailyPrayers, calculateMonthPrayers, getHijriDateInfo } from '../src/main/services/prayerCalculator';
import { EGYPT_GOVERNORATES, DEFAULT_EGYPT_LOCATION } from '../src/shared/data/egyptLocations';
import { WORLD_CITIES } from '../src/shared/data/worldLocations';
import { DEFAULT_SETTINGS } from '../src/shared/defaults';
import type { LocationRecord } from '../src/shared/types';

describe('Prayer Calculation Engine & Location Coverage', () => {
  it('covers all 27 Egyptian governorates with valid coordinates', () => {
    expect(EGYPT_GOVERNORATES.length).toBe(27);
    const govIds = new Set(EGYPT_GOVERNORATES.map((g) => g.id));
    expect(govIds.size).toBe(27);

    for (const gov of EGYPT_GOVERNORATES) {
      expect(gov.cities.length).toBeGreaterThan(0);
      for (const city of gov.cities) {
        expect(city.lat).toBeGreaterThan(21);
        expect(city.lat).toBeLessThan(33);
        expect(city.lng).toBeGreaterThan(24);
        expect(city.lng).toBeLessThan(38);
      }
    }
  });

  it('produces distinct prayer times for different Egyptian cities (not generic governorate timetable)', () => {
    const cairo = calculateDailyPrayers(DEFAULT_EGYPT_LOCATION, DEFAULT_SETTINGS, '2026-06-15');
    const aswanLoc: LocationRecord = {
      ...DEFAULT_EGYPT_LOCATION,
      id: 'eg-aswan',
      nameAr: 'أسوان',
      nameEn: 'Aswan',
      latitude: 24.0889,
      longitude: 32.8998,
    };
    const matrouhLoc: LocationRecord = {
      ...DEFAULT_EGYPT_LOCATION,
      id: 'eg-matrouh',
      nameAr: 'مرسى مطروح',
      nameEn: 'Marsa Matrouh',
      latitude: 31.3543,
      longitude: 27.2373,
    };

    const aswan = calculateDailyPrayers(aswanLoc, DEFAULT_SETTINGS, '2026-06-15');
    const matrouh = calculateDailyPrayers(matrouhLoc, DEFAULT_SETTINGS, '2026-06-15');

    // Matrouh is significantly west of Cairo -> later Dhuhr
    expect(new Date(matrouh.prayers.dhuhr).getTime()).toBeGreaterThan(
      new Date(cairo.prayers.dhuhr).getTime() + 10 * 60_000
    );
    // Aswan is east/south of Cairo -> earlier Dhuhr
    expect(new Date(aswan.prayers.dhuhr).getTime()).toBeLessThan(
      new Date(cairo.prayers.dhuhr).getTime()
    );
  });

  it('calculates accurate prayer times from manual coordinates (Qena example)', () => {
    const qena: LocationRecord = {
      id: 'manual-qena',
      nameAr: 'قنا',
      nameEn: 'Qena',
      countryCode: 'EG',
      countryNameAr: 'مصر',
      countryNameEn: 'Egypt',
      cityAr: 'قنا',
      cityEn: 'Qena',
      latitude: 26.1551,
      longitude: 32.716,
      timezone: 'Africa/Cairo',
      source: 'manual_coords',
      isActive: true,
    };

    const res = calculateDailyPrayers(qena, DEFAULT_SETTINGS, '2026-03-20');
    const times = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
    for (let i = 1; i < times.length; i++) {
      expect(new Date(res.prayers[times[i]]).getTime()).toBeGreaterThan(
        new Date(res.prayers[times[i - 1]]).getTime()
      );
    }
  });

  it('updates schedule when calculation method or Asr madhab changes', () => {
    const egyptian = calculateDailyPrayers(DEFAULT_EGYPT_LOCATION, DEFAULT_SETTINGS, '2026-05-01');
    const isna = calculateDailyPrayers(
      DEFAULT_EGYPT_LOCATION,
      { ...DEFAULT_SETTINGS, calculationMethod: 'NorthAmerica' },
      '2026-05-01'
    );
    const hanafi = calculateDailyPrayers(
      DEFAULT_EGYPT_LOCATION,
      { ...DEFAULT_SETTINGS, asrMadhab: 'Hanafi' },
      '2026-05-01'
    );

    // ISNA Fajr angle (15°) is later than Egyptian (19.5°)
    expect(new Date(isna.prayers.fajr).getTime()).toBeGreaterThan(
      new Date(egyptian.prayers.fajr).getTime()
    );
    // Hanafi Asr is later than Shafi Asr
    expect(new Date(hanafi.prayers.asr).getTime()).toBeGreaterThan(
      new Date(egyptian.prayers.asr).getTime() + 20 * 60_000
    );
  });

  it('applies manual minute adjustments precisely', () => {
    const base = calculateDailyPrayers(DEFAULT_EGYPT_LOCATION, DEFAULT_SETTINGS, '2026-04-10');
    const adjusted = calculateDailyPrayers(
      DEFAULT_EGYPT_LOCATION,
      {
        ...DEFAULT_SETTINGS,
        adjustments: { ...DEFAULT_SETTINGS.adjustments, fajr: 5, maghrib: -3 },
      },
      '2026-04-10'
    );

    expect(
      Math.round((new Date(adjusted.prayers.fajr).getTime() - new Date(base.prayers.fajr).getTime()) / 60000)
    ).toBe(5);
    expect(
      Math.round(
        (new Date(adjusted.prayers.maghrib).getTime() - new Date(base.prayers.maghrib).getTime()) / 60000
      )
    ).toBe(-3);
  });

  it('supports worldwide cities & monthly timetable calculation', () => {
    expect(WORLD_CITIES.length).toBeGreaterThanOrEqual(40);
    const london = WORLD_CITIES.find((c) => c.id === 'gb-london')!;
    const month = calculateMonthPrayers(
      {
        id: london.id,
        nameAr: london.cityAr,
        nameEn: london.cityEn,
        countryCode: london.countryCode,
        countryNameAr: london.countryNameAr,
        countryNameEn: london.countryNameEn,
        cityAr: london.cityAr,
        cityEn: london.cityEn,
        latitude: london.lat,
        longitude: london.lng,
        timezone: london.timezone,
        source: 'world_db',
        isActive: true,
      },
      { ...DEFAULT_SETTINGS, calculationMethod: 'MuslimWorldLeague' },
      2026,
      2
    );
    expect(month.length).toBe(28);
  });

  it('computes Hijri dates with offset adjustment', () => {
    const base = getHijriDateInfo(new Date('2026-06-15T12:00:00Z'), 0, 'Africa/Cairo');
    const plusOne = getHijriDateInfo(new Date('2026-06-15T12:00:00Z'), 1, 'Africa/Cairo');
    expect(base.hijriDateAr.length).toBeGreaterThan(5);
    expect(base.hijriYear).toBeGreaterThanOrEqual(1447);
    expect(plusOne.hijriDateAr).not.toBe(base.hijriDateAr);
  });
});

