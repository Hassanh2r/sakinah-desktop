export interface WorldCityEntry {
  id: string;
  countryCode: string;
  countryNameAr: string;
  countryNameEn: string;
  cityAr: string;
  cityEn: string;
  lat: number;
  lng: number;
  timezone: string;
}

/**
 * Curated offline worldwide cities database covering major Islamic & global cities.
 * Combined with online Geocoding search and manual lat/lng/timezone entry.
 */
export const WORLD_CITIES: WorldCityEntry[] = [
  // Saudi Arabia
  { id: 'sa-makkah', countryCode: 'SA', countryNameAr: 'المملكة العربية السعودية', countryNameEn: 'Saudi Arabia', cityAr: 'مكة المكرمة', cityEn: 'Makkah', lat: 21.4225, lng: 39.8262, timezone: 'Asia/Riyadh' },
  { id: 'sa-madinah', countryCode: 'SA', countryNameAr: 'المملكة العربية السعودية', countryNameEn: 'Saudi Arabia', cityAr: 'المدينة المنورة', cityEn: 'Madinah', lat: 24.4672, lng: 39.6111, timezone: 'Asia/Riyadh' },
  { id: 'sa-riyadh', countryCode: 'SA', countryNameAr: 'المملكة العربية السعودية', countryNameEn: 'Saudi Arabia', cityAr: 'الرياض', cityEn: 'Riyadh', lat: 24.7136, lng: 46.6753, timezone: 'Asia/Riyadh' },
  { id: 'sa-jeddah', countryCode: 'SA', countryNameAr: 'المملكة العربية السعودية', countryNameEn: 'Saudi Arabia', cityAr: 'جدة', cityEn: 'Jeddah', lat: 21.4858, lng: 39.1925, timezone: 'Asia/Riyadh' },
  { id: 'sa-dammam', countryCode: 'SA', countryNameAr: 'المملكة العربية السعودية', countryNameEn: 'Saudi Arabia', cityAr: 'الدمام', cityEn: 'Dammam', lat: 26.4207, lng: 50.0888, timezone: 'Asia/Riyadh' },
  // UAE
  { id: 'ae-dubai', countryCode: 'AE', countryNameAr: 'الإمارات العربية المتحدة', countryNameEn: 'United Arab Emirates', cityAr: 'دبي', cityEn: 'Dubai', lat: 25.2048, lng: 55.2708, timezone: 'Asia/Dubai' },
  { id: 'ae-abudhabi', countryCode: 'AE', countryNameAr: 'الإمارات العربية المتحدة', countryNameEn: 'United Arab Emirates', cityAr: 'أبو ظبي', cityEn: 'Abu Dhabi', lat: 24.4539, lng: 54.3773, timezone: 'Asia/Dubai' },
  { id: 'ae-sharjah', countryCode: 'AE', countryNameAr: 'الإمارات العربية المتحدة', countryNameEn: 'United Arab Emirates', cityAr: 'الشارقة', cityEn: 'Sharjah', lat: 25.3463, lng: 55.4209, timezone: 'Asia/Dubai' },
  // Qatar, Kuwait, Bahrain, Oman
  { id: 'qa-doha', countryCode: 'QA', countryNameAr: 'قطر', countryNameEn: 'Qatar', cityAr: 'الدوحة', cityEn: 'Doha', lat: 25.2854, lng: 51.531, timezone: 'Asia/Qatar' },
  { id: 'kw-kuwait', countryCode: 'KW', countryNameAr: 'الكويت', countryNameEn: 'Kuwait', cityAr: 'مدينة الكويت', cityEn: 'Kuwait City', lat: 29.3759, lng: 47.9774, timezone: 'Asia/Kuwait' },
  { id: 'bh-manama', countryCode: 'BH', countryNameAr: 'البحرين', countryNameEn: 'Bahrain', cityAr: 'المنامة', cityEn: 'Manama', lat: 26.2285, lng: 50.586, timezone: 'Asia/Bahrain' },
  { id: 'om-muscat', countryCode: 'OM', countryNameAr: 'عُمان', countryNameEn: 'Oman', cityAr: 'مسقط', cityEn: 'Muscat', lat: 23.588, lng: 58.3829, timezone: 'Asia/Muscat' },
  // Levant & Iraq & Yemen
  { id: 'ps-jerusalem', countryCode: 'PS', countryNameAr: 'فلسطين', countryNameEn: 'Palestine', cityAr: 'القدس الشريف', cityEn: 'Jerusalem', lat: 31.7767, lng: 35.2345, timezone: 'Asia/Jerusalem' },
  { id: 'ps-gaza', countryCode: 'PS', countryNameAr: 'فلسطين', countryNameEn: 'Palestine', cityAr: 'غزة', cityEn: 'Gaza', lat: 31.5017, lng: 34.4668, timezone: 'Asia/Gaza' },
  { id: 'jo-amman', countryCode: 'JO', countryNameAr: 'الأردن', countryNameEn: 'Jordan', cityAr: 'عمّان', cityEn: 'Amman', lat: 31.9454, lng: 35.9284, timezone: 'Asia/Amman' },
  { id: 'lb-beirut', countryCode: 'LB', countryNameAr: 'لبنان', countryNameEn: 'Lebanon', cityAr: 'بيروت', cityEn: 'Beirut', lat: 33.8938, lng: 35.5018, timezone: 'Asia/Beirut' },
  { id: 'sy-damascus', countryCode: 'SY', countryNameAr: 'سوريا', countryNameEn: 'Syria', cityAr: 'دمشق', cityEn: 'Damascus', lat: 33.5138, lng: 36.2765, timezone: 'Asia/Damascus' },
  { id: 'iq-baghdad', countryCode: 'IQ', countryNameAr: 'العراق', countryNameEn: 'Iraq', cityAr: 'بغداد', cityEn: 'Baghdad', lat: 33.3152, lng: 44.3661, timezone: 'Asia/Baghdad' },
  { id: 'ye-sanaa', countryCode: 'YE', countryNameAr: 'اليمن', countryNameEn: 'Yemen', cityAr: 'صنعاء', cityEn: 'Sanaa', lat: 15.3694, lng: 44.191, timezone: 'Asia/Aden' },
  // North Africa
  { id: 'ma-rabat', countryCode: 'MA', countryNameAr: 'المغرب', countryNameEn: 'Morocco', cityAr: 'الرباط', cityEn: 'Rabat', lat: 34.0209, lng: -6.8416, timezone: 'Africa/Casablanca' },
  { id: 'ma-casablanca', countryCode: 'MA', countryNameAr: 'المغرب', countryNameEn: 'Morocco', cityAr: 'الدار البيضاء', cityEn: 'Casablanca', lat: 33.5731, lng: -7.5898, timezone: 'Africa/Casablanca' },
  { id: 'dz-algiers', countryCode: 'DZ', countryNameAr: 'الجزائر', countryNameEn: 'Algeria', cityAr: 'الجزائر', cityEn: 'Algiers', lat: 36.7538, lng: 3.0588, timezone: 'Africa/Algiers' },
  { id: 'tn-tunis', countryCode: 'TN', countryNameAr: 'تونس', countryNameEn: 'Tunisia', cityAr: 'تونس', cityEn: 'Tunis', lat: 36.8065, lng: 10.1815, timezone: 'Africa/Tunis' },
  { id: 'ly-tripoli', countryCode: 'LY', countryNameAr: 'ليبيا', countryNameEn: 'Libya', cityAr: 'طرابلس', cityEn: 'Tripoli', lat: 32.8872, lng: 13.1913, timezone: 'Africa/Tripoli' },
  { id: 'sd-khartoum', countryCode: 'SD', countryNameAr: 'السودان', countryNameEn: 'Sudan', cityAr: 'الخرطوم', cityEn: 'Khartoum', lat: 15.5007, lng: 32.5599, timezone: 'Africa/Khartoum' },
  // Turkey, Asia & Southeast Asia
  { id: 'tr-istanbul', countryCode: 'TR', countryNameAr: 'تركيا', countryNameEn: 'Turkey', cityAr: 'إسطنبول', cityEn: 'Istanbul', lat: 41.0082, lng: 28.9784, timezone: 'Europe/Istanbul' },
  { id: 'tr-ankara', countryCode: 'TR', countryNameAr: 'تركيا', countryNameEn: 'Turkey', cityAr: 'أنقرة', cityEn: 'Ankara', lat: 39.9334, lng: 32.8597, timezone: 'Europe/Istanbul' },
  { id: 'pk-karachi', countryCode: 'PK', countryNameAr: 'باكستان', countryNameEn: 'Pakistan', cityAr: 'كراتشي', cityEn: 'Karachi', lat: 24.8607, lng: 67.0011, timezone: 'Asia/Karachi' },
  { id: 'pk-lahore', countryCode: 'PK', countryNameAr: 'باكستان', countryNameEn: 'Pakistan', cityAr: 'لاهور', cityEn: 'Lahore', lat: 31.5204, lng: 74.3587, timezone: 'Asia/Karachi' },
  { id: 'pk-islamabad', countryCode: 'PK', countryNameAr: 'باكستان', countryNameEn: 'Pakistan', cityAr: 'إسلام آباد', cityEn: 'Islamabad', lat: 33.6844, lng: 73.0479, timezone: 'Asia/Karachi' },
  { id: 'in-delhi', countryCode: 'IN', countryNameAr: 'الهند', countryNameEn: 'India', cityAr: 'نيودلهي', cityEn: 'New Delhi', lat: 28.6139, lng: 77.209, timezone: 'Asia/Kolkata' },
  { id: 'in-mumbai', countryCode: 'IN', countryNameAr: 'الهند', countryNameEn: 'India', cityAr: 'مومباي', cityEn: 'Mumbai', lat: 19.076, lng: 72.8777, timezone: 'Asia/Kolkata' },
  { id: 'bd-dhaka', countryCode: 'BD', countryNameAr: 'بنغلاديش', countryNameEn: 'Bangladesh', cityAr: 'دكا', cityEn: 'Dhaka', lat: 23.8103, lng: 90.4125, timezone: 'Asia/Dhaka' },
  { id: 'my-kualalumpur', countryCode: 'MY', countryNameAr: 'ماليزيا', countryNameEn: 'Malaysia', cityAr: 'كوالالمبور', cityEn: 'Kuala Lumpur', lat: 3.139, lng: 101.6869, timezone: 'Asia/Kuala_Lumpur' },
  { id: 'id-jakarta', countryCode: 'ID', countryNameAr: 'إندونيسيا', countryNameEn: 'Indonesia', cityAr: 'جاكرتا', cityEn: 'Jakarta', lat: -6.2088, lng: 106.8456, timezone: 'Asia/Jakarta' },
  { id: 'sg-singapore', countryCode: 'SG', countryNameAr: 'سنغافورة', countryNameEn: 'Singapore', cityAr: 'سنغافورة', cityEn: 'Singapore', lat: 1.3521, lng: 103.8198, timezone: 'Asia/Singapore' },
  { id: 'jp-tokyo', countryCode: 'JP', countryNameAr: 'اليابان', countryNameEn: 'Japan', cityAr: 'طوكيو', cityEn: 'Tokyo', lat: 35.6762, lng: 139.6503, timezone: 'Asia/Tokyo' },
  // Europe
  { id: 'gb-london', countryCode: 'GB', countryNameAr: 'المملكة المتحدة', countryNameEn: 'United Kingdom', cityAr: 'لندن', cityEn: 'London', lat: 51.5072, lng: -0.1276, timezone: 'Europe/London' },
  { id: 'gb-birmingham', countryCode: 'GB', countryNameAr: 'المملكة المتحدة', countryNameEn: 'United Kingdom', cityAr: 'برمنغهام', cityEn: 'Birmingham', lat: 52.4862, lng: -1.8904, timezone: 'Europe/London' },
  { id: 'fr-paris', countryCode: 'FR', countryNameAr: 'فرنسا', countryNameEn: 'France', cityAr: 'باريس', cityEn: 'Paris', lat: 48.8566, lng: 2.3522, timezone: 'Europe/Paris' },
  { id: 'de-berlin', countryCode: 'DE', countryNameAr: 'ألمانيا', countryNameEn: 'Germany', cityAr: 'برلين', cityEn: 'Berlin', lat: 52.52, lng: 13.405, timezone: 'Europe/Berlin' },
  { id: 'de-munich', countryCode: 'DE', countryNameAr: 'ألمانيا', countryNameEn: 'Germany', cityAr: 'ميونخ', cityEn: 'Munich', lat: 48.1351, lng: 11.582, timezone: 'Europe/Berlin' },
  { id: 'nl-amsterdam', countryCode: 'NL', countryNameAr: 'هولندا', countryNameEn: 'Netherlands', cityAr: 'أمستردام', cityEn: 'Amsterdam', lat: 52.3676, lng: 4.9041, timezone: 'Europe/Amsterdam' },
  { id: 'es-madrid', countryCode: 'ES', countryNameAr: 'إسبانيا', countryNameEn: 'Spain', cityAr: 'مدريد', cityEn: 'Madrid', lat: 40.4168, lng: -3.7038, timezone: 'Europe/Madrid' },
  { id: 'it-rome', countryCode: 'IT', countryNameAr: 'إيطاليا', countryNameEn: 'Italy', cityAr: 'روما', cityEn: 'Rome', lat: 41.9028, lng: 12.4964, timezone: 'Europe/Rome' },
  { id: 'se-stockholm', countryCode: 'SE', countryNameAr: 'السويد', countryNameEn: 'Sweden', cityAr: 'ستوكهولم', cityEn: 'Stockholm', lat: 59.3293, lng: 18.0686, timezone: 'Europe/Stockholm' },
  { id: 'ru-moscow', countryCode: 'RU', countryNameAr: 'روسيا', countryNameEn: 'Russia', cityAr: 'موسكو', cityEn: 'Moscow', lat: 55.7558, lng: 37.6173, timezone: 'Europe/Moscow' },
  // North America
  { id: 'us-newyork', countryCode: 'US', countryNameAr: 'الولايات المتحدة', countryNameEn: 'United States', cityAr: 'نيويورك', cityEn: 'New York', lat: 40.7128, lng: -74.006, timezone: 'America/New_York' },
  { id: 'us-chicago', countryCode: 'US', countryNameAr: 'الولايات المتحدة', countryNameEn: 'United States', cityAr: 'شيكاغو', cityEn: 'Chicago', lat: 41.8781, lng: -87.6298, timezone: 'America/Chicago' },
  { id: 'us-houston', countryCode: 'US', countryNameAr: 'الولايات المتحدة', countryNameEn: 'United States', cityAr: 'هيوستن', cityEn: 'Houston', lat: 29.7604, lng: -95.3698, timezone: 'America/Chicago' },
  { id: 'us-losangeles', countryCode: 'US', countryNameAr: 'الولايات المتحدة', countryNameEn: 'United States', cityAr: 'لوس أنجلوس', cityEn: 'Los Angeles', lat: 34.0522, lng: -118.2437, timezone: 'America/Los_Angeles' },
  { id: 'us-dearborn', countryCode: 'US', countryNameAr: 'الولايات المتحدة', countryNameEn: 'United States', cityAr: 'ديربورن', cityEn: 'Dearborn', lat: 42.3223, lng: -83.1763, timezone: 'America/Detroit' },
  { id: 'ca-toronto', countryCode: 'CA', countryNameAr: 'كندا', countryNameEn: 'Canada', cityAr: 'تورنتو', cityEn: 'Toronto', lat: 43.6532, lng: -79.3832, timezone: 'America/Toronto' },
  { id: 'ca-montreal', countryCode: 'CA', countryNameAr: 'كندا', countryNameEn: 'Canada', cityAr: 'مونتريال', cityEn: 'Montreal', lat: 45.5017, lng: -73.5673, timezone: 'America/Toronto' },
  { id: 'ca-vancouver', countryCode: 'CA', countryNameAr: 'كندا', countryNameEn: 'Canada', cityAr: 'فانكوفر', cityEn: 'Vancouver', lat: 49.2827, lng: -123.1207, timezone: 'America/Vancouver' },
  // Oceania & Africa
  { id: 'au-sydney', countryCode: 'AU', countryNameAr: 'أستراليا', countryNameEn: 'Australia', cityAr: 'سيدني', cityEn: 'Sydney', lat: -33.8688, lng: 151.2093, timezone: 'Australia/Sydney' },
  { id: 'au-melbourne', countryCode: 'AU', countryNameAr: 'أستراليا', countryNameEn: 'Australia', cityAr: 'ملبورن', cityEn: 'Melbourne', lat: -37.8136, lng: 144.9631, timezone: 'Australia/Melbourne' },
  { id: 'za-capetown', countryCode: 'ZA', countryNameAr: 'جنوب أفريقيا', countryNameEn: 'South Africa', cityAr: 'كيب تاون', cityEn: 'Cape Town', lat: -33.9249, lng: 18.4241, timezone: 'Africa/Johannesburg' },
  { id: 'ng-lagos', countryCode: 'NG', countryNameAr: 'نيجيريا', countryNameEn: 'Nigeria', cityAr: 'لاغوس', cityEn: 'Lagos', lat: 6.5244, lng: 3.3792, timezone: 'Africa/Lagos' },
];

