export interface LanguageOption {
  id: string;
  name: string;
  nativeName: string;
  shortLabel: string;
  featured?: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { id: 'auto', name: 'Auto-Detect', nativeName: 'Any language you use', shortLabel: 'Auto', featured: true },
  { id: 'Punjabi', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', shortLabel: 'ਪੰਜਾਬੀ', featured: true },
  { id: 'Hindi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हिन्दी', featured: true },
  { id: 'English', name: 'English', nativeName: 'English', shortLabel: 'EN', featured: true },
  { id: 'Hinglish', name: 'Hinglish', nativeName: 'Hindi + English', shortLabel: 'Hinglish' },
  { id: 'Urdu', name: 'Urdu', nativeName: 'اردو', shortLabel: 'اردو' },
  { id: 'Bengali', name: 'Bengali', nativeName: 'বাংলা', shortLabel: 'বাংলা' },
  { id: 'Tamil', name: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'தமிழ்' },
  { id: 'Telugu', name: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తెలుగు' },
  { id: 'Marathi', name: 'Marathi', nativeName: 'मराठी', shortLabel: 'मराठी' },
  { id: 'Gujarati', name: 'Gujarati', nativeName: 'ગુજરાતી', shortLabel: 'ગુજરાતી' },
  { id: 'Kannada', name: 'Kannada', nativeName: 'ಕನ್ನಡ', shortLabel: 'ಕನ್ನಡ' },
  { id: 'Malayalam', name: 'Malayalam', nativeName: 'മലയാളം', shortLabel: 'മലയാളം' },
  { id: 'Odia', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', shortLabel: 'ଓଡ଼ିଆ' },
  { id: 'Assamese', name: 'Assamese', nativeName: 'অসমীয়া', shortLabel: 'অসমীয়া' },
  { id: 'Nepali', name: 'Nepali', nativeName: 'नेपाली', shortLabel: 'नेपाली' },
  { id: 'Sinhala', name: 'Sinhala', nativeName: 'සිංහල', shortLabel: 'සිංහල' },
  { id: 'Spanish', name: 'Spanish', nativeName: 'Español', shortLabel: 'ES' },
  { id: 'French', name: 'French', nativeName: 'Français', shortLabel: 'FR' },
  { id: 'German', name: 'German', nativeName: 'Deutsch', shortLabel: 'DE' },
  { id: 'Italian', name: 'Italian', nativeName: 'Italiano', shortLabel: 'IT' },
  { id: 'Portuguese', name: 'Portuguese', nativeName: 'Português', shortLabel: 'PT' },
  { id: 'Dutch', name: 'Dutch', nativeName: 'Nederlands', shortLabel: 'NL' },
  { id: 'Polish', name: 'Polish', nativeName: 'Polski', shortLabel: 'PL' },
  { id: 'Russian', name: 'Russian', nativeName: 'Русский', shortLabel: 'RU' },
  { id: 'Ukrainian', name: 'Ukrainian', nativeName: 'Українська', shortLabel: 'UK' },
  { id: 'Turkish', name: 'Turkish', nativeName: 'Türkçe', shortLabel: 'TR' },
  { id: 'Arabic', name: 'Arabic', nativeName: 'العربية', shortLabel: 'العربية' },
  { id: 'Persian', name: 'Persian / Farsi', nativeName: 'فارسی', shortLabel: 'فارسی' },
  { id: 'Hebrew', name: 'Hebrew', nativeName: 'עברית', shortLabel: 'עברית' },
  { id: 'Swahili', name: 'Swahili', nativeName: 'Kiswahili', shortLabel: 'SW' },
  { id: 'Indonesian', name: 'Indonesian', nativeName: 'Bahasa Indonesia', shortLabel: 'ID' },
  { id: 'Malay', name: 'Malay', nativeName: 'Bahasa Melayu', shortLabel: 'MS' },
  { id: 'Vietnamese', name: 'Vietnamese', nativeName: 'Tiếng Việt', shortLabel: 'VI' },
  { id: 'Thai', name: 'Thai', nativeName: 'ไทย', shortLabel: 'ไทย' },
  { id: 'Japanese', name: 'Japanese', nativeName: '日本語', shortLabel: '日本語' },
  { id: 'Korean', name: 'Korean', nativeName: '한국어', shortLabel: '한국어' },
  { id: 'Chinese (Mandarin)', name: 'Chinese (Mandarin)', nativeName: '中文', shortLabel: '中文' },
  { id: 'Filipino', name: 'Filipino / Tagalog', nativeName: 'Tagalog', shortLabel: 'TL' },
  { id: 'Greek', name: 'Greek', nativeName: 'Ελληνικά', shortLabel: 'EL' },
  { id: 'Swedish', name: 'Swedish', nativeName: 'Svenska', shortLabel: 'SV' },
  { id: 'Norwegian', name: 'Norwegian', nativeName: 'Norsk', shortLabel: 'NO' },
  { id: 'Danish', name: 'Danish', nativeName: 'Dansk', shortLabel: 'DA' },
  { id: 'Finnish', name: 'Finnish', nativeName: 'Suomi', shortLabel: 'FI' },
];

export function getLanguageDisplay(languageId?: string): LanguageOption {
  const id = (languageId || 'auto').trim() || 'auto';
  const match = SUPPORTED_LANGUAGES.find(
    (l) => l.id.toLowerCase() === id.toLowerCase()
  );
  if (match) return match;
  return {
    id,
    name: id,
    nativeName: id,
    shortLabel: id.slice(0, 10),
  };
}
