# SAKINAH Brand & Design System Guidelines

Following a 3-tier token architecture (Primitive -> Semantic -> Component) inspired by Linear, Notion, macOS desktop craft, and refined Islamic geometric architecture.

## 1. Visual Identity
- **App Name**: SAKINAH (سكينة)
- **Tagline**: Your Daily Companion to Salah, Dhikr & Quran — رفيقك اليومي للصلاة والذكر والقرآن
- **Tone**: Serene, disciplined, dignified, distraction-free, warm — never noisy or childish.

## 2. Color System
### Primitive Palette
- **Emerald**: `#072A20` (950), `#0B3D2E` (900), `#0F513D` (800), `#146C52` (700), `#1D8A69` (600), `#2BB088` (500), `#6AD1B2` (300)
- **Obsidian / Charcoal**: `#090D0C` (950), `#0F1513` (900), `#161E1C` (800), `#1F2A27` (700), `#2B3835` (600)
- **Warm Ivory**: `#FAF7F0` (50), `#F4EFE4` (100), `#EAE2D2` (200), `#DDD2BC` (300)
- **Heritage Gold**: `#9E7B2C` (700), `#C8A24A` (500), `#DFBE6F` (400), `#F2DFAC` (200)

### Semantic Roles
- **Dark Theme (Default)**: Deep Obsidian canvas (`#0B100E`), Elevated Charcoal cards (`#121A17`), Hairline emerald-tinted borders (`rgba(200, 162, 74, 0.14)`), Warm Ivory primary text (`#F4EFE4`), Soft Sage secondary text (`#9EB0A8`), Primary Emerald action (`#146C52`), Subtle Gold accents (`#C8A24A`).
- **Light Theme**: Warm Ivory canvas (`#FAF7F0`), Pure Parchment cards (`#FFFFFF`), Warm sand borders (`#E4DCCA`), Deep Charcoal text (`#131D1A`), Deep Emerald accents (`#0F513D`), Antique Gold highlights (`#9E7B2C`).
- **Auto Theme**: Syncs live with Windows `nativeTheme.shouldUseDarkColors`.

## 3. Typography
- **UI Arabic**: `IBM Plex Sans Arabic`, `Segoe UI`, sans-serif (clean, geometric, balanced diacritics).
- **UI English**: `Inter`, `Segoe UI`, system-ui, sans-serif.
- **Quran & Classical Arabic**: `Amiri`, `Traditional Arabic`, serif (generous line-height `2.2` for Uthmani tashkeel readability).
- **Numerals**: Tabular numerals (`font-variant-numeric: tabular-nums`) for all prayer times and countdowns so digits never jitter.

## 4. Prayer Takeover Visual Identities
1. **Fajr (الفجر)**: Deep twilight indigo `#0D1B2A` -> calm dawn teal `#1B4965` with subtle rose-gold horizon `#D4A373`.
2. **Dhuhr (الظهر)**: Crisp serene emerald `#0F4C3A` -> luminous warm alabaster glow `#E9E2D0`.
3. **Asr (العصر)**: Warm amber dusk `#2A1F14` -> desert ochre `#8A5A2B` and sunlit gold `#DFBE6F`.
4. **Maghrib (المغرب)**: Rich sunset plum `#1E1324` -> twilight crimson `#7A2E3A` -> horizon gold `#D98C4A`.
5. **Isha (العشاء)**: Deep starlit midnight `#070B12` -> obsidian emerald `#0C211B` with gentle twinkling star field.

## 5. UX & Accessibility Standards
- Full RTL (`dir="rtl"`) and LTR (`dir="ltr"`) support using CSS logical properties.
- Minimum 4.5:1 contrast for body text; calm, reduced-motion aware transitions (`200ms–350ms cubic-bezier(0.22, 1, 0.36, 1)`).
- Positive reinforcement everywhere — zero guilt/shame messaging; Private Mode hides streaks and scores cleanly.
- Keyboard accessible navigation, IME-safe shortcuts (e.g., Spacebar for Tasbeeh only when not inside an input).

