import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDurationCountdown, PRAYER_LABELS, PRAYER_MOTIVATIONS } from '@shared/i18n';
import type { ObligatoryPrayer, TakeoverPayload } from '@shared/types';

interface ThemeStyle {
  gradient: string;
  orbColor: string;
  accentText: string;
  badgeBg: string;
  stars: boolean;
  icon: React.FC<{ className?: string }>;
}

const PRAYER_VISUAL_THEMES: Record<ObligatoryPrayer, ThemeStyle> = {
  fajr: {
    gradient: 'linear-gradient(160deg, #091423 0%, #13314A 48%, #284C63 82%, #75584A 100%)',
    orbColor: 'rgba(218, 174, 128, 0.25)',
    accentText: '#F0D5A8',
    badgeBg: 'rgba(240, 213, 168, 0.14)',
    stars: true,
    icon: Sunrise,
  },
  dhuhr: {
    gradient: 'linear-gradient(155deg, #082920 0%, #0F4D3A 52%, #1D6E55 85%, #2B7E62 100%)',
    orbColor: 'rgba(233, 220, 175, 0.22)',
    accentText: '#F6E7BE',
    badgeBg: 'rgba(246, 231, 190, 0.14)',
    stars: false,
    icon: Sun,
  },
  asr: {
    gradient: 'linear-gradient(160deg, #1E160F 0%, #3F2C1B 48%, #6D4927 84%, #9A6B39 100%)',
    orbColor: 'rgba(235, 195, 118, 0.26)',
    accentText: '#F4D493',
    badgeBg: 'rgba(244, 212, 147, 0.15)',
    stars: false,
    icon: Sun,
  },
  maghrib: {
    gradient: 'linear-gradient(160deg, #160E1D 0%, #3E1C33 46%, #7C333F 78%, #B7683E 100%)',
    orbColor: 'rgba(238, 152, 92, 0.26)',
    accentText: '#F7C99C',
    badgeBg: 'rgba(247, 201, 156, 0.15)',
    stars: true,
    icon: Sunset,
  },
  isha: {
    gradient: 'linear-gradient(160deg, #050912 0%, #0A1822 48%, #0E2925 84%, #133A31 100%)',
    orbColor: 'rgba(130, 204, 177, 0.18)',
    accentText: '#DFBE6F',
    badgeBg: 'rgba(223, 190, 111, 0.14)',
    stars: true,
    icon: Moon,
  },
};

