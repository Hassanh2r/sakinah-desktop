import fs from 'fs';
import path from 'path';
import type { QuranSurahData, QuranSurahMeta } from '@shared/types';

interface SearchEntry {
  s: number;
  a: number;
  p: number;
  t: string;
}

function stripDiacritics(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export class QuranDataService {
  private metaCache: QuranSurahMeta[] | null = null;
  private searchCache: SearchEntry[] | null = null;
  private surahCache = new Map<number, QuranSurahData>();
  private readonly baseDir: string;

  constructor(resourcesRoot: string) {
    this.baseDir = path.join(resourcesRoot, 'data', 'quran');
  }

  getMeta(): QuranSurahMeta[] {
    if (this.metaCache) return this.metaCache;
    const metaPath = path.join(this.baseDir, 'meta.json');
    if (!fs.existsSync(metaPath)) return [];
    this.metaCache = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as QuranSurahMeta[];
    return this.metaCache;
  }

  getSurah(surahNumber: number): QuranSurahData {
    const safeNum = Math.max(1, Math.min(114, Math.floor(surahNumber)));
    const cached = this.surahCache.get(safeNum);
    if (cached) return cached;

    const filePath = path.join(this.baseDir, 'surahs', `${safeNum}.json`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Quran surah file missing: ${filePath}`);
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as QuranSurahData;
    this.surahCache.set(safeNum, parsed);
    return parsed;
  }

  search(query: string): Array<{
    surah: number;
    ayah: number;
    page: number;
    text: string;
    surahName: string;
  }> {
    const q = stripDiacritics(query).toLowerCase();
    if (q.length < 2) return [];

    const meta = this.getMeta();
    const metaMap = new Map(meta.map((m) => [m.number, m]));

    // Search Surah names first
    const results: Array<{
      surah: number;
      ayah: number;
      page: number;
      text: string;
      surahName: string;
    }> = [];

    for (const m of meta) {
      if (
        stripDiacritics(m.name).includes(q) ||
        m.englishName.toLowerCase().includes(q) ||
        String(m.number) === q
      ) {
        results.push({
          surah: m.number,
          ayah: 1,
          page: m.startPage,
          text: `${m.name} (${m.englishName}) — ${m.numberOfAyahs} آية`,
          surahName: m.name,
        });
      }
    }

    if (!this.searchCache) {
      const idxPath = path.join(this.baseDir, 'search-index.json');
      if (fs.existsSync(idxPath)) {
        this.searchCache = JSON.parse(fs.readFileSync(idxPath, 'utf-8')) as SearchEntry[];
      } else {
        this.searchCache = [];
      }
    }

    for (const entry of this.searchCache) {
      if (results.length >= 40) break;
      if (entry.t.includes(q)) {
        const surahData = this.getSurah(entry.s);
        const ayahObj = surahData.ayahs.find((a) => a.numberInSurah === entry.a);
        results.push({
          surah: entry.s,
          ayah: entry.a,
          page: entry.p,
          text: ayahObj?.text ?? entry.t,
          surahName: metaMap.get(entry.s)?.name ?? `سورة ${entry.s}`,
        });
      }
    }

    return results;
  }
}

