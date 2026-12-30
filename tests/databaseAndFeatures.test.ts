import { describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createSakinahDatabase } from '../src/main/db/database';
import { SakinahRepository } from '../src/main/db/repository';
import { QuranDataService } from '../src/main/services/quranService';
import { AZKAR_DATA } from '../src/shared/data/azkarData';
import { DAILY_INSPIRATIONS } from '../src/shared/data/inspirationsData';
import { toArabicDigits, formatDurationCountdown } from '../src/shared/i18n';

describe('Database Persistence, Verified Islamic Content & Arabic RTL Utilities', () => {
  it('persists settings, prayers, azkar, tasbeeh, quran, and goals to disk SQLite and restores cleanly', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sakinah-test-'));
    const dbPath = path.join(tmpDir, 'sakinah.db');

    // Session 1: write real user activity
    const db1 = await createSakinahDatabase(dbPath);
    const repo1 = new SakinahRepository(db1);

    repo1.updateSettings({ protectionDurationMinutes: 15, dailyQuranGoalPages: 5, language: 'ar' });
    repo1.logPrayer({
      dateStr: '2026-06-15',
      prayerName: 'fajr',
      status: 'prayed',
      onTime: true,
      prayedAt: '2026-06-15T04:00:00.000Z',
    });
    repo1.incrementTasbeeh('tasbeeh-subhanallah', 33, '2026-06-15');
    repo1.saveQuranProgress(
      { surahNumber: 2, ayahNumber: 255, pageNumber: 42, pagesDelta: 3, completedSurah: 1 },
      '2026-06-15'
    );
    repo1.addQuranBookmark({ surahNumber: 2, ayahNumber: 255, pageNumber: 42, note: 'آية الكرسي' });
    repo1.updateQada('fajr', 2, 1);
    db1.close();

    // Session 2: reopen SQLite file from disk
    const db2 = await createSakinahDatabase(dbPath);
    const repo2 = new SakinahRepository(db2);

    expect(repo2.getSettings().protectionDurationMinutes).toBe(15);
    expect(repo2.getSettings().dailyQuranGoalPages).toBe(5);
    expect(repo2.getPrayerLogs('2026-06-15', '2026-06-15')[0].status).toBe('prayed');
    expect(repo2.getTasbeehItems('2026-06-15').find((t) => t.id === 'tasbeeh-subhanallah')?.todayCount).toBe(33);
    expect(repo2.getQuranProgress('2026-06-15').ayahNumber).toBe(255);
    expect(repo2.getQuranProgress('2026-06-15').completedSurahs).toContain(1);
    expect(repo2.getQuranBookmarks().length).toBe(1);
    expect(repo2.getQadaRecords().find((q) => q.prayerName === 'fajr')?.remainingCount).toBe(2);

    db2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('loads verified offline Uthmani Quran (114 Surahs, 6236 Ayahs) with Tafsir and fast offline search', () => {
    const quran = new QuranDataService(path.join(process.cwd(), 'resources'));
    const meta = quran.getMeta();
    expect(meta.length).toBe(114);

    const totalAyahs = meta.reduce((acc, s) => acc + s.numberOfAyahs, 0);
    expect(totalAyahs).toBe(6236);

    const fatiha = quran.getSurah(1);
    expect(fatiha.ayahs.length).toBe(7);
    expect(fatiha.ayahs[0].text).toContain('بِسْمِ');
    expect(fatiha.ayahs[0].tafsir.length).toBeGreaterThan(5);
    expect(fatiha.ayahs[0].translation.length).toBeGreaterThan(5);

    const t0 = performance.now();
    const results = quran.search('تطمئن القلوب');
    const elapsed = performance.now() - t0;
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.surah === 13 && r.ayah === 28)).toBe(true);
    expect(elapsed).toBeLessThan(250);
  });

  it('verifies authentic Azkar categories and sources (zero unattributed content)', () => {
    const categories = ['morning', 'evening', 'after_prayer', 'sleep', 'wakeup', 'general'];
    for (const cat of categories) {
      const items = AZKAR_DATA.filter((a) => a.category === cat);
      expect(items.length).toBeGreaterThanOrEqual(2);
      for (const item of items) {
        expect(item.sourceAr.length).toBeGreaterThan(3);
        expect(item.gradeAr.length).toBeGreaterThan(3);
      }
    }
    for (const insp of DAILY_INSPIRATIONS) {
      expect(insp.sourceAr.length).toBeGreaterThan(3);
    }
  });

  it('formats Arabic numerals and RTL countdowns accurately', () => {
    expect(toArabicDigits('05:30', 'ar')).toBe('٠٥:٣٠');
    expect(toArabicDigits('05:30', 'en')).toBe('05:30');
    expect(formatDurationCountdown(10 * 60 * 1000, 'ar')).toBe('١٠:٠٠');
    expect(formatDurationCountdown(10 * 60 * 1000, 'en')).toBe('10:00');
  });

  it('handles repeated database close and shutdown queries safely without throwing out-of-memory error', async () => {
    const db = await createSakinahDatabase(null);
    const repo = new SakinahRepository(db);
    expect(repo.getSettings().strictPrayerMode).toBe(false);
    repo.updateSettings({ strictPrayerMode: true });
    expect(repo.getSettings().strictPrayerMode).toBe(true);
    db.close();
    expect(() => db.close()).not.toThrow();
    expect(() => db.save()).not.toThrow();
    expect(() => repo.getSettings()).not.toThrow();
  });
});

