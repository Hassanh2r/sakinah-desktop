import fs from 'fs';
import path from 'path';

const root = process.cwd();
const quranDir = path.join(root, 'resources', 'data', 'quran');
const surahsDir = path.join(quranDir, 'surahs');
const audioDir = path.join(root, 'resources', 'audio');

fs.mkdirSync(surahsDir, { recursive: true });
fs.mkdirSync(audioDir, { recursive: true });

function stripArabicDiacritics(text) {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'SakinahDesktop/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchQuran() {
  const metaPath = path.join(quranDir, 'meta.json');
  if (fs.existsSync(metaPath) && fs.existsSync(path.join(surahsDir, '114.json'))) {
    console.log('[fetch-assets] Verified Quran dataset already exists. Skipping download.');
    return;
  }

  console.log('[fetch-assets] Downloading verified Uthmani Quran, Tafsir Al-Muyassar, and Sahih International...');
  const [uthmani, muyassar, sahih] = await Promise.all([
    fetchJson('https://api.alquran.cloud/v1/quran/quran-uthmani'),
    fetchJson('https://api.alquran.cloud/v1/quran/ar.muyassar'),
    fetchJson('https://api.alquran.cloud/v1/quran/en.sahih'),
  ]);

  const uSurahs = uthmani.data.surahs;
  const tSurahs = muyassar.data.surahs;
  const eSurahs = sahih.data.surahs;

  if (uSurahs.length !== 114) {
    throw new Error(`Expected 114 surahs, got ${uSurahs.length}`);
  }

  let totalAyahs = 0;
  const meta = [];
  const searchIndex = [];

  for (let i = 0; i < 114; i++) {
    const us = uSurahs[i];
    const ts = tSurahs[i];
    const es = eSurahs[i];
    const ayahs = us.ayahs.map((a, idx) => {
      totalAyahs++;
      const tafsirText = ts.ayahs[idx]?.text ?? '';
      const translationText = es.ayahs[idx]?.text ?? '';
      searchIndex.push({
        s: us.number,
        a: a.numberInSurah,
        p: a.page,
        t: stripArabicDiacritics(a.text),
      });
      return {
        number: a.number,
        numberInSurah: a.numberInSurah,
        text: a.text,
        tafsir: tafsirText,
        translation: translationText,
        juz: a.juz,
        manzil: a.manzil,
        page: a.page,
        ruku: a.ruku,
        hizbQuarter: a.hizbQuarter,
        sajda: Boolean(a.sajda),
      };
    });

    meta.push({
      number: us.number,
      name: us.name,
      englishName: us.englishName,
      englishNameTranslation: us.englishNameTranslation,
      revelationType: us.revelationType,
      numberOfAyahs: ayahs.length,
      startPage: ayahs[0].page,
      endPage: ayahs[ayahs.length - 1].page,
      juzStart: ayahs[0].juz,
    });

    fs.writeFileSync(
      path.join(surahsDir, `${us.number}.json`),
      JSON.stringify({
        number: us.number,
        name: us.name,
        englishName: us.englishName,
        englishNameTranslation: us.englishNameTranslation,
        revelationType: us.revelationType,
        ayahs,
      })
    );
  }

  if (totalAyahs !== 6236) {
    throw new Error(`Expected 6236 ayahs, got ${totalAyahs}`);
  }

  fs.writeFileSync(metaPath, JSON.stringify(meta));
  fs.writeFileSync(path.join(quranDir, 'search-index.json'), JSON.stringify(searchIndex));
  console.log(`[fetch-assets] Verified Quran saved: 114 Surahs, ${totalAyahs} Ayahs (Uthmani + Muyassar + Sahih Intl).`);
}

function writeWav(filePath, samples, sampleRate = 22050) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buffer);
}

function generateOfflineAudioCues() {
  const sr = 22050;
  // 1. Short serene Adhan notification chime (3 warm harmonic notes)
  const shortDur = 2.6;
  const shortSamples = new Float32Array(Math.floor(sr * shortDur));
  const notes = [
    { f: 392.0, start: 0.0, dur: 1.1 }, // G4
    { f: 493.88, start: 0.45, dur: 1.2 }, // B4
    { f: 587.33, start: 0.95, dur: 1.6 }, // D5
  ];
  for (const n of notes) {
    const startIdx = Math.floor(n.start * sr);
    const len = Math.floor(n.dur * sr);
    for (let i = 0; i < len && startIdx + i < shortSamples.length; i++) {
      const t = i / sr;
      const env = Math.min(1, t / 0.04) * Math.exp(-t * 2.4);
      const val =
        0.55 * Math.sin(2 * Math.PI * n.f * t) +
        0.25 * Math.sin(2 * Math.PI * n.f * 2 * t) +
        0.1 * Math.sin(2 * Math.PI * n.f * 3 * t);
      shortSamples[startIdx + i] += val * env * 0.45;
    }
  }
  writeWav(path.join(audioDir, 'adhan-short.wav'), shortSamples, sr);

  // 2. Gentle preparation reminder bell
  const prepSamples = new Float32Array(Math.floor(sr * 1.4));
  for (let i = 0; i < prepSamples.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.02) * Math.exp(-t * 3.5);
    prepSamples[i] =
      (0.65 * Math.sin(2 * Math.PI * 523.25 * t) +
        0.25 * Math.sin(2 * Math.PI * 783.99 * t)) *
      env *
      0.4;
  }
  writeWav(path.join(audioDir, 'prep-reminder.wav'), prepSamples, sr);

  // 3. Soft wooden Tasbeeh bead click
  const clickSamples = new Float32Array(Math.floor(sr * 0.06));
  for (let i = 0; i < clickSamples.length; i++) {
    const t = i / sr;
    const env = Math.exp(-t * 85);
    clickSamples[i] =
      (Math.sin(2 * Math.PI * 950 * t) * 0.6 + Math.sin(2 * Math.PI * 1900 * t) * 0.3) *
      env *
      0.45;
  }
  writeWav(path.join(audioDir, 'tasbeeh-click.wav'), clickSamples, sr);
  console.log('[fetch-assets] Generated offline notification & tasbeeh audio cues.');
}

