# 🕌 SAKINAH (سكينة) — Your Daily Companion to Salah, Dhikr & Quran

**SAKINAH** (*سكينة*) is a complete, production-quality, offline-first **Windows 10 & Windows 11 Desktop Companion** that lives quietly in your Windows System Tray to help you preserve your five daily prayers, remember Allah throughout the day, recite the Noble Quran consistently, and cultivate serene Islamic habits.

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0F513D.svg)](#download--installation)
[![Offline First](https://img.shields.io/badge/Offline--First-SQLite%20%2B%20114%20Surahs-C8A24A.svg)](#-key-features)

---

## 📸 Screenshots / لقطات من التطبيق

### الرئيسية ومواقيت الصلاة — Home Dashboard
![SAKINAH Home Dashboard](docs/screenshots/home-dashboard.png)

### شاشة حماية وقت الصلاة بملء الشاشة — Fullscreen Prayer Takeover
![SAKINAH Fullscreen Prayer Takeover](docs/screenshots/prayer-takeover.png)

### القرآن الكريم بالرسم العثماني الموثق مع التفسير الميسر — Offline Quran Reader
![SAKINAH Quran Reader](docs/screenshots/quran-reader.png)

<details>
<summary>عرض المزيد من اللقطات (نظام الأذان الذكي + المسبحة الرقمية) / More Screenshots</summary>

#### Prayer Protection & Smart Adhan Studio
![SAKINAH Prayer Protection](docs/screenshots/prayer-protection.png)

#### Smart Digital Tasbeeh
![SAKINAH Digital Tasbeeh](docs/screenshots/digital-tasbeeh.png)

</details>

---

## ⬇️ Download & Installation / التحميل والتثبيت

1. Go to the **[Releases](../../releases)** page and download **`SAKINAH-Setup-1.0.0.exe`**.
2. Double-click **`SAKINAH-Setup-1.0.0.exe`** and follow the setup wizard (Desktop & Start Menu shortcuts are created automatically).
3. Launch **SAKINAH** — your local SQLite database is stored privately on your PC at `%APPDATA%\sakinah-desktop\sakinah.db`.

> ### 🛡️ ملاحظة مهمة حول تحذير Windows SmartScreen
> لأن البرنامج مجاني ومفتوح المصدر وغير موقّع بشهادة تجارية مدفوعة، قد يعرض ويندوز عند أول تشغيل رسالة:
> **"Windows protected your PC"** *(قام Windows بحماية الكمبيوتر الخاص بك)*.
>
> **للتثبيت بأمان:** اضغط على **More info** *(معلومات إضافية)* ← ثم **Run anyway** *(التشغيل على أي حال)*.
> الكود المصدري بالكامل متاح للمراجعة هنا على GitHub، وملف التثبيت يُبنى مباشرة عبر GitHub Actions.

---

## ✨ Key Features

### 1. Prayer Protection System & Fullscreen Prayer Takeover
- **Immersive Fullscreen Prayer Overlay**: At the exact Adhan time, transforms your desktop into a peaceful prayer environment with **5 distinct visual atmospheres** (**Fajr Dawn**, **Dhuhr Daylight**, **Asr Warm Afternoon**, **Maghrib Sunset**, **Isha Starlit Night**).
- **Configurable Protection Session**: Choose 5, 10, 15, 20, 30, or custom minutes, with configurable Snooze and an always-accessible **Emergency Exit (`Esc`)**.
- **Safe by Design**: Never locks Windows, never blocks Task Manager (`Ctrl+Shift+Esc`) or `Ctrl+Alt+Del`, and never traps the user.
- **Explicit Prayer Completion**: At the end of the session, displays *"تقبل الله منك ❤️ — هل أديت الصلاة؟"* with explicit options (*صليت الحمد لله*, *سأصلي الآن*, *تأجيل*) and one-click launch into **After-Prayer Azkar**.

### 2. Location-Aware Prayer Engine (All 27 Egyptian Governorates + Worldwide)
- **All 27 Egyptian Governorates**: Cascading Governorate → City/Center → District selector using real city coordinates (never one generic governorate timetable).
- **Worldwide Support**: Offline global cities database + online Geocoding search + Automatic IP detection with confirmation + Manual Latitude / Longitude / IANA Timezone entry.
- **Astronomical Precision (`adhan`)**: 13 recognized calculation methods (Egyptian General Authority of Survey, Muslim World League, Umm Al-Qura, ISNA, Karachi, Dubai, Kuwait, Qatar, Singapore, Turkey, Tehran, Moonsighting Committee, Custom Angles), Shafi'i/Hanafi Asr madhab, High Latitude rules, individual minute adjustments, and Hijri calendar offset.

### 3. Reliable Windows Background Execution & Independent Scheduler
- **Windows System Tray Resident**: Closing the main window minimizes SAKINAH quietly to the System Tray with live Next Prayer & Countdown, quick toggles, and Settings access.
- **Independent Main-Process Scheduling Engine**: Persists 7 days of events to local SQLite (`scheduled_events`), runs independently of the React UI, prevents duplicate Adhan triggers atomically, detects timezone/clock jumps, and gracefully recovers from **Windows Sleep & Hibernate** (`powerMonitor`) without stacking late Adhans.
- **Windows Startup Integration**: Optional automatic background launch when Windows starts.

### 4. Smart Adhan System
- Authentic offline Adhan audio profiles (**Makkah Al-Haram — Sheikh Ali Ahmad Mulla**, **Madinah Al-Nabawi**, **Mishary Alafasy**, **Egypt Classic**, dedicated **Abdulbasit Fajr Adhan**, and **Gentle Short Chime**).
- Full Adhan, Short Notification, or Silent mode; independent volume control; gradual volume fade-in; live test player; Meeting/Presentation Silent Mode; and scheduled quiet hours.

### 5. Comprehensive Authentic Azkar & Smart Digital Tasbeeh
- **6 Categories** (*Morning, Evening, After-Prayer, Sleep, Wake-up, General Dhikr*) from the Noble Quran & *Hisn al-Muslim* with verified scholarly sources and authenticity gradings.
- **Smart Digital Tasbeeh**: Interactive ring counter, keyboard shortcuts (`Space`, `Z`/`Backspace` undo), soft bead sound feedback, custom Dhikr creation, daily/lifetime statistics, and Minimal Fullscreen Zen Mode.

### 6. Offline Quran Companion (Verified Uthmani Text)
- All **114 Surahs (6,236 Ayahs)** in verified Uthmani script — never AI-generated — bundled offline with **Tafsir Al-Muyassar (التفسير الميسر)** and **Sahih International** English translation.
- 4 reading themes (*Obsidian, Emerald, Parchment, Sepia*), adjustable font size, offline instant Surah/Ayah search, bookmarks, auto-saved reading position, and configurable Daily Quran Goals.

### 7. Ibadah Focus Mode, Ramadan Mode, Calendar & Statistics
- **Ibadah Focus Mode**: Distraction-free sessions for Quran, Dhikr, Prayer Prep, and Work & Worship with optional screen dimming.
- **Ramadan Mode**: Location-aware Suhoor & Iftar countdowns, Fasting tracker, Taraweeh rakahs counter, and Ramadan Quran pages log.
- **Weekly Islamic Report & Positive-Reinforcement Dashboard**: Weekly chart, 30-day Salah heatmap, Personal Islamic Goals, optional Private Qada Tracker, and **Private Mode**.
- **Islamic Hijri Calendar**: Monthly prayer timetable for any month/year, important Islamic occasions, and custom personal reminders.

---

## 🛠️ Building from Source / البناء من الكود المصدري

### Prerequisites
- Node.js 20+ (tested on Node v22.19.0)
- Windows 10 or Windows 11

```powershell
# 1. Install dependencies
npm.cmd install

# 2. Generate icons & fetch offline verified Quran + Adhan assets (already bundled in repo)
npm.cmd run build:icon
npm.cmd run fetch:assets

# 3. Run in development mode
npm.cmd run dev

# 4. Run TypeScript check & automated tests
npm.cmd run typecheck
npm.cmd test

# 5. Build production bundle & Windows NSIS Installer (.exe)
npm.cmd run package:win
```

### Automatic GitHub Releases
Pushing a version tag (e.g. `git tag v1.0.0 && git push origin v1.0.0`) automatically triggers [`.github/workflows/release.yml`](.github/workflows/release.yml) on a `windows-latest` runner, builds a fresh `SAKINAH-Setup-1.0.0.exe` with full embedded executable icon, and publishes it directly to **GitHub Releases**.

---

## 🔒 Security & Privacy
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` on all renderer windows.
- Strict Zod validation on every IPC handler.
- 100% offline-first: all prayers, Quran progress, Azkar, statistics, and preferences stay locally on your PC in SQLite.

## 📄 License
Licensed under the [MIT License](LICENSE).
