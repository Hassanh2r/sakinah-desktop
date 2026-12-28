import { EGYPT_GOVERNORATES } from '@shared/data/egyptLocations';
import { WORLD_CITIES } from '@shared/data/worldLocations';
import type { LocationRecord } from '@shared/types';

export function searchOfflineLocations(query: string): LocationRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const matches: LocationRecord[] = [];

  for (const gov of EGYPT_GOVERNORATES) {
    for (const city of gov.cities) {
      const hitCity =
        city.nameAr.includes(q) ||
        city.nameEn.toLowerCase().includes(q) ||
        gov.nameAr.includes(q) ||
        gov.nameEn.toLowerCase().includes(q);
      if (hitCity) {
        matches.push({
          id: `eg-${gov.id}-${city.id}`,
          nameAr: `${city.nameAr}، ${gov.nameAr}`,
          nameEn: `${city.nameEn}, ${gov.nameEn}, Egypt`,
          countryCode: 'EG',
          countryNameAr: 'مصر',
          countryNameEn: 'Egypt',
          governorateAr: gov.nameAr,
          governorateEn: gov.nameEn,
          cityAr: city.nameAr,
          cityEn: city.nameEn,
          latitude: city.lat,
          longitude: city.lng,
          timezone: 'Africa/Cairo',
          source: 'egypt_db',
          isActive: false,
        });
      }
      if (city.districts) {
        for (const dist of city.districts) {
          if (dist.nameAr.includes(q) || dist.nameEn.toLowerCase().includes(q)) {
            matches.push({
              id: `eg-${gov.id}-${city.id}-${dist.id}`,
              nameAr: `${dist.nameAr}، ${city.nameAr}`,
              nameEn: `${dist.nameEn}, ${city.nameEn}, Egypt`,
              countryCode: 'EG',
              countryNameAr: 'مصر',
              countryNameEn: 'Egypt',
              governorateAr: gov.nameAr,
              governorateEn: gov.nameEn,
              cityAr: city.nameAr,
              cityEn: city.nameEn,
              districtAr: dist.nameAr,
              districtEn: dist.nameEn,
              latitude: dist.lat,
              longitude: dist.lng,
              timezone: 'Africa/Cairo',
              source: 'egypt_db',
              isActive: false,
            });
          }
        }
      }
    }
  }

  for (const w of WORLD_CITIES) {
    if (
      w.cityAr.includes(q) ||
      w.cityEn.toLowerCase().includes(q) ||
      w.countryNameAr.includes(q) ||
      w.countryNameEn.toLowerCase().includes(q)
    ) {
      matches.push({
        id: `world-${w.id}`,
        nameAr: `${w.cityAr}، ${w.countryNameAr}`,
        nameEn: `${w.cityEn}, ${w.countryNameEn}`,
        countryCode: w.countryCode,
        countryNameAr: w.countryNameAr,
        countryNameEn: w.countryNameEn,
        cityAr: w.cityAr,
        cityEn: w.cityEn,
        latitude: w.lat,
        longitude: w.lng,
        timezone: w.timezone,
        source: 'world_db',
        isActive: false,
      });
    }
  }

  return matches.slice(0, 25);
}

export async function searchWorldwideCities(query: string): Promise<LocationRecord[]> {
  const offline = searchOfflineLocations(query);
  const trimmed = query.trim();
  if (trimmed.length < 2) return offline;

  // Enrich with Open-Meteo Geocoding API when internet is available
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=10&language=en&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return offline;

    const json = (await res.json()) as {
      results?: Array<{
        id: number;
        name: string;
        country_code?: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
      }>;
    };

    const online: LocationRecord[] = (json.results ?? []).map((r) => ({
      id: `geo-${r.id}`,
      nameAr: `${r.name}${r.country ? `، ${r.country}` : ''}`,
      nameEn: `${r.name}${r.admin1 ? `, ${r.admin1}` : ''}${r.country ? `, ${r.country}` : ''}`,
      countryCode: r.country_code ?? 'XX',
      countryNameAr: r.country ?? '',
      countryNameEn: r.country ?? '',
      governorateEn: r.admin1,
      cityAr: r.name,
      cityEn: r.name,
      latitude: r.latitude,
      longitude: r.longitude,
      timezone: r.timezone ?? 'UTC',
      source: 'world_db',
      isActive: false,
    }));

    const seen = new Set(offline.map((o) => `${o.latitude.toFixed(2)},${o.longitude.toFixed(2)}`));
    const merged = [...offline];
    for (const item of online) {
      const key = `${item.latitude.toFixed(2)},${item.longitude.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }
    return merged.slice(0, 25);
  } catch {
    return offline;
  }
}

export async function detectLocationOnline(): Promise<LocationRecord | null> {
  const endpoints = ['https://ipwho.is/', 'https://ipapi.co/json/'];
  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'SakinahDesktop/1.0' },
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = (await res.json()) as Record<string, unknown>;

      const lat = Number(data.latitude);
      const lng = Number(data.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const city = String(data.city || 'Detected City');
      const country = String(data.country || data.country_name || '');
      const countryCode = String(data.country_code || 'EG');
      const tzObj = data.timezone as { id?: string } | string | undefined;
      const timezone =
        typeof tzObj === 'string'
          ? tzObj
          : tzObj?.id || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';

      return {
        id: `auto-${countryCode.toLowerCase()}-${city.toLowerCase().replace(/\s+/g, '-')}`,
        nameAr: `${city}${country ? `، ${country}` : ''}`,
        nameEn: `${city}${country ? `, ${country}` : ''}`,
        countryCode,
        countryNameAr: country,
        countryNameEn: country,
        cityAr: city,
        cityEn: city,
        latitude: lat,
        longitude: lng,
        timezone,
        source: 'gps_ip',
        isActive: false,
      };
    } catch {
      continue;
    }
  }
  return null;
}