async function downloadFile(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': 'SakinahDesktop/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const arr = await res.arrayBuffer();
  fs.writeFileSync(dest, Buffer.from(arr));
}

async function fetchAdhanAudio() {
  const manifestPath = path.join(audioDir, 'manifest.json');
  const existingAll =
    fs.existsSync(manifestPath) &&
    fs.existsSync(path.join(audioDir, 'adhan-makkah.mp3')) &&
    fs.existsSync(path.join(audioDir, 'adhan-fajr.mp3'));
  if (existingAll) {
    console.log('[fetch-assets] Adhan MP3 files already exist. Skipping download.');
    return;
  }

  console.log('[fetch-assets] Fetching authentic Adhan MP3 catalog from open GitHub repositories...');
  let kiwifuFiles = [];
  let abodeFiles = [];
  try {
    kiwifuFiles = await fetchJson('https://api.github.com/repos/Kiwifu/adhan-mp3/contents');
  } catch (e) {
    console.warn('[fetch-assets] Could not list Kiwifu/adhan-mp3:', e.message);
  }
  try {
    abodeFiles = await fetchJson('https://api.github.com/repos/abodehq/Athan-MP3/contents');
  } catch (e) {
    console.warn('[fetch-assets] Could not list abodehq/Athan-MP3:', e.message);
  }

  const allFiles = [...(Array.isArray(abodeFiles) ? abodeFiles : []), ...(Array.isArray(kiwifuFiles) ? kiwifuFiles : [])]
    .filter((f) => f && typeof f.name === 'string' && f.name.toLowerCase().endsWith('.mp3') && f.download_url);

  const pick = (patterns, fallbackIdx = 0) => {
    for (const pat of patterns) {
      const found = allFiles.find((f) => pat.test(f.name.toLowerCase()));
      if (found) return found;
    }
    return allFiles[fallbackIdx] || null;
  };

  const targets = [
    {
      id: 'makkah',
      file: 'adhan-makkah.mp3',
      nameAr: 'أذان الحرم المكي (علي أحمد ملا)',
      nameEn: 'Makkah Al-Haram (Ali Ahmad Mulla)',
      isFajr: false,
      match: [/ali_ibn_ahmad_mala_1/, /al_haram_al_maki/, /makkah|mecca/],
    },
    {
      id: 'madinah',
      file: 'adhan-madinah.mp3',
      nameAr: 'أذان المسجد النبوي',
      nameEn: 'Madinah (Al-Nabawi)',
      isFajr: false,
      match: [/madin|medin/, /nabawi/, /bukhari/],
    },
    {
      id: 'alafasy',
      file: 'adhan-alafasy.mp3',
      nameAr: 'مشاري راشد العفاسي',
      nameEn: 'Mishary Rashid Alafasy',
      isFajr: false,
      match: [/afasy|mishary|mishari/],
    },
    {
      id: 'egypt',
      file: 'adhan-egypt.mp3',
      nameAr: 'أذان مصر (عبد الباسط / رفعت)',
      nameEn: 'Egypt Classic Adhan',
      isFajr: false,
      match: [/egypt|cairo|basit|refaat|rifat|minshawi|husary/],
    },
    {
      id: 'fajr',
      file: 'adhan-fajr.mp3',
      nameAr: 'أذان الفجر (الصلاة خير من النوم)',
      nameEn: 'Fajr Adhan Special',
      isFajr: true,
      match: [/fajr/],
    },
  ];

  const manifest = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const found = pick(t.match, i % Math.max(1, allFiles.length));
    const dest = path.join(audioDir, t.file);
    if (found) {
      try {
        console.log(`[fetch-assets] Downloading ${t.file} from ${found.name}...`);
        await downloadFile(found.download_url, dest);
        manifest.push({
          id: t.id,
          file: t.file,
          nameAr: t.nameAr,
          nameEn: t.nameEn,
          isFajr: t.isFajr,
          sourceName: found.name,
        });
      } catch (err) {
        console.warn(`[fetch-assets] Failed downloading ${t.file}:`, err.message);
      }
    }
  }

  manifest.push({
    id: 'short_chime',
    file: 'adhan-short.wav',
    nameAr: 'تنبيه هادئ مختصر',
    nameEn: 'Gentle Short Notification',
    isFajr: false,
    sourceName: 'Built-in Sakinah Chime',
  });

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`[fetch-assets] Saved ${manifest.length} Adhan profiles to manifest.json.`);
}

async function main() {
  generateOfflineAudioCues();
  await fetchQuran();
  await fetchAdhanAudio();
  console.log('[fetch-assets] All offline Islamic assets ready.');
}

main().catch((err) => {
  console.error('[fetch-assets] Error:', err);
  process.exit(1);
});

