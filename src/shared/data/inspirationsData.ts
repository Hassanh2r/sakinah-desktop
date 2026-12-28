import type { DailyInspiration } from '../types';

/**
 * Verified Daily Inspirations: Authentic Quranic verses & Sahih Hadith
 * with reliable scholarly source references.
 */
export const DAILY_INSPIRATIONS: DailyInspiration[] = [
  {
    id: 'insp-1',
    type: 'quran',
    arabic: '﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾',
    english: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    sourceAr: 'سورة الرعد: ٢٨',
    sourceEn: 'Surah Ar-Ra’d 13:28',
    gradeAr: 'قرآن كريم',
    gradeEn: 'Noble Quran',
    reflectionAr: 'اجعل بين مهام يومك وقفات قصيرة تذكر فيها الله؛ ففي الذكر سكينة لا يمنحها شيء سواه.',
    reflectionEn: 'Pause briefly between your daily tasks to remember Allah; serenity flows from His remembrance.',
  },
  {
    id: 'insp-2',
    type: 'hadith',
    arabic: '«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ تَعَالَى أَدْوَمُهَا وَإِنْ قَلَّ»',
    english: 'The most beloved deeds to Allah are the most consistent ones, even if they are small.',
    sourceAr: 'متفق عليه: صحيح البخاري (٦٤٦٤) وصحيح مسلم (٧٨٣)',
    sourceEn: 'Agreed Upon: Sahih al-Bukhari 6464 & Sahih Muslim 783',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Agreed Upon (Sahih)',
    reflectionAr: 'صفحة واحدة من القرآن كل يوم، ومحافظة صادقة على الصلوات الخمس، تبني أثراً عظيماً على المدى الطويل.',
    reflectionEn: 'One page of Quran every day and steady care for your five prayers builds lasting spiritual strength.',
  },
  {
    id: 'insp-3',
    type: 'quran',
    arabic: '﴿ وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى الْخَاشِعِينَ ﴾',
    english: 'And seek help through patience and prayer, and indeed, it is difficult except for the humbly submissive.',
    sourceAr: 'سورة البقرة: ٤٥',
    sourceEn: 'Surah Al-Baqarah 2:45',
    gradeAr: 'قرآن كريم',
    gradeEn: 'Noble Quran',
    reflectionAr: 'الصلاة ليست مقاطعة لعملك، بل هي الوقود الروحي الذي يعينك على إتقانه وبركته.',
    reflectionEn: 'Salah is never an interruption to your work; it is the spiritual renewal that brings barakah to it.',
  },
  {
    id: 'insp-4',
    type: 'hadith',
    arabic: '«أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ، فَأَكْثِرُوا الدُّعَاءَ»',
    english: 'The closest that a servant comes to his Lord is when he is prostrating, so make abundant supplication.',
    sourceAr: 'صحيح مسلم (٤٨٢)',
    sourceEn: 'Sahih Muslim 482',
    gradeAr: 'صحيح (رواه مسلم)',
    gradeEn: 'Sahih (Muslim)',
    reflectionAr: 'أطل سجودك قليلاً اليوم، وناجِ ربك بما في قلبك بصدق ويقين.',
    reflectionEn: 'Linger slightly longer in sujood today and confide in your Lord with sincerity and hope.',
  },
  {
    id: 'insp-5',
    type: 'quran',
    arabic: '﴿ إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا ﴾',
    english: 'Indeed, prayer has been decreed upon the believers a decree of specified times.',
    sourceAr: 'سورة النساء: ١٠٣',
    sourceEn: 'Surah An-Nisa 4:103',
    gradeAr: 'قرآن كريم',
    gradeEn: 'Noble Quran',
    reflectionAr: 'تنظيم يومك حول أوقات الصلاة يضع لحياتك إيقاعاً هادئاً ومنضبطاً.',
    reflectionEn: 'Structuring your schedule around the five prayer times brings calm rhythm and discipline to your day.',
  },
  {
    id: 'insp-6',
    type: 'hadith',
    arabic: '«اقْرَءُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لِأَصْحَابِهِ»',
    english: 'Recite the Quran, for indeed it will come on the Day of Resurrection as an intercessor for its companions.',
    sourceAr: 'صحيح مسلم (٨٠٤)',
    sourceEn: 'Sahih Muslim 804',
    gradeAr: 'صحيح (رواه مسلم)',
    gradeEn: 'Sahih (Muslim)',
    reflectionAr: 'لا تجعل يوماً يمضي دون أن تقرأ فيه شيئاً من كتاب الله ولو آيات معدودات بتدبر.',
    reflectionEn: 'Do not let a day pass without reciting from the Book of Allah, even a few verses with reflection.',
  },
  {
    id: 'insp-7',
    type: 'hadith',
    arabic: '«مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لَا يَذْكُرُ رَبَّهُ مَثَلُ الْحَيِّ وَالْمَيِّتِ»',
    english: 'The example of the one who remembers his Lord and the one who does not is like that of the living and the dead.',
    sourceAr: 'صحيح البخاري (٦٤٠٧)',
    sourceEn: 'Sahih al-Bukhari 6407',
    gradeAr: 'صحيح (رواه البخاري)',
    gradeEn: 'Sahih (Al-Bukhari)',
    reflectionAr: 'رطّب لسانك بالذكر وأنت تعمل، فتتحول ساعات يومك إلى عبادة وسكينة.',
    reflectionEn: 'Keep your tongue moist with remembrance as you work, turning ordinary hours into tranquil worship.',
  },
];

