import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Globe,
  LocateFixed,
  MapPin,
  Monitor,
  Palette,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card, SectionHeader, Toggle } from '../components/ui';
import { EGYPT_GOVERNORATES } from '@shared/data/egyptLocations';
import { CALCULATION_METHOD_LABELS, PRAYER_LABELS } from '@shared/i18n';
import type {
  AccentColor,
  CalculationMethodId,
  LocationRecord,
  PrayerName,
  ThemeMode,
} from '@shared/types';

export const SettingsPage: React.FC = () => {
  const { settings, location, updateSettings, refreshAll } = useApp();
  const isAr = settings.language === 'ar';

  const [savedLocations, setSavedLocations] = useState<LocationRecord[]>([]);
  const [locTab, setLocTab] = useState<'egypt' | 'world' | 'manual'>('egypt');

  // Egypt cascading selector state
  const [selectedGovId, setSelectedGovId] = useState(EGYPT_GOVERNORATES[0].id);
  const selectedGov =
    EGYPT_GOVERNORATES.find((g) => g.id === selectedGovId) ?? EGYPT_GOVERNORATES[0];
  const [selectedCityId, setSelectedCityId] = useState(selectedGov.cities[0].id);
  const selectedCity =
    selectedGov.cities.find((c) => c.id === selectedCityId) ?? selectedGov.cities[0];
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');

  // Worldwide search state
  const [worldQuery, setWorldQuery] = useState('');
  const [worldResults, setWorldResults] = useState<LocationRecord[]>([]);
  const [searchingWorld, setSearchingWorld] = useState(false);

  // Auto-detect state
  const [detecting, setDetecting] = useState(false);
  const [detectedCandidate, setDetectedCandidate] = useState<LocationRecord | null>(null);
  const [detectMessage, setDetectMessage] = useState<string | null>(null);

  // Manual coordinates state
  const [manualName, setManualName] = useState('');
  const [manualLat, setManualLat] = useState('26.1551');
  const [manualLng, setManualLng] = useState('32.7160');
  const [manualTz, setManualTz] = useState('Africa/Cairo');
  const [appVersion, setAppVersion] = useState('1.0.0');

  useEffect(() => {
    if (!window.sakinah) return;
    window.sakinah.getSavedLocations().then(setSavedLocations);
    window.sakinah.getAppVersion().then(setAppVersion);
  }, [location.id]);

  const applyLocation = async (loc: Omit<LocationRecord, 'isActive'>) => {
    if (!window.sakinah) return;
    await window.sakinah.setActiveLocation(loc);
    const updatedList = await window.sakinah.getSavedLocations();
    setSavedLocations(updatedList);
    setDetectedCandidate(null);
    await refreshAll();
  };

  const handleApplyEgyptSelection = async () => {
    const dist = selectedCity.districts?.find((d) => d.id === selectedDistrictId);
    const lat = dist ? dist.lat : selectedCity.lat;
    const lng = dist ? dist.lng : selectedCity.lng;
    const id = dist
      ? `eg-${selectedGov.id}-${selectedCity.id}-${dist.id}`
      : `eg-${selectedGov.id}-${selectedCity.id}`;
    const nameAr = dist
      ? `${dist.nameAr}، ${selectedCity.nameAr} (${selectedGov.nameAr})`
      : `${selectedCity.nameAr}، ${selectedGov.nameAr}`;
    const nameEn = dist
      ? `${dist.nameEn}, ${selectedCity.nameEn}, ${selectedGov.nameEn}, Egypt`
      : `${selectedCity.nameEn}, ${selectedGov.nameEn}, Egypt`;

    await applyLocation({
      id,
      nameAr,
      nameEn,
      countryCode: 'EG',
      countryNameAr: 'مصر',
      countryNameEn: 'Egypt',
      governorateAr: selectedGov.nameAr,
      governorateEn: selectedGov.nameEn,
      cityAr: selectedCity.nameAr,
      cityEn: selectedCity.nameEn,
      districtAr: dist?.nameAr,
      districtEn: dist?.nameEn,
      latitude: lat,
      longitude: lng,
      timezone: 'Africa/Cairo',
      source: 'egypt_db',
    });
  };

  const handleSearchWorld = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worldQuery.trim() || !window.sakinah) return;
    setSearchingWorld(true);
    try {
      const results = await window.sakinah.searchWorldwideCities(worldQuery.trim());
      setWorldResults(results);
    } finally {
      setSearchingWorld(false);
    }
  };

  const handleAutoDetect = async () => {
    if (!window.sakinah) return;
    setDetecting(true);
    setDetectMessage(null);
    try {
      const found = await window.sakinah.detectLocation();
      if (found) {
        setDetectedCandidate(found);
      } else {
        setDetectMessage(
          isAr
            ? 'تعذر تحديد الموقع تلقائياً حالياً — يمكنك الاختيار يدوياً أو الاحتفاظ بمصر كافتراضي.'
            : 'Automatic detection unavailable offline — choose manually or keep default.'
        );
      }
    } finally {
      setDetecting(false);
    }
  };

  const handleSaveManualCoords = async (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return;
    }
    const label = manualName.trim() || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    await applyLocation({
      id: `manual-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      nameAr: label,
      nameEn: label,
      countryCode: 'XX',
      countryNameAr: 'إحداثيات مخصصة',
      countryNameEn: 'Custom Coordinates',
      cityAr: label,
      cityEn: label,
      latitude: lat,
      longitude: lng,
      timezone: manualTz.trim() || Intl.DateTimeFormat().resolvedOptions().timeZone,
      source: 'manual_coords',
    });
  };

  const handleDeleteSaved = async (id: string) => {
    if (!window.sakinah) return;
    await window.sakinah.deleteSavedLocation(id);
    const updated = await window.sakinah.getSavedLocations();
    setSavedLocations(updated);
    await refreshAll();
  };

  return (
    <div className="space-y-6 pb-10">
      <SectionHeader
        title={isAr ? 'الإعدادات والموقع والحسابات الفلكية' : 'Settings, Location & Prayer Engine'}
        subtitle={
          isAr
            ? `الإصدار ${appVersion} · جميع البيانات مخزنة محلياً بأمان وتعمل دون إنترنت`
            : `Version ${appVersion} · Offline-first local SQLite database`
        }
      />

      {/* ==================== LOCATION MANAGEMENT ==================== */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-gold" />
            <div>
              <h2 className="font-semibold text-primary">
                {isAr ? 'إدارة الموقع الجغرافي (جميع محافظات مصر والعالم)' : 'Location Management (Egypt 27 Governorates + Worldwide)'}
              </h2>
              <p className="text-xs text-secondary">
                {isAr ? location.nameAr : location.nameEn} · Lat {location.latitude.toFixed(4)}, Lng{' '}
                {location.longitude.toFixed(4)} · {location.timezone}
              </p>
            </div>
          </div>

          <Button size="sm" variant="gold" disabled={detecting} onClick={() => void handleAutoDetect()}>
            <LocateFixed className="w-4 h-4" />
            {detecting
              ? isAr
                ? 'جاري التحديد...'
                : 'Detecting...'
              : isAr
                ? 'تحديد موقعي تلقائياً'
                : 'Auto-Detect Location'}
          </Button>
        </div>

        {/* Auto-detected location confirmation banner */}
        {detectedCandidate && (
          <div className="p-4 rounded-xl bg-accent-soft border border-accent/40 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <div className="font-semibold text-primary">
                {isAr ? 'تم اكتشاف موقعك:' : 'Detected Location:'} {detectedCandidate.nameEn}
              </div>
              <div className="text-xs text-secondary">
                Lat {detectedCandidate.latitude.toFixed(4)}, Lng {detectedCandidate.longitude.toFixed(4)} ·{' '}
                {detectedCandidate.timezone}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => void applyLocation(detectedCandidate)}>
                <Check className="w-4 h-4" />
                {isAr ? 'تأكيد واعتماد الموقع' : 'Confirm & Use'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDetectedCandidate(null)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
            </div>
          </div>
        )}

        {detectMessage && <p className="text-xs text-amber-400">{detectMessage}</p>}

        {/* 3 Location Selection Methods */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'egypt', ar: 'محافظات مصر (٢٧ محافظة)', en: 'Egypt (All 27 Governorates)', icon: MapPin },
              { id: 'world', ar: 'بحث في مدن العالم', en: 'Worldwide City Search', icon: Globe },
              { id: 'manual', ar: 'إدخال الإحداثيات يدوياً', en: 'Manual Coordinates', icon: Compass },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setLocTab(tab.id)}
                className={clsx(
                  'px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition',
                  locTab === tab.id
                    ? 'bg-accent text-accent-fg border-accent'
                    : 'bg-elevated text-secondary border-border hover:text-primary'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {isAr ? tab.ar : tab.en}
              </button>
            );
          })}
        </div>

        {/* Method A: All 27 Egyptian Governorates -> Cities -> Districts */}
        {locTab === 'egypt' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'المحافظة (٢٧ محافظة)' : 'Governorate (27)'}
              </label>
              <select
                value={selectedGovId}
                onChange={(e) => {
                  const g = EGYPT_GOVERNORATES.find((x) => x.id === e.target.value) ?? EGYPT_GOVERNORATES[0];
                  setSelectedGovId(g.id);
                  setSelectedCityId(g.cities[0].id);
                  setSelectedDistrictId('');
                }}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              >
                {EGYPT_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {isAr ? g.nameAr : g.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'المدينة / المركز' : 'City / Center'}
              </label>
              <select
                value={selectedCityId}
                onChange={(e) => {
                  setSelectedCityId(e.target.value);
                  setSelectedDistrictId('');
                }}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              >
                {selectedGov.cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'الحي / المنطقة (إن وجد)' : 'District / Area (optional)'}
              </label>
              <select
                value={selectedDistrictId}
                disabled={!selectedCity.districts || selectedCity.districts.length === 0}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary disabled:opacity-50"
              >
                <option value="">{isAr ? 'مركز المدينة' : 'City Center'}</option>
                {selectedCity.districts?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr ? d.nameAr : d.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <Button onClick={() => void handleApplyEgyptSelection()}>
              <Check className="w-4 h-4" />
              {isAr ? 'حفظ وتحديث المواقيت' : 'Save & Recalculate'}
            </Button>
          </div>
        )}

        {/* Method B: Worldwide City Search */}
        {locTab === 'world' && (
          <div className="space-y-3">
            <form onSubmit={(e) => void handleSearchWorld(e)} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={worldQuery}
                  onChange={(e) => setWorldQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث عن أي مدينة في العالم (مكة، الرياض، لندن، نيويورك، إسطنبول...)'
                      : 'Search any city worldwide (Makkah, London, New York, Istanbul...)'
                  }
                  className="w-full ps-9 pe-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
                />
              </div>
              <Button type="submit" disabled={searchingWorld}>
                {searchingWorld ? (isAr ? 'جاري البحث...' : 'Searching...') : isAr ? 'بحث' : 'Search'}
              </Button>
            </form>

            {worldResults.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                {worldResults.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => void applyLocation(r)}
                    className="p-3 rounded-xl bg-elevated hover:bg-accent-soft border border-border hover:border-accent/40 text-start transition"
                  >
                    <div className="text-sm font-semibold text-primary">
                      {isAr ? r.nameAr : r.nameEn}
                    </div>
                    <div className="text-[11px] text-secondary">
                      {r.latitude.toFixed(4)}, {r.longitude.toFixed(4)} · {r.timezone}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Method C: Manual Coordinates */}
        {locTab === 'manual' && (
          <form
            onSubmit={(e) => void handleSaveManualCoords(e)}
            className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'اسم الموقع' : 'Location Name'}
              </label>
              <input
                type="text"
                placeholder={isAr ? 'مثال: قنا' : 'e.g. Qena'}
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
            </div>
            <div>
              <label className="text-xs text-secondary block mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
            </div>
            <div>
              <label className="text-xs text-secondary block mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
            </div>
            <div>
              <label className="text-xs text-secondary block mb-1">Timezone (IANA)</label>
              <input
                type="text"
                required
                value={manualTz}
                onChange={(e) => setManualTz(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
              />
            </div>
            <Button type="submit">{isAr ? 'حساب المواقيت' : 'Apply Coords'}</Button>
          </form>
        )}

        {/* Saved Locations List */}
        {savedLocations.length > 0 && (
          <div className="pt-3 border-t border-border space-y-2">
            <div className="text-xs font-medium text-secondary">
              {isAr ? 'المواقع المحفوظة (للتبديل السريع):' : 'Saved Locations:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {savedLocations.map((sl) => (
                <div
                  key={sl.id}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs',
                    sl.isActive
                      ? 'bg-accent-soft border-accent/50 text-primary font-semibold'
                      : 'bg-elevated border-border text-secondary'
                  )}
                >
                  <button onClick={() => void applyLocation(sl)}>
                    {isAr ? sl.nameAr : sl.nameEn}
                  </button>
                  {sl.isActive && <Badge tone="gold">{isAr ? 'نشط' : 'Active'}</Badge>}
                  {savedLocations.length > 1 && (
                    <button
                      onClick={() => void handleDeleteSaved(sl.id)}
                      className="text-muted hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* ==================== PRAYER CALCULATION SETTINGS ==================== */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Sliders className="w-5 h-5 text-gold" />
          <h2 className="font-semibold text-primary">
            {isAr ? 'إعدادات حساب مواقيت الصلاة' : 'Prayer Time Calculation Settings'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="text-xs text-secondary block mb-1">
              {isAr ? 'طريقة الحساب المعتمدة' : 'Calculation Method'}
            </label>
            <select
              value={settings.calculationMethod}
              onChange={(e) =>
                void updateSettings({
                  calculationMethod: e.target.value as CalculationMethodId,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border text-sm text-primary"
            >
              {(Object.keys(CALCULATION_METHOD_LABELS) as CalculationMethodId[]).map((k) => (
                <option key={k} value={k}>
                  {isAr ? CALCULATION_METHOD_LABELS[k].ar : CALCULATION_METHOD_LABELS[k].en}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted mt-1">
              {isAr
                ? CALCULATION_METHOD_LABELS[settings.calculationMethod].descAr
                : CALCULATION_METHOD_LABELS[settings.calculationMethod].descEn}
            </p>
          </div>

          <div>
            <label className="text-xs text-secondary block mb-1">
              {isAr ? 'مذهب صلاة العصر' : 'Asr Juristic Method'}
            </label>
            <select
              value={settings.asrMadhab}
              onChange={(e) =>
                void updateSettings({ asrMadhab: e.target.value as 'Shafi' | 'Hanafi' })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-border text-sm text-primary"
            >
              <option value="Shafi">{isAr ? 'الجمهور (الشافعي / المالكي / الحنبلي)' : "Standard (Shafi'i / Maliki / Hanbali)"}</option>
              <option value="Hanafi">{isAr ? 'المذهب الحنفي' : 'Hanafi'}</option>
            </select>
          </div>
        </div>

        {settings.calculationMethod === 'Custom' && (
          <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-elevated border border-border">
            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'زاوية الفجر (°)' : 'Fajr Angle (°)'}
              </label>
              <input
                type="number"
                step="0.5"
                value={settings.customFajrAngle}
                onChange={(e) =>
                  void updateSettings({ customFajrAngle: Number(e.target.value) || 18 })
                }
                className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border text-sm text-primary"
              />
            </div>
            <div>
              <label className="text-xs text-secondary block mb-1">
                {isAr ? 'زاوية العشاء (°)' : 'Isha Angle (°)'}
              </label>
              <input
                type="number"
                step="0.5"
                value={settings.customIshaAngle}
                onChange={(e) =>
                  void updateSettings({ customIshaAngle: Number(e.target.value) || 17 })
                }
                className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border text-sm text-primary"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-secondary block mb-1">
              {isAr ? 'تعديل خطوط العرض العليا' : 'High Latitude Rule'}
            </label>
            <select
              value={settings.highLatitudeRule}
              onChange={(e) =>
                void updateSettings({
                  highLatitudeRule: e.target.value as typeof settings.highLatitudeRule,
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
            >
              <option value="MiddleOfTheNight">{isAr ? 'منتصف الليل' : 'Middle of the Night'}</option>
              <option value="SeventhOfTheNight">{isAr ? 'سُبع الليل' : 'Seventh of the Night'}</option>
              <option value="TwilightAngle">{isAr ? 'زاوية الشفق' : 'Twilight Angle'}</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-secondary block mb-1">
              {isAr ? 'تعديل التاريخ الهجري (أيام)' : 'Hijri Calendar Offset (days)'}
            </label>
            <select
              value={settings.hijriOffset}
              onChange={(e) => void updateSettings({ hijriOffset: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-elevated border border-border text-sm text-primary"
            >
              {[-2, -1, 0, 1, 2].map((d) => (
                <option key={d} value={d}>
                  {d > 0 ? `+${d}` : d} {isAr ? 'يوم' : 'day(s)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Manual Minute Adjustments */}
        <div className="pt-2 border-t border-border">
          <div className="text-xs font-medium text-secondary mb-2.5">
            {isAr ? 'تعديل يدوي بالدقائق لكل صلاة (عند الحاجة):' : 'Manual Minute Adjustments per Prayer:'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerName[]).map((p) => (
              <div key={p} className="p-2.5 rounded-xl bg-elevated border border-border text-center">
                <div className="text-xs text-secondary mb-1">{PRAYER_LABELS[p][settings.language]}</div>
                <input
                  type="number"
                  min={-30}
                  max={30}
                  value={settings.adjustments[p]}
                  onChange={(e) =>
                    void updateSettings({
                      adjustments: {
                        ...settings.adjustments,
                        [p]: Math.max(-30, Math.min(30, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className="w-full text-center py-1 rounded-lg bg-surface border border-border text-sm text-primary"
                />
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* ==================== APPEARANCE & WINDOWS INTEGRATION ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'المظهر واللغة' : 'Appearance & Language'}
            </h2>
          </div>

          <div>
            <label className="text-xs text-secondary block mb-1.5">
              {isAr ? 'لغة الواجهة' : 'Interface Language'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={settings.language === 'ar' ? 'primary' : 'secondary'}
                onClick={() => void updateSettings({ language: 'ar' })}
              >
                العربية (RTL)
              </Button>
              <Button
                variant={settings.language === 'en' ? 'primary' : 'secondary'}
                onClick={() => void updateSettings({ language: 'en' })}
              >
                English (LTR)
              </Button>
            </div>
          </div>

          <div>
            <label className="text-xs text-secondary block mb-1.5">
              {isAr ? 'سمة التطبيق' : 'Color Theme'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dark', ar: 'داكن', en: 'Dark' },
                  { id: 'light', ar: 'فاتح', en: 'Light' },
                  { id: 'system', ar: 'تلقائي (ويندوز)', en: 'Windows Auto' },
                ] as Array<{ id: ThemeMode; ar: string; en: string }>
              ).map((t) => (
                <Button
                  key={t.id}
                  size="sm"
                  variant={settings.theme === t.id ? 'primary' : 'secondary'}
                  onClick={() => void updateSettings({ theme: t.id })}
                >
                  {isAr ? t.ar : t.en}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-secondary block mb-1.5">
              {isAr ? 'اللون المميز' : 'Accent Color'}
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'emerald', ar: 'زمردي', en: 'Emerald', hex: '#146C52' },
                  { id: 'gold', ar: 'ذهبي', en: 'Gold', hex: '#C8A24A' },
                  { id: 'teal', ar: 'فيروزي', en: 'Teal', hex: '#0F766E' },
                  { id: 'sapphire', ar: 'ياقوتي', en: 'Sapphire', hex: '#1E4E79' },
                ] as Array<{ id: AccentColor; ar: string; en: string; hex: string }>
              ).map((a) => (
                <button
                  key={a.id}
                  onClick={() => void updateSettings({ accentColor: a.id })}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition',
                    settings.accentColor === a.id
                      ? 'border-gold bg-elevated text-primary'
                      : 'border-border bg-surface text-secondary'
                  )}
                >
                  <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: a.hex }} />
                  {isAr ? a.ar : a.en}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-5 h-5 text-gold" />
            <h2 className="font-semibold text-primary">
              {isAr ? 'التكامل مع ويندوز والخصوصية' : 'Windows Integration & Privacy'}
            </h2>
          </div>

          <Toggle
            checked={settings.launchAtStartup}
            onChange={(v) => void updateSettings({ launchAtStartup: v })}
            label={isAr ? 'التشغيل التلقائي مع بدء ويندوز' : 'Start automatically with Windows'}
            description={
              isAr
                ? 'يعمل سكينة في الخلفية فور تشغيل الجهاز لضمان عدم فوات أي صلاة'
                : 'Starts quietly in the Windows System Tray on login'
            }
          />

          <Toggle
            checked={settings.minimizeToTray}
            onChange={(v) => void updateSettings({ minimizeToTray: v })}
            label={isAr ? 'البقاء في شريط النظام (System Tray) عند إغلاق النافذة' : 'Keep running in System Tray when closed'}
            description={
              isAr
                ? 'تستمر مواقيت الصلاة والأذان في العمل حتى عند إغلاق النافذة الرئيسية'
                : 'Prayer notifications & scheduler keep running in background'
            }
          />

          <Toggle
            checked={settings.privateMode}
            onChange={(v) => void updateSettings({ privateMode: v })}
            label={isAr ? 'الوضع الخاص (إخفاء السلاسل والإحصائيات)' : 'Private Mode (hide streaks & scores)'}
            description={
              isAr
                ? 'يحافظ على خصوصيتك الروحية ويلغي عرض النسب والسلاسل التنافسية'
                : 'Hides performance percentages and streaks throughout the app'
            }
          />

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <Toggle
              checked={settings.strictPrayerMode}
              onChange={(v) =>
                void updateSettings({
                  strictPrayerMode: v,
                  ...(v ? { prayerProtectionEnabled: true } : {}),
                })
              }
              label={isAr ? '🔒 الوضع الصارم لشاشة الصلاة (Strict Mode)' : '🔒 Strict Prayer Mode'}
              description={
                isAr
                  ? 'عند ظهور شاشة الصلاة والأذان لا يوجد أي خيار للخروج أو التأجيل ولا يمكن إغلاقها حتى ينتهي وقت الصلاة وتضغط «صليت الحمد لله».'
                  : 'Locks the fullscreen Prayer Takeover with no Exit or Snooze option until the prayer countdown completes and you confirm finishing Salah.'
              }
            />
          </div>
        </Card>
      </div>
    </div>
  );
};