export const TakeoverApp: React.FC = () => {
  const [payload, setPayload] = useState<TakeoverPayload | null>(null);
  const [totalSessionMs, setTotalSessionMs] = useState<number>(10 * 60 * 1000);
  const [remainingMs, setRemainingMs] = useState<number>(10 * 60 * 1000);
  const [phase, setPhase] = useState<'protecting' | 'completion'>('protecting');
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);

  const applyPayload = (p: TakeoverPayload) => {
    const secs = p.durationSeconds ?? p.durationMinutes * 60;
    const ms = Math.max(5, secs) * 1000;
    setPayload(p);
    setTotalSessionMs(ms);
    setRemainingMs(ms);
    setPhase('protecting');
    setConfirmExit(false);
  };

  useEffect(() => {
    let unsub: (() => void) | undefined;
    if (window.sakinah) {
      window.sakinah.getTakeoverPayload().then((p) => {
        if (p) applyPayload(p);
      });
      unsub = window.sakinah.onTakeoverPayload((p) => {
        applyPayload(p);
      });
    }
    return () => {
      unsub?.();
    };
  }, []);

  // Adhan playback with optional gradual volume increase
  useEffect(() => {
    if (!payload || !payload.adhanEnabled || !payload.adhanAudioUrl) return;
    const audio = new Audio(payload.adhanAudioUrl);
    audioRef.current = audio;

    const targetVol = Math.max(0.05, Math.min(1, payload.adhanVolume / 100));
    if (payload.gradualVolumeIncrease) {
      audio.volume = 0.08;
    } else {
      audio.volume = targetVol;
    }

    audio
      .play()
      .then(() => {
        setIsAudioPlaying(true);
        if (payload.gradualVolumeIncrease) {
          fadeIntervalRef.current = window.setInterval(() => {
            if (!audioRef.current) return;
            const next = Math.min(targetVol, audioRef.current.volume + 0.04);
            audioRef.current.volume = next;
            if (next >= targetVol && fadeIntervalRef.current) {
              clearInterval(fadeIntervalRef.current);
            }
          }, 400);
        }
      })
      .catch(() => {
        setIsAudioPlaying(false);
      });

    audio.onended = () => setIsAudioPlaying(false);

    return () => {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      audio.pause();
      audioRef.current = null;
    };
  }, [payload]);

  // Countdown timer
  useEffect(() => {
    if (!payload || phase !== 'protecting') return;
    const interval = window.setInterval(() => {
      setRemainingMs((prev) => {
        if (prev <= 1000) {
          setPhase('completion');
          return 0;
        }
        return prev - 1000;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [payload, phase]);

  // Escape key only works in normal mode; completely disabled in Strict Mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !payload?.strictMode) {
        setConfirmExit((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload?.strictMode]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !audioRef.current.muted;
    setIsAudioMuted(audioRef.current.muted);
  };

  const respond = async (
    action: 'prayed' | 'praying_now' | 'snooze' | 'emergency_exit',
    openAfterPrayerAzkar = false
  ) => {
    stopAudio();
    if (!payload || !window.sakinah) return;
    await window.sakinah.respondToTakeover({
      dateStr: payload.dateStr,
      prayerName: payload.prayerName,
      action,
      openAfterPrayerAzkar,
    });
  };

  const extendStrictPrayer = (extraMinutes: number) => {
    const ms = extraMinutes * 60 * 1000;
    setTotalSessionMs(ms);
    setRemainingMs(ms);
    setPhase('protecting');
  };

  if (!payload) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#090D0C] text-[#F4EFE4]">
        <div className="text-center space-y-2">
          <Sparkles className="w-8 h-8 mx-auto text-[#D4AF59]" />
          <p className="text-lg">جاري تهيئة شاشة الصلاة...</p>
        </div>
      </div>
    );
  }

  const isStrict = Boolean(payload.strictMode);
  const theme = PRAYER_VISUAL_THEMES[payload.prayerName];
  const PrayerIcon = theme.icon;
  const prayerAr = PRAYER_LABELS[payload.prayerName].ar;
  const prayerEn = PRAYER_LABELS[payload.prayerName].en;
  const motivation = PRAYER_MOTIVATIONS[payload.prayerName];
  const progressPct = Math.max(
    0,
    Math.min(100, ((totalSessionMs - remainingMs) / Math.max(1, totalSessionMs)) * 100)
  );

  return (
    <div
      dir="rtl"
      className="relative h-screen w-screen overflow-hidden flex flex-col items-center justify-between p-8 md:p-12 text-[#FAF7F0]"
      style={{ background: theme.gradient }}
    >
      {/* Subtle Islamic geometric pattern overlay */}
      <div className="absolute inset-0 islamic-pattern opacity-70 pointer-events-none" />

      {/* Luminous ambient orb */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full blur-[120px] pointer-events-none animate-pulse-soft"
        style={{ background: theme.orbColor }}
      />

      {/* Subtle stars for night/dawn/maghrib */}
      {theme.stars && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60">
          {Array.from({ length: 28 }).map((_, idx) => (
            <span
              key={idx}
              className="absolute rounded-full bg-white"
              style={{
                width: idx % 3 === 0 ? '2.5px' : '1.5px',
                height: idx % 3 === 0 ? '2.5px' : '1.5px',
                top: `${(idx * 17) % 60}%`,
                left: `${(idx * 29 + 7) % 96}%`,
                opacity: 0.25 + (idx % 5) * 0.14,
              }}
            />
          ))}
        </div>
      )}

      {/* Top Bar: Hijri Date + Audio & Safe/Strict Indicator */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-between gap-4">
        <div
          className="px-4 py-2 rounded-full border border-white/15 backdrop-blur-md text-sm flex items-center gap-2.5"
          style={{ background: theme.badgeBg }}
        >
          <PrayerIcon className="w-4 h-4 text-[#DFBE6F]" />
          <span className="font-medium">{payload.hijriDateAr}</span>
          <span className="opacity-50">|</span>
          <span className="opacity-80 text-xs">{payload.hijriDateEn}</span>
          {payload.isTest && (
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
              {isStrict ? 'معاينة الوضع الصارم (١٥ ثانية)' : 'وضع المعاينة'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isAudioPlaying && (
            <button
              onClick={toggleMute}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur-md text-sm flex items-center gap-2 transition"
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isAudioMuted ? 'إلغاء كتم الأذان' : 'كتم الأذان'}</span>
            </button>
          )}

          {isStrict ? (
            <div className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 backdrop-blur-md text-xs text-amber-200 font-semibold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>الوضع الصارم مفعل · Strict Mode</span>
            </div>
          ) : (
            <button
              onClick={() => setConfirmExit(true)}
              className="px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/40 border border-white/15 backdrop-blur-md text-xs text-white/80 hover:text-white flex items-center gap-1.5 transition"
              title="Emergency Exit (Esc)"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج طارئ (Esc)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Center Stage */}
      <div className="relative z-10 w-full max-w-3xl text-center flex flex-col items-center">
        {phase === 'protecting' ? (
          <>
            <div
              className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full border border-white/20 backdrop-blur-md text-sm font-medium mb-6"
              style={{ background: theme.badgeBg, color: theme.accentText }}
            >
              {isStrict && <Lock className="w-3.5 h-3.5" />}
              <span>
                {isStrict
                  ? 'SAKINAH · الوضع الصارم لحماية الصلاة'
                  : 'SAKINAH · حماية وقت الصلاة'}
              </span>
            </div>

            <h1 className="font-quran text-5xl md:text-7xl font-bold tracking-wide mb-3 drop-shadow">
              حان الآن وقت صلاة {prayerAr}
            </h1>
            <p className="text-lg md:text-xl tracking-widest uppercase opacity-75 mb-6">
              Time for {prayerEn} Prayer
            </p>

            <div className="space-y-2 mb-10">
              <p className="font-quran text-2xl md:text-3xl" style={{ color: theme.accentText }}>
                «حيّ على الصلاة، حيّ على الفلاح»
              </p>
              <p className="text-lg md:text-xl text-white/90">
                اترك ما في يدك، وقم إلى صلاتك.
              </p>
              <p className="text-sm text-white/70 max-w-xl mx-auto pt-1">
                {motivation.ar}
              </p>
            </div>

            {/* Countdown Timer Card */}
            <div className="w-full max-w-md rounded-3xl bg-black/25 border border-white/15 backdrop-blur-xl p-7 shadow-2xl mb-8">
              <div className="text-xs text-white/70 mb-2">
                {isStrict
                  ? 'ستُتاح شاشة تأكيد إتمام الصلاة فور انتهاء الوقت'
                  : 'الوقت المتبقي لجلسة حماية الصلاة · Remaining Protection Session'}
              </div>
              <div
                className="text-6xl font-bold tabular-nums tracking-tight mb-4"
                style={{ color: theme.accentText }}
              >
                {formatDurationCountdown(remainingMs, payload.language)}
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: theme.accentText,
                  }}
                />
              </div>
            </div>

            {/* Action Buttons: Hidden in Strict Mode until prayer time finishes! */}
            {isStrict ? (
              <div className="px-6 py-3 rounded-2xl bg-black/30 border border-white/15 text-sm text-white/85 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#DFBE6F]" />
                <span>الوضع الصارم مفعل — اذهب وصلِّ ثم عُد لتأكيد إتمام الصلاة</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => setPhase('completion')}
                  className="px-6 py-3 rounded-2xl bg-[#1A8364] hover:bg-[#229F7A] text-white font-semibold shadow-lg flex items-center gap-2 transition"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>أتممت الصلاة</span>
                </button>

                <button
                  onClick={() => respond('snooze')}
                  className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur-md text-white font-medium flex items-center gap-2 transition"
                >
                  <Clock className="w-4 h-4" />
                  <span>تأجيل {payload.snoozeMinutes} دقائق</span>
                </button>
              </div>
            )}
          </>
        ) : (
          /* ==================== PRAYER COMPLETION INTERACTION ==================== */
          <div className="w-full max-w-xl rounded-3xl bg-black/35 border border-white/20 backdrop-blur-2xl p-10 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-[#1A8364]/30 border border-[#DFBE6F]/40 flex items-center justify-center mx-auto mb-5">
              <Heart className="w-8 h-8 text-[#DFBE6F]" />
            </div>

            <h2 className="font-quran text-4xl md:text-5xl font-bold mb-3">
              تقبل الله منك ❤️
            </h2>
            <p className="text-xl text-white/90 mb-2">هل أديت صلاة {prayerAr} فعلياً؟</p>
            <p className="text-sm text-white/65 mb-8">
              {isStrict
                ? 'في الوضع الصارم لا تُغلق الشاشة إلا بعد تأكيد إتمام الصلاة فعلياً.'
                : `Have you completed ${prayerEn} prayer? Your response is recorded privately in your tracker.`}
            </p>

            <div className="space-y-3">
              <button
                onClick={() => respond('prayed', true)}
                className="w-full py-4 px-6 rounded-2xl bg-[#1A8364] hover:bg-[#229F7A] text-white font-semibold text-lg flex items-center justify-center gap-2.5 shadow-lg transition"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>صليت الحمد لله — وافتح أذكار بعد الصلاة</span>
              </button>

              <button
                onClick={() => respond('prayed', false)}
                className="w-full py-3.5 px-6 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white font-medium transition"
              >
                صليت الحمد لله (فتح الجهاز)
              </button>

              {isStrict ? (
                <button
                  onClick={() => extendStrictPrayer(5)}
                  className="w-full py-3.5 px-6 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-100 font-medium transition"
                >
                  لم أصلِّ بعد — أضف ٥ دقائق لأقوم وأصلي الآن
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={() => respond('praying_now', false)}
                    className="py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium transition"
                  >
                    سأصلي الآن
                  </button>
                  <button
                    onClick={() => respond('snooze', false)}
                    className="py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 font-medium transition"
                  >
                    ذكرني بعد {payload.snoozeMinutes} دقائق
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Note */}
      <div className="relative z-10 text-xs text-white/55 text-center">
        {isStrict
          ? 'الوضع الصارم مفعل بناءً على اختيارك في الإعدادات — ستُفتح الشاشة بعد إتمام الصلاة بإذن الله'
          : 'سكينة لا تقفل جهازك أبداً — يمكنك استخدام مفتاح Esc للخروج الطارئ في أي وقت'}
      </div>

      {/* Emergency Exit Confirmation Modal (Normal Mode Only) */}
      {!isStrict && confirmExit && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#121A17] border border-white/15 p-6 text-center shadow-2xl">
            <h3 className="text-lg font-bold mb-2">خروج طارئ من شاشة الصلاة</h3>
            <p className="text-sm text-white/70 mb-5">
              يمكنك العودة لعملك فوراً إذا كان لديك أمر طارئ، أو تأجيل التذكير لعدة دقائق.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => respond('emergency_exit')}
                className="px-4 py-2.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-sm font-semibold transition"
              >
                إغلاق الشاشة الآن
              </button>
              <button
                onClick={() => respond('snooze')}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
              >
                تأجيل {payload.snoozeMinutes} دقائق
              </button>
              <button
                onClick={() => setConfirmExit(false)}
                className="px-4 py-2.5 rounded-xl bg-[#1A8364] hover:bg-[#229F7A] text-white text-sm font-medium transition"
              >
                البقاء للصلاة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