export interface IslamicOccasion {
  id: string;
  hijriMonth: number;
  hijriDay: number;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
}

export const ISLAMIC_OCCASIONS: IslamicOccasion[] = [
  {
    id: 'hijri-new-year',
    hijriMonth: 1,
    hijriDay: 1,
    nameAr: 'رأس السنة الهجرية',
    nameEn: 'Islamic New Year (1 Muharram)',
    descriptionAr: 'بداية العام الهجري الجديد وذكرى هجرة النبي ﷺ.',
    descriptionEn: 'Beginning of the new Hijri year.',
  },
  {
    id: 'ashura',
    hijriMonth: 1,
    hijriDay: 10,
    nameAr: 'يوم عاشوراء',
    nameEn: 'Day of Ashura (10 Muharram)',
    descriptionAr: 'صيامه يكفر السنة الماضية كما ثبت في صحيح مسلم (١١٦٢).',
    descriptionEn: 'Fasting this day expiates the sins of the previous year (Sahih Muslim 1162).',
  },
  {
    id: 'ramadan-start',
    hijriMonth: 9,
    hijriDay: 1,
    nameAr: 'بداية شهر رمضان المبارك',
    nameEn: 'Start of Ramadan (1 Ramadan)',
    descriptionAr: 'شهر الصيام والقيام وتلاوة القرآن الكريم.',
    descriptionEn: 'The blessed month of fasting, night prayer, and Quran.',
  },
  {
    id: 'last-ten-ramadan',
    hijriMonth: 9,
    hijriDay: 21,
    nameAr: 'العشر الأواخر من رمضان وتحري ليلة القدر',
    nameEn: 'Last Ten Nights of Ramadan',
    descriptionAr: 'الليالي المباركة التي يُتحرى فيها ليلة القدر في الأوتار.',
    descriptionEn: 'Blessed nights in which Laylatul Qadr is sought in the odd nights.',
  },
  {
    id: 'eid-fitr',
    hijriMonth: 10,
    hijriDay: 1,
    nameAr: 'عيد الفطر المبارك',
    nameEn: 'Eid al-Fitr (1 Shawwal)',
    descriptionAr: 'فرحة المسلمين بإتمام صيام شهر رمضان المبارك.',
    descriptionEn: 'Celebration marking the completion of Ramadan.',
  },
  {
    id: 'dhul-hijjah-ten',
    hijriMonth: 12,
    hijriDay: 1,
    nameAr: 'بداية عشر ذي الحجة المباركة',
    nameEn: 'First Ten Days of Dhul-Hijjah',
    descriptionAr: 'أفضل أيام الدنيا للعمل الصالح والذكر والتكبير (صحيح البخاري ٩٦٩).',
    descriptionEn: 'The best days of the year for righteous deeds (Sahih al-Bukhari 969).',
  },
  {
    id: 'arafah',
    hijriMonth: 12,
    hijriDay: 9,
    nameAr: 'يوم عرفة',
    nameEn: 'Day of Arafah (9 Dhul-Hijjah)',
    descriptionAr: 'صيامه لغير الحاج يكفر السنة الماضية والباقية (صحيح مسلم ١١٦٢).',
    descriptionEn: 'Fasting it expiates the previous and coming year (Sahih Muslim 1162).',
  },
  {
    id: 'eid-adha',
    hijriMonth: 12,
    hijriDay: 10,
    nameAr: 'عيد الأضحى المبارك',
    nameEn: 'Eid al-Adha (10 Dhul-Hijjah)',
    descriptionAr: 'يوم النحر وعيد الأضحى المبارك.',
    descriptionEn: 'Festival of Sacrifice.',
  },
];

