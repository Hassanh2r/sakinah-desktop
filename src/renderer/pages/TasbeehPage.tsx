import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { toArabicDigits } from '@shared/i18n';
import type { TasbeehItem } from '@shared/types';

export const TasbeehPage: React.FC = () => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';

  const [items, setItems] = useState<TasbeehItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('tasbeeh-subhanallah');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newAr, setNewAr] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newTarget, setNewTarget] = useState('33');

  const clickAudioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getTasbeehItems().then((list) => {
      setItems(list);
      if (list.length > 0 && !list.some((i) => i.id === selectedId)) {
        setSelectedId(list[0].id);
      }
    });
    window.sakinah.getAudioDataUrl('tasbeeh-click.wav').then((url) => {
      clickAudioUrlRef.current = url;
    });
  }, []);

  const selected = items.find((i) => i.id === selectedId) ?? items[0];

  const playClick = useCallback(() => {
    if (!soundEnabled || !clickAudioUrlRef.current) return;
    const a = new Audio(clickAudioUrlRef.current);
    a.volume = 0.4;
    void a.play().catch(() => {});
  }, [soundEnabled]);

  const handleIncrement = useCallback(
    async (delta = 1) => {
      if (!selected || !window.sakinah) return;
      if (delta > 0) {
        playClick();
        setPulse(true);
        setTimeout(() => setPulse(false), 160);
      }
      const next = await window.sakinah.incrementTasbeeh(selected.id, delta);
      setItems(next);
    },
    [selected, playClick]
  );

  const handleReset = async () => {
    if (!selected || !window.sakinah) return;
    const next = await window.sakinah.resetTasbeehToday(selected.id);
    setItems(next);
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAr.trim() || !window.sakinah) return;
    const next = await window.sakinah.addCustomTasbeeh({
      textAr: newAr.trim(),
      textEn: newEn.trim() || newAr.trim(),
      targetCount: Math.max(1, Number(newTarget) || 33),
    });
    setItems(next);
    setSelectedId(next[next.length - 1].id);
    setNewAr('');
    setNewEn('');
    setNewTarget('33');
    setShowAdd(false);
  };

  const handleDeleteCustom = async (id: string) => {
    if (!window.sakinah) return;
    const next = await window.sakinah.deleteCustomTasbeeh(id);
    setItems(next);
    if (selectedId === id && next[0]) setSelectedId(next[0].id);
  };

  // IME-safe keyboard shortcuts: Space increments, Backspace/Z undoes, Escape exits Zen mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handleIncrement(1);
      } else if (e.key === 'Backspace' || e.key.toLowerCase() === 'z') {
        void handleIncrement(-1);
      } else if (e.key === 'Escape' && zenMode) {
        setZenMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleIncrement, zenMode]);

  const todayCount = selected?.todayCount ?? 0;
  const target = selected?.targetCount ?? 33;
  const cycleCount = todayCount % target;
  const completedCycles = Math.floor(todayCount / target);
  const progressRatio = todayCount > 0 && cycleCount === 0 ? 1 : cycleCount / target;
  const circumference = 2 * Math.PI * 116;
  const dashOffset = circumference * (1 - progressRatio);
  const dailyTotalAll = items.reduce((acc, i) => acc + i.todayCount, 0);

  const counterStage = (
    <div className="flex flex-col items-center justify-center text-center py-6">
      <div className="font-quran text-3xl md:text-4xl font-bold text-primary mb-1">
        {selected?.textAr ?? 'سُبْحَانَ اللَّهِ'}
      </div>
      <div className="text-xs text-secondary mb-6">
        {selected?.textEn} {selected?.transliteration ? `· ${selected.transliteration}` : ''}
      </div>

      {/* Large Interactive Ring Counter */}
      <button
        onClick={() => void handleIncrement(1)}
        className={clsx(
          'relative w-64 h-64 rounded-full flex items-center justify-center transition-transform duration-150 focus:outline-none',
          pulse ? 'scale-[0.96]' : 'scale-100 hover:scale-[1.01]'
        )}
      >
        <svg className="w-64 h-64 -rotate-90" viewBox="0 0 260 260">
          <circle
            cx="130"
            cy="130"
            r="116"
            stroke="var(--border-subtle)"
            strokeWidth="10"
            fill="var(--bg-elevated)"
          />
          <circle
            cx="130"
            cy="130"
            r="116"
            stroke="var(--gold-primary)"
            strokeWidth="10"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-200"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-bold tabular-nums text-primary">
            {toArabicDigits(todayCount, settings.language)}
          </span>
          <span className="text-xs text-gold mt-1 tabular-nums">
            {isAr
              ? `الهدف: ${toArabicDigits(target, 'ar')} · الدورات: ${toArabicDigits(completedCycles, 'ar')}`
              : `Target: ${target} · Cycles: ${completedCycles}`}
          </span>
          <span className="text-[11px] text-muted mt-3">
            {isAr ? 'اضغط أو استخدم مسطرة المسافة (Space)' : 'Click or press Spacebar'}
          </span>
        </div>
      </button>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mt-7">
        <Button variant="secondary" size="sm" onClick={() => void handleIncrement(-1)}>
          <Undo2 className="w-4 h-4" />
          {isAr ? 'تراجع (Z)' : 'Undo'}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => void handleReset()}>
          <RotateCcw className="w-4 h-4" />
          {isAr ? 'تصفير اليوم' : 'Reset'}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setSoundEnabled((s) => !s)}>
          {soundEnabled ? <Volume2 className="w-4 h-4 text-gold" /> : <VolumeX className="w-4 h-4" />}
          {isAr ? (soundEnabled ? 'الصوت مفعل' : 'صامت') : soundEnabled ? 'Sound On' : 'Muted'}
        </Button>
        <Button variant="gold" size="sm" onClick={() => setZenMode((z) => !z)}>
          {zenMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {isAr ? (zenMode ? 'خروج من ملء الشاشة' : 'وضع التركيز الكامل') : zenMode ? 'Exit Zen' : 'Zen Mode'}
        </Button>
      </div>
    </div>
  );

  if (zenMode) {
    return (
      <div className="fixed inset-0 z-50 bg-canvas islamic-pattern flex flex-col items-center justify-center p-8">
        {counterStage}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <SectionHeader
        title={isAr ? 'المسبحة الرقمية الذكية' : 'Smart Digital Tasbeeh'}
        subtitle={
          isAr
            ? `مجموع تسبيحات اليوم: ${toArabicDigits(dailyTotalAll, 'ar')} تسبيحة`
            : `Today's total Dhikr: ${dailyTotalAll}`
        }
        action={
          <Button size="sm" onClick={() => setShowAdd((s) => !s)}>
            <Plus className="w-4 h-4" />
            {isAr ? 'إضافة ذكر مخصص' : 'Custom Dhikr'}
          </Button>
        }
      />

      {showAdd && (
        <Card>
          <form onSubmit={(e) => void handleAddCustom(e)} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder={isAr ? 'نص الذكر بالعربية...' : 'Arabic Dhikr text...'}
              value={newAr}
              onChange={(e) => setNewAr(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
            />
            <input
              type="text"
              placeholder={isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English label (optional)'}
              value={newEn}
              onChange={(e) => setNewEn(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
            />
            <input
              type="number"
              min={1}
              max={10000}
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
            />
            <Button type="submit">{isAr ? 'حفظ الذكر' : 'Save Dhikr'}</Button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 islamic-pattern">{counterStage}</Card>

        <Card className="lg:col-span-5 space-y-3">
          <h3 className="font-semibold text-primary">
            {isAr ? 'قائمة الأذكار والإحصائيات' : 'Dhikr List & Statistics'}
          </h3>
          <div className="space-y-2 max-h-[480px] overflow-y-auto pe-1">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={clsx(
                  'p-3.5 rounded-xl border cursor-pointer flex items-center justify-between gap-2 transition',
                  selected?.id === item.id
                    ? 'bg-accent-soft border-accent/50'
                    : 'bg-elevated border-border hover:border-border-strong'
                )}
              >
                <div className="min-w-0">
                  <div className="font-quran text-lg font-bold text-primary truncate">
                    {item.textAr}
                  </div>
                  <div className="text-xs text-secondary truncate">
                    {isAr
                      ? `الهدف: ${toArabicDigits(item.targetCount, 'ar')} · الإجمالي: ${toArabicDigits(item.totalCount, 'ar')}`
                      : `Target: ${item.targetCount} · All-time: ${item.totalCount}`}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone="gold">{toArabicDigits(item.todayCount, settings.language)}</Badge>
                  {item.isCustom && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteCustom(item.id);
                      }}
                      className="p-1.5 rounded-lg hover:bg-red-500/15 text-muted hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

