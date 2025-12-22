
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  GoogleGenAI, 
  Modality
} from "@google/genai";

// --- Al-Ma'rifa Core Config ---
const MODELS = {
  scholar: 'gemini-3-pro-preview',
};

const QARIS = [
  { id: 'ar.alafasy', name: 'Mishary Alafasy' },
  { id: 'ar.minshawi', name: 'Siddiq Al-Minshawi' },
  { id: 'ar.husary', name: 'Khalil Al-Husary' },
  { id: 'ar.shuraym', name: 'Saud Al-Shuraim' },
  { id: 'ar.sudais', name: 'Abdul Rahman Al-Sudais' }
];

const PARA_NAMES_EN = ["Alif Lam Meem", "Sayaqool", "Tilkal Rusul", "Lan Tanalu", "Wal Muhsanat", "La Yuhibbullah", "Wa Iz Samiu", "Wa'lamu", "Qala'l Mala", "Wa'lamu", "Ya'tazirun", "Wa Ma Min Daabbah", "Wa Ma Ubarriu", "Alif Lam Ra", "Subhanallazi", "Qala Alam", "Iqtaraba Linnasi", "Qad Aflaha", "Wa Qad Aflaha", "Wa Qalallazina", "Aman Khalaqa", "Utlu Ma Uhiya", "Wa Man Yaqnut", "Wa Ma Liya", "Faman Azlam", "Ilayhi Yuraddu", "Ha Meem", "Qala Fama Khatbukum", "Qad Sami Allah", "Tabarakallazi", "Amma Yatasa'alun"];
const PARA_NAMES_UR = ["الف لام میم", "سیقول", "تلک الرسل", "لن تنالو", "والحصنات", "لا یحب اللہ", "و اذا سمعو", "و اعلمو", "قال الملا", "و اعلمو", "یعتذرون", "و ما من دابۃ", "و ما ابرئ", "الف لام را", "سبحان الذی", "قال الم", "اقترب للناس", "قد افلح", "و قال الذین", "امن خلق", "اتل ما اوحی", "و من یقنت", "و ما لی", "فمن اظلم", "الیہ یرد", "حم", "قال فما خطبکم", "قد سمع اللہ", "تبارک الذی", "عم یتساءلون"];

const SECTS = {
  Sunni: { 
    en: "Sunni", ur: "سنی", 
    fiqhs: ["Hanafi", "Shafi'i", "Maliki", "Hanbali", "Ahl-e-Hadith"], 
    sources: "Sihah Sittah (Pakistani & Classical)",
    editions: { en: "en.sahih", ur: "ur.ahmedali" } // Maulana Ahmed Ali Lahori
  },
  Shia: { 
    en: "Shia", ur: "شیعہ", 
    fiqhs: ["Jafari (Sistani)", "Jafari (Khamenei)", "Ismaili", "Zaydi"], 
    sources: "Al-Kutub al-Arba'ah (Pakistani & Classical)",
    editions: { en: "en.ahmedali", ur: "ur.jawad-naqvi" } // Allama Jawad Naqvi
  },
  Other: { 
    en: "Comparative", ur: "تقابلی", 
    fiqhs: ["Universal/Comparative"], 
    sources: "Academic Sources",
    editions: { en: "en.sahih", ur: "ur.ahmedali" }
  }
};

const UI_TEXT = {
  en: {
    app_name: "Al-Ma'rifa", tagline: "The Nexus of Islamic Wisdom",
    home: "Gate", quran: "Quran", scholar: "Alim AI", wazaif: "Wazaif", tools: "Tools", hadith: "Hadith",
    loading: "Consulting Manuscripts...", juz_title: "Paras", surah_title: "Surahs",
    report_btn: "Get Report", taqreer: "Scholarly Report", search: "Search", seek: "Seek",
    back: "Back", namaz: "Prayer Times", qibla: "Qibla",
    method_label: "Salah Method", method_desc: "Step-by-step Namaz guide per your Fiqh.",
    disclaimer: "ACADEMIC NOTICE: For binding Fatwas, consult a physical Mufti.",
    source_label: "Sources", procedure_label: "Methodology",
    history_label: "History", report_desc: "Summary of your study journey.",
    loc_acquiring: "Locating Seeker...", loc_default: "Makkah",
    quota_error: "API Quota Exhausted. Connect a paid key.",
    station_label: "Your Current Station",
    namaz_labels: { Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" }
  },
  ur: {
    app_name: "المعرفہ", tagline: "اسلامی حکمت کا مرکز",
    home: "گیٹ", quran: "قرآن", scholar: "عالمِ دین", wazaif: "وظائف", tools: "معاونات", hadith: "حدیث",
    loading: "تحقیق جاری ہے...", juz_title: "پارے", surah_title: "سورتیں",
    report_btn: "رپورٹ لیں", taqreer: "علمی رپورٹ", search: "تلاش", seek: "طلب",
    back: "واپس", namaz: "اوقاتِ نماز", qibla: "قبلہ رخ",
    method_label: "طریقہ نماز", method_desc: "آپ کے فقہ کے مطابق نماز کا مکمل طریقہ۔",
    disclaimer: "نوٹ: شرعی فیصلے کے لیے اپنے قریبی عالم سے رجوع کریں۔",
    source_label: "ماخذ", procedure_label: "طریقہ کار",
    history_label: "تاریخِ تحقیق", report_desc: "اپنے علمی سفر کا جائزہ لیں۔",
    loc_acquiring: "مقام کی تلاش...", loc_default: "مکہ مکرمہ",
    quota_error: "اے پی آئی کا کوٹہ ختم ہو گیا ہے۔",
    station_label: "آپ کا موجودہ مقام",
    namaz_labels: { Fajr: "فجر", Dhuhr: "ظہر", Asr: "عصر", Maghrib: "مغرب", Isha: "عشاء" }
  }
};

const AlMarifaApp = () => {
  const [lang, setLang] = useState<'en' | 'ur'>('ur');
  const [sect, setSect] = useState<string>('Sunni');
  const [fiqh, setFiqh] = useState<string>('Hanafi');
  const [activeTab, setActiveTab] = useState<'home' | 'quran' | 'scholar' | 'wazaif' | 'tools' | 'hadith'>('home');
  const [expandedView, setExpandedView] = useState<'none' | 'report' | 'history' | 'qibla' | 'salahMethod'>('none');
  const [loading, setLoading] = useState(false);
  const [cityName, setCityName] = useState<string | null>(null);
  const [qiblaDegree, setQiblaDegree] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [hasCompass, setHasCompass] = useState<boolean>(false);
  const [history, setHistory] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'surah' | 'juz'>('surah');
  const [surahs, setSurahs] = useState<any[]>([]);
  const [currentContent, setCurrentContent] = useState<any>(null);
  const [ayahs, setAyahs] = useState<any[]>([]);
  const [selectedQari, setSelectedQari] = useState(QARIS[0].id);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [hadithQuery, setHadithQuery] = useState('');
  const [hadithResult, setHadithResult] = useState<string | null>(null);
  const [reportResult, setReportResult] = useState<string | null>(null);
  const [salahMethodResult, setSalahMethodResult] = useState<string | null>(null);
  const [namazTimes, setNamazTimes] = useState<any>(null);
  const [showQuotaError, setShowQuotaError] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const t = UI_TEXT[lang];

  useEffect(() => {
    fetchSurahs();
    detectLocation();
    const handleOrientation = (e: any) => {
      if (e.webkitCompassHeading !== undefined) {
        setDeviceHeading(e.webkitCompassHeading);
        setHasCompass(true);
      } else if (e.alpha !== null) {
        setDeviceHeading(360 - e.alpha);
        setHasCompass(true);
      }
    };
    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('deviceorientationabsolute', handleOrientation);
    const saved = localStorage.getItem('almarifa_v16_history');
    if (saved) setHistory(JSON.parse(saved));
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('deviceorientationabsolute', handleOrientation);
    };
  }, [fiqh, sect]);

  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          fetchNamazTimes(coords.lat, coords.lng);
          calculateQibla(coords.lat, coords.lng);
          fetchCityName(coords.lat, coords.lng);
        },
        () => {
          const defaultLat = 21.4225;
          const defaultLng = 39.8262;
          fetchNamazTimes(defaultLat, defaultLng);
          calculateQibla(defaultLat, defaultLng);
          setCityName(t.loc_default);
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    }
  };

  const fetchCityName = async (lat: number, lng: number) => {
    try {
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
      const data = await res.json();
      setCityName(data.city || data.locality || t.loc_default);
    } catch (e) { setCityName(t.loc_default); }
  };

  const fetchSurahs = async () => {
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      const data = await res.json();
      setSurahs(data.data);
    } catch (e) { console.error(e); }
  };

  const fetchNamazTimes = async (lat: number, lng: number) => {
    try {
      const method = fiqh.includes('Hanafi') ? 1 : 4;
      const res = await fetch(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`);
      const data = await res.json();
      if (data?.data) setNamazTimes(data.data.timings);
    } catch (e) { console.error(e); }
  };

  const calculateQibla = (lat: number, lng: number) => {
    const kaabaLat = 21.4225 * Math.PI / 180;
    const kaabaLng = 39.8262 * Math.PI / 180;
    const myLat = lat * Math.PI / 180;
    const myLng = lng * Math.PI / 180;
    const y = Math.sin(kaabaLng - myLng);
    const x = Math.cos(myLat) * Math.tan(kaabaLat) - Math.sin(myLat) * Math.cos(kaabaLng - myLng);
    const degree = Math.atan2(y, x) * 180 / Math.PI;
    setQiblaDegree((degree + 360) % 360);
  };

  const loadContent = async (type: 'surah' | 'juz', num: number) => {
    setLoading(true);
    try {
      const currentSect = (SECTS as any)[sect];
      const editions = ["quran-uthmani", currentSect.editions.en, currentSect.editions.ur];
      let dataArray: any[] = [];
      if (type === 'surah') {
        const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/editions/${editions.join(',')}`);
        const data = await res.json();
        dataArray = data.data;
      } else {
        const results = await Promise.all(editions.map(ed => fetch(`https://api.alquran.cloud/v1/juz/${num}/${ed}`).then(r => r.json())));
        dataArray = results.map(r => r.data);
      }
      if (dataArray?.length > 0) setAyahs(dataArray);
      const name = type === 'surah' ? surahs.find(s => s.number === num)?.name : (lang === 'ur' ? PARA_NAMES_UR[num-1] : PARA_NAMES_EN[num-1]);
      setCurrentContent({ name, englishName: type === 'surah' ? surahs.find(s => s.number === num)?.englishName : `Para ${num}`, number: num });
      updateHistory('Quran', `Reading ${name}`);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const handleAIQuery = async (query: string, mode: 'scholar' | 'wazaif' | 'hadith' | 'report' | 'salahMethod') => {
    if (!query.trim() && !['report', 'salahMethod'].includes(mode)) return;
    setLoading(true);
    if (mode === 'scholar') setChatMessages(prev => [...prev, { role: 'user', text: query }]);
    if (!['report', 'salahMethod'].includes(mode)) updateHistory(mode.toUpperCase(), query);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = mode === 'report' ? "Provide a summary of my study progress." : mode === 'salahMethod' ? `Detailed Namaz guide for ${sect} ${fiqh} with Pakistani scholars references.` : query;
      const response = await ai.models.generateContent({
        model: MODELS.scholar,
        contents: [{ parts: [{ text: prompt }] }],
        config: { systemInstruction: `Expert Alim AI. Lang: ${lang}. Sect: ${sect}. Fiqh: ${fiqh}. 
        CRITICAL: Integrate Pakistani scholars' viewpoints (e.g., Maulana Taqi Usmani, Maulana Ahmed Ali Lahori for Sunnis; Allama Jawad Naqvi, Zeeshan Jawadi for Shia). 
        Provide specific scholarly citations and deep exegesis.` }
      });
      const text = response.text;
      if (mode === 'scholar') setChatMessages(prev => [...prev, { role: 'model', text }]);
      else if (mode === 'hadith') setHadithResult(text);
      else if (mode === 'report') { setReportResult(text); setExpandedView('report'); }
      else if (mode === 'salahMethod') { setSalahMethodResult(text); setExpandedView('salahMethod'); }
      setShowQuotaError(false);
    } catch (err: any) { 
      if (err.message?.includes('429')) setShowQuotaError(true);
    } finally { setLoading(false); }
  };

  const playRecitation = (ayahNumberInQuran: number) => {
    if (audioRef.current) audioRef.current.pause();
    const url = `https://cdn.islamic.network/quran/audio/128/${selectedQari}/${ayahNumberInQuran}.mp3`;
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingAyah(ayahNumberInQuran);
    audio.play();
    audio.onended = () => setPlayingAyah(null);
  };

  const explainAyah = (ayah: any) => {
    const query = lang === 'ur' ? `آیت "${ayah.text}" کی مستند تفسیر پاکستانی علماء (جیسے مفتی تقی عثمانی یا علامہ جواد نقوی) کی روشنی میں بیان کریں۔` : `Explain the exegesis of verse: "${ayah.text}", incorporating Pakistani scholars like Taqi Usmani or Jawad Naqvi.`;
    setActiveTab('scholar');
    handleAIQuery(query, 'scholar');
  };

  const updateHistory = (type: string, detail: string) => {
    const newItem = { type, detail, timestamp: new Date().toISOString() };
    const newHistory = [newItem, ...history].slice(0, 30);
    setHistory(newHistory);
    localStorage.setItem('almarifa_v16_history', JSON.stringify(newHistory));
  };

  return (
    <div className={`flex flex-col md:flex-row h-screen bg-[#050505] text-[#fefce8] overflow-hidden ${lang === 'ur' ? 'rtl font-urdu' : 'ltr font-sans'}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      
      {/* --- Sidebar (Desktop) / Bottom Nav (Mobile) --- */}
      <nav className="w-full md:w-24 bg-[#021a15] border-t md:border-t-0 md:border-x border-[#d4af37]/20 flex flex-row md:flex-col items-center justify-around md:justify-start py-4 md:py-10 space-y-0 md:space-y-8 z-30 shadow-2xl order-last md:order-first">
        <div onClick={() => setActiveTab('home')} className="hidden md:flex w-16 h-16 bg-[#9a3412] rounded-3xl items-center justify-center cursor-pointer border-2 border-[#d4af37] shadow-xl hover:scale-110 transition-all">
          <span className="text-4xl font-black">ع</span>
        </div>
        {[
          { id: 'quran', icon: '📖', label: t.quran },
          { id: 'hadith', icon: '📚', label: t.hadith },
          { id: 'scholar', icon: '👨‍🏫', label: t.scholar },
          { id: 'tools', icon: '📜', label: t.tools }
        ].map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id as any)} className={`flex flex-col items-center justify-center transition-all ${activeTab === item.id ? 'text-[#d4af37] scale-110' : 'text-slate-500'}`}>
            <span className="text-2xl md:text-3xl">{item.icon}</span>
            <span className="text-[10px] md:text-[8px] font-black uppercase mt-1 tracking-widest">{(t as any)[item.id]}</span>
          </button>
        ))}
        <button onClick={() => setLang(l => l === 'en' ? 'ur' : 'en')} className="md:mt-auto w-10 h-10 rounded-full border border-[#d4af37]/40 flex items-center justify-center text-[10px] font-black hover:bg-[#d4af37] hover:text-black">
          {lang === 'en' ? 'اردو' : 'EN'}
        </button>
      </nav>

      {/* --- Main Content --- */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <header className="bg-[#022c22] border-b border-[#d4af37]/20 p-3 md:p-4 z-20 shadow-xl flex justify-between items-center px-4 md:px-10">
          <div className="flex space-x-2 md:space-x-4 space-x-reverse">
             <select value={sect} onChange={e => setSect(e.target.value)} className="bg-black text-[9px] px-3 md:px-6 py-2 rounded-full border border-[#d4af37]/40 text-white font-bold outline-none cursor-pointer">
                {Object.keys(SECTS).map(s => <option key={s} value={s}>{(SECTS as any)[s][lang]}</option>)}
             </select>
             <select value={fiqh} onChange={e => setFiqh(e.target.value)} className="bg-black text-[9px] px-3 md:px-6 py-2 rounded-full border border-[#d4af37]/40 text-white font-bold outline-none cursor-pointer">
                {(SECTS as any)[sect].fiqhs.map((f: string) => <option key={f} value={f}>{f}</option>)}
             </select>
          </div>
          <div className="flex items-center space-x-3 md:space-x-6 space-x-reverse">
             <div className="text-right">
                <span className="text-[8px] md:text-[9px] font-black text-[#d4af37] block uppercase tracking-widest opacity-60">{t.station_label}</span>
                <span className="text-sm md:text-lg font-serif font-black">{cityName || "..."}</span>
             </div>
             <button onClick={detectLocation} className="w-8 h-8 md:w-10 md:h-10 bg-black/40 rounded-full flex items-center justify-center border border-[#d4af37]/20">🔄</button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto custom-scrollbar bg-black p-4 md:p-12">
          {activeTab === 'home' && (
            <div className="max-w-7xl mx-auto space-y-8 md:space-y-16 animate-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
                <div className="bg-[#0b1c18] border-2 border-[#d4af37]/20 p-6 md:p-12 rounded-[2.5rem] md:rounded-[4rem] shadow-2xl flex flex-col items-center text-center manuscript-card relative overflow-hidden group">
                  <h3 className="text-[#d4af37] font-black text-[10px] uppercase tracking-widest mb-4">{t.namaz}</h3>
                  {namazTimes ? (
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-3 md:gap-6 w-full">
                      {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(n => (
                        <div key={n} className="flex flex-col items-center bg-black/60 p-3 md:p-5 rounded-2xl border border-[#d4af37]/10">
                          <span className="text-[8px] font-black text-[#d4af37] mb-2 uppercase tracking-tighter">{(t.namaz_labels as any)[n]}</span>
                          <span className="text-xs md:text-base font-black text-white">{namazTimes[n]}</span>
                        </div>
                      ))}
                    </div>
                  ) : <div className="text-sm opacity-50 italic">Acquiring timings...</div>}
                </div>

                <div className="bg-[#121212] border-2 border-[#d4af37]/20 p-6 md:p-12 rounded-[2.5rem] md:rounded-[4rem] shadow-2xl flex items-center justify-around md:justify-between cursor-pointer group" onClick={() => setExpandedView('qibla')}>
                  <div className="relative w-28 h-28 md:w-40 md:h-40 rounded-full border-4 border-[#d4af37]/40 flex items-center justify-center">
                    <div className="absolute w-1 h-20 md:h-28 transition-transform duration-1000" style={{transform: `rotate(${(qiblaDegree || 0) - deviceHeading}deg)`}}>
                      <div className="w-6 h-6 md:w-8 md:h-8 bg-[#9a3412] rounded-full border-2 border-white shadow-2xl flex items-center justify-center text-[10px] -mt-3 relative z-10">🕋</div>
                      <div className="flex-1 w-1 bg-gradient-to-b from-[#d4af37] to-transparent"></div>
                    </div>
                  </div>
                  <div className="text-center md:text-right">
                    <h3 className="text-[#d4af37] font-black text-[10px] uppercase tracking-widest mb-2">{t.qibla}</h3>
                    <p className="text-3xl md:text-5xl font-serif font-black">{Math.round(qiblaDegree || 0)}°</p>
                  </div>
                </div>
              </div>

              <div className="text-center py-6 md:py-10 relative">
                <h1 className="text-5xl md:text-[10rem] font-serif font-black text-[#fefce8] tracking-tighter leading-none">{t.app_name}</h1>
                <p className="text-sm md:text-4xl text-[#d4af37] font-medium tracking-wide mt-2 md:mt-6">{t.tagline}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-10">
                {[ {id:'quran', i:'📖'}, {id:'hadith', i:'📚'}, {id:'scholar', i:'👨‍🏫'}, {id:'tools', i:'📜'} ].map(item => (
                  <button key={item.id} onClick={() => setActiveTab(item.id as any)} className="bg-[#121212] p-6 md:p-14 rounded-3xl md:rounded-[5rem] border border-white/5 hover:border-[#d4af37] transition-all group active:scale-95 shadow-xl">
                    <div className="text-4xl md:text-7xl mb-4 md:mb-6">{item.i}</div>
                    <h3 className="text-sm md:text-3xl font-black group-hover:text-[#d4af37]">{(t as any)[item.id]}</h3>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'quran' && (
            <div className="max-w-7xl mx-auto space-y-8 md:space-y-16">
               {!currentContent ? (
                 <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-8">
                   <div className="col-span-full flex justify-center space-x-3 md:space-x-6 space-x-reverse mb-6 md:mb-14">
                      <button onClick={() => setViewMode('surah')} className={`px-6 md:px-14 py-3 md:py-5 rounded-full font-black text-xs md:text-sm border-2 transition-all ${viewMode === 'surah' ? 'bg-[#d4af37] text-black border-[#d4af37]' : 'border-white/10 text-slate-500'}`}>{t.surah_title}</button>
                      <button onClick={() => setViewMode('juz')} className={`px-6 md:px-14 py-3 md:py-5 rounded-full font-black text-xs md:text-sm border-2 transition-all ${viewMode === 'juz' ? 'bg-[#d4af37] text-black border-[#d4af37]' : 'border-white/10 text-slate-500'}`}>{t.juz_title}</button>
                   </div>
                   {(viewMode === 'surah' ? surahs : PARA_NAMES_UR).map((s: any, i: number) => {
                     const num = viewMode === 'surah' ? s.number : i + 1;
                     const name = viewMode === 'surah' ? s.name : (lang === 'ur' ? s : PARA_NAMES_EN[i]);
                     return (
                       <button key={i} onClick={() => loadContent(viewMode as any, num)} className="bg-[#121212] p-4 md:p-10 rounded-2xl md:rounded-[2.5rem] border border-[#d4af37]/10 hover:border-[#d4af37] text-center shadow-xl">
                         <span className="text-xl md:text-4xl font-serif font-black text-[#d4af37] block">{name}</span>
                         <span className="text-[8px] md:text-[10px] text-slate-500 font-black mt-2 md:mt-5 block uppercase">{viewMode} {num}</span>
                       </button>
                     );
                   })}
                 </div>
               ) : (
                 <div className="bg-[#fefce8] text-black rounded-3xl md:rounded-[5rem] p-4 md:p-16 shadow-2xl" dir="rtl">
                    <div className="flex justify-between items-center mb-10 md:mb-24 border-b-2 md:border-b-4 border-black/5 pb-6 md:pb-16">
                       <button onClick={() => setCurrentContent(null)} className="text-[#9a3412] font-black text-[10px] md:text-sm uppercase tracking-widest">{t.back}</button>
                       <div className="text-center">
                          <h2 className="text-3xl md:text-8xl font-serif font-black text-[#022c22]">{currentContent.name}</h2>
                          <p className="text-[8px] md:text-xs font-black uppercase tracking-[0.3em] text-[#9a3412] mt-2">{sect} Edition</p>
                       </div>
                       <select value={selectedQari} onChange={e => setSelectedQari(e.target.value)} className="bg-transparent font-black text-[9px] md:text-sm outline-none cursor-pointer">
                          {QARIS.map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
                       </select>
                    </div>
                    <div className="space-y-12 md:space-y-16">
                       {ayahs[0]?.ayahs.map((ayah: any, idx: number) => (
                         <div key={idx} className="p-6 md:p-16 rounded-3xl md:rounded-[4.5rem] border-2 border-black/5 shadow-xl bg-white flex flex-col gap-6 md:gap-10">
                            <div className="flex flex-col lg:flex-row gap-6 md:gap-12 items-start">
                               <div className="flex flex-row md:flex-col items-center space-x-4 md:space-x-0 md:space-y-6 w-full md:w-auto shrink-0 border-b md:border-b-0 pb-4 md:pb-0">
                                  <div className="w-10 h-10 md:w-20 md:h-20 rounded-full bg-[#022c22] text-[#fefce8] flex items-center justify-center font-black text-sm md:text-2xl shadow-xl">{ayah.numberInSurah}</div>
                                  <button onClick={() => playRecitation(ayah.number)} className={`w-10 h-10 md:w-16 md:h-16 rounded-full flex items-center justify-center text-white ${playingAyah === ayah.number ? 'bg-emerald-600 animate-pulse' : 'bg-[#9a3412]'}`}>{playingAyah === ayah.number ? "⏸" : "▶"}</button>
                                  <button onClick={() => explainAyah(ayah)} className="text-[8px] md:text-[10px] font-black uppercase text-[#9a3412] border border-[#9a3412] px-3 md:px-5 py-1 md:py-2 rounded-full">Tafsir</button>
                               </div>
                               <div className="flex-1 w-full space-y-8 overflow-hidden">
                                  <div className="text-right pb-6 border-b-2 border-black/5">
                                     <p className="text-2xl md:text-4xl leading-[2.6] font-serif text-black font-bold">{ayah.text}</p>
                                  </div>
                                  <div className="flex flex-col space-y-8">
                                     <div className="bg-[#9a3412]/5 p-6 rounded-2xl border-r-8 border-[#9a3412] text-left" dir="ltr">
                                        <span className="text-[8px] md:text-[9px] font-black text-[#9a3412] uppercase block mb-2">English Scholarly Interpretation</span>
                                        <p className="text-sm md:text-lg italic leading-relaxed">"{ayahs[1].ayahs[idx].text}"</p>
                                     </div>
                                     <div className="bg-[#022c22]/5 p-6 rounded-2xl border-r-8 border-[#022c22] text-right" dir="rtl">
                                        <span className="text-[8px] md:text-[9px] font-black text-[#022c22] uppercase block mb-2">اردو علمی ترجمہ (پاکستانی علماء)</span>
                                        <p className="text-xl md:text-3xl text-[#022c22] leading-[2.6] font-bold font-urdu">{ayahs[2].ayahs[idx].text}</p>
                                     </div>
                                  </div>
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>
          )}

          {activeTab === 'scholar' && (
            <div className="h-full flex flex-col max-w-4xl mx-auto">
               <div className="flex-1 overflow-y-auto space-y-6 pb-32 custom-scrollbar">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in`}>
                       <div className={`max-w-[90%] md:max-w-[85%] p-6 md:p-12 rounded-3xl md:rounded-[4rem] ${msg.role === 'user' ? 'bg-[#9a3412] text-white' : 'bg-[#0b1c18] border border-[#d4af37]/20 text-[#fefce8]'}`}>
                          <p className="text-base md:text-2xl font-serif leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                       </div>
                    </div>
                  ))}
               </div>
               <div className="fixed bottom-20 md:bottom-12 left-0 right-0 md:left-24 px-4 md:px-12 flex justify-center z-40">
                  <form onSubmit={e => { e.preventDefault(); handleAIQuery(chatInput, 'scholar'); setChatInput(''); }} className="w-full max-w-4xl bg-[#121212] p-2 rounded-full border border-[#d4af37]/40 flex shadow-2xl">
                     <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Submit scholarly inquiry..." className="flex-1 bg-transparent px-4 md:px-10 text-sm md:text-xl outline-none text-white font-serif"/>
                     <button type="submit" className="bg-[#9a3412] w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center text-white">🚀</button>
                  </form>
               </div>
            </div>
          )}

          {activeTab === 'tools' && (
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 animate-in pb-20">
               <div className="bg-[#0b1c18] p-8 md:p-16 rounded-3xl md:rounded-[5rem] border-2 border-[#d4af37]/20 shadow-2xl manuscript-card text-center">
                  <h2 className="text-3xl md:text-6xl font-serif font-black mb-6">{t.taqreer}</h2>
                  <p className="opacity-60 mb-8 italic text-sm md:text-xl">{t.report_desc}</p>
                  <button onClick={() => handleAIQuery('', 'report')} className="w-full bg-[#d4af37] text-black py-4 md:py-8 rounded-full font-black text-sm md:text-2xl">{t.report_btn}</button>
               </div>
               <div className="bg-[#121212] p-8 md:p-16 rounded-3xl md:rounded-[5rem] border-2 border-[#9a3412]/20 text-center">
                  <h2 className="text-3xl md:text-6xl font-serif font-black mb-6">{t.method_label}</h2>
                  <p className="opacity-60 mb-8 italic text-sm md:text-xl">{t.method_desc}</p>
                  <button onClick={() => handleAIQuery('', 'salahMethod')} className="w-full bg-[#9a3412] text-white py-4 md:py-8 rounded-full font-black text-sm md:text-2xl">View Namaz Method</button>
               </div>
               <div className="bg-[#022c22]/30 p-8 md:p-16 rounded-3xl md:rounded-[5rem] border-2 border-[#d4af37]/20 text-center">
                  <h2 className="text-3xl md:text-6xl font-serif font-black mb-10">{t.namaz}</h2>
                  {namazTimes ? (
                    <div className="grid grid-cols-2 gap-4 md:gap-10">
                       {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(name => (
                         <div key={name} className="bg-black/60 p-6 md:p-10 rounded-2xl flex flex-col items-center">
                            <span className="text-[9px] md:text-xs font-black text-[#d4af37] uppercase mb-2">{(t.namaz_labels as any)[name]}</span>
                            <span className="text-2xl md:text-5xl font-black">{namazTimes[name]}</span>
                         </div>
                       ))}
                    </div>
                  ) : <div>Syncing local base...</div>}
               </div>
               <div className="bg-[#121212] p-8 md:p-16 rounded-3xl md:rounded-[5rem] border-2 border-white/5 text-center">
                  <h2 className="text-3xl md:text-6xl font-serif font-black mb-6">{t.history_label}</h2>
                  <button onClick={() => setExpandedView('history')} className="w-full bg-white text-black py-4 md:py-8 rounded-full font-black text-sm md:text-2xl">Review Archives</button>
               </div>
            </div>
          )}
        </main>

        <footer className="bg-[#021a15] border-t border-[#d4af37]/20 p-4 md:p-6 text-center z-20 shadow-2xl">
           <p className="max-w-4xl mx-auto text-[9px] md:text-[11px] text-slate-500 font-bold uppercase tracking-widest">{t.disclaimer}</p>
        </footer>
      </div>

      {/* --- Overlays --- */}
      {expandedView !== 'none' && (
        <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col animate-in">
           <header className="bg-[#022c22] border-b border-[#d4af37]/20 p-6 flex justify-between items-center px-6 md:px-16">
              <button onClick={() => setExpandedView('none')} className="bg-[#d4af37] text-black px-6 py-2 rounded-full font-black text-[10px] md:text-xs uppercase">{t.back}</button>
              <h2 className="text-xl md:text-4xl font-serif font-black text-[#d4af37]">{expandedView.toUpperCase()}</h2>
           </header>
           <div className="flex-1 overflow-y-auto p-4 md:p-24 flex justify-center">
              <div className="w-full max-w-6xl bg-[#fefce8] text-black rounded-3xl md:rounded-[5rem] p-6 md:p-24 shadow-2xl manuscript-card border-4 border-[#d4af37]/30">
                 {expandedView === 'qibla' && (
                   <div className="flex flex-col items-center justify-center py-10">
                      <div className="relative w-64 h-64 md:w-96 md:h-96 rounded-full border-[12px] md:border-[24px] border-[#d4af37] flex items-center justify-center bg-[#0b1c18]">
                         <div className="absolute inset-0 rounded-full flex items-center justify-center transition-transform duration-500" style={{transform: `rotate(${-deviceHeading}deg)`}}>
                            <span className="absolute top-6 font-black text-[#d4af37] text-xl md:text-3xl">N</span>
                         </div>
                         <div className="absolute w-1 h-[80%] flex flex-col items-center transition-transform duration-1000" style={{transform: `rotate(${(qiblaDegree || 0) - deviceHeading}deg)`}}>
                            <div className="w-16 h-16 md:w-24 md:h-24 bg-[#9a3412] rounded-full flex items-center justify-center text-white shadow-2xl border-4 border-white -mt-10 relative z-20">
                               <span className="text-2xl md:text-4xl">🕋</span>
                            </div>
                            <div className="flex-1 w-1 bg-[#d4af37]"></div>
                         </div>
                      </div>
                      <div className="mt-12 text-center space-y-4">
                         <p className="text-4xl md:text-7xl font-serif font-black text-[#9a3412]">{Math.round(qiblaDegree || 0)}° Bearing</p>
                         <p className="text-sm md:text-xl opacity-60 font-medium italic">Station: {cityName}</p>
                      </div>
                   </div>
                 )}
                 {expandedView === 'salahMethod' && <div className="font-serif text-xl md:text-4xl leading-relaxed whitespace-pre-wrap">{salahMethodResult}</div>}
                 {expandedView === 'report' && <div className="font-serif text-xl md:text-4xl leading-relaxed whitespace-pre-wrap">{reportResult}</div>}
                 {expandedView === 'history' && (
                    <div className="space-y-6">
                       <h2 className="text-4xl md:text-6xl font-serif font-black text-center mb-10">{t.history_label}</h2>
                       {history.length > 0 ? history.map((h, i) => (
                          <div key={i} className="bg-black/5 p-6 rounded-2xl border-b-2 border-black/10 flex justify-between items-center">
                             <div className="flex flex-col">
                                <span className="text-[10px] font-black text-[#9a3412] uppercase mb-1">{h.type}</span>
                                <p className="text-base md:text-2xl font-serif italic">"{h.detail}"</p>
                             </div>
                          </div>
                       )) : <p className="text-center opacity-40">No records found.</p>}
                    </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {loading && (activeTab !== 'scholar') && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center text-center">
           <div className="w-20 h-20 md:w-32 md:h-32 border-[8px] md:border-[12px] border-[#d4af37]/20 border-t-[#d4af37] rounded-full animate-spin mb-10"></div>
           <p className="text-2xl md:text-4xl font-serif font-black text-[#d4af37] animate-pulse uppercase tracking-[0.5em]">{t.loading}</p>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&display=swap');
        .font-serif { font-family: 'Amiri', serif; }
        .font-urdu { font-family: 'Noto Nastaliq Urdu', serif; line-height: 2.8; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #d4af3730; border-radius: 20px; }
        .manuscript-card { background-image: url('https://www.transparenttextures.com/patterns/old-map.png'); background-blend-mode: overlay; }
        .animate-in { animation: fadeIn 0.6s both cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        select { background-image: none !important; }
      `}</style>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<AlMarifaApp />);
