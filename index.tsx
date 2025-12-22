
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
  Sunni: { en: "Sunni", ur: "سنی", fiqhs: ["Hanafi", "Shafi'i", "Maliki", "Hanbali", "Ahl-e-Hadith"], sources: "Sihah Sittah" },
  Shia: { en: "Shia", ur: "شیعہ", fiqhs: ["Jafari (Sistani)", "Jafari (Khamenei)", "Ismaili", "Zaydi"], sources: "Al-Kutub al-Arba'ah" },
  Other: { en: "Comparative", ur: "تقابلی", fiqhs: ["Universal/Comparative"], sources: "Academic Sources" }
};

const UI_TEXT = {
  en: {
    app_name: "Al-Ma'rifa", tagline: "The Nexus of Islamic Wisdom",
    home: "Gate", quran: "Quran", scholar: "Alim AI", wazaif: "Wazaif", tools: "Scholarly Kit", hadith: "Hadith",
    loading: "Consulting Manuscripts...", juz_title: "Traditional Paras", surah_title: "Surahs",
    report_btn: "Formulate Report", taqreer: "Knowledge Taqreer", search: "Search", seek: "Seek",
    back: "Back to Portal", namaz: "Prayer Times", qibla: "Qibla Compass",
    method_label: "Salah Methodology", method_desc: "Authentic step-by-step Salah guide for your Fiqh.",
    disclaimer: "ACADEMIC NOTICE: This interface is a scholarly research tool. Not a substitute for a physical Alim. Consult local authorities for binding Fatwas.",
    source_label: "Bibliographic Source", procedure_label: "Methodology",
    history_label: "Tehqeeq Tareekh", report_desc: "Analyze your journey.",
    loc_acquiring: "Locating Seeker...", loc_default: "Makkah Al-Mukarramah",
    quota_error: "API Quota Exhausted. Please select a personal paid API key."
  },
  ur: {
    app_name: "المعرفہ", tagline: "اسلامی حکمت کا مرکز",
    home: "گیٹ", quran: "قرآن", scholar: "عالمِ دین", wazaif: "وظائف", tools: "علمی معاونات", hadith: "حدیث",
    loading: "تحقیق جاری ہے...", juz_title: "تیس پارے", surah_title: "سورتیں",
    report_btn: "علمی رپورٹ", taqreer: "علمی تقریر (رپورٹ)", search: "تلاش کریں", seek: "طلب کریں",
    back: "واپس پورٹل", namaz: "اوقاتِ نماز", qibla: "قبلہ رخ",
    method_label: "طریقہ نماز", method_desc: "آپ کے فقہ کے مطابق نماز کا مستند اور تفصیلی طریقہ۔",
    disclaimer: "علمی نوٹس: یہ اے آئی انٹرفیس ایک تحقیقی آلہ ہے۔ یہ کسی مستند عالمِ دین کا نعم البدل نہیں۔ شرعی فیصلے یا فتاویٰ کے لیے اپنے قریبی عالم سے رجوع کریں۔",
    source_label: "علمی ماخذ", procedure_label: "طریقہ کار",
    history_label: "تحقیقِ تاریخ", report_desc: "اپنے علمی سفر کا جائزہ لیں۔",
    loc_acquiring: "مقام کی تلاش...", loc_default: "مکہ مکرمہ",
    quota_error: "اے پی آئی کا کوٹہ ختم ہو گیا ہے۔ براہ کرم اپنی پیڈ اے پی آئی کی منتخب کریں۔"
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
  const [wazaifQuery, setWazaifQuery] = useState('');
  const [wazaifResult, setWazaifResult] = useState<string | null>(null);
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

    const saved = localStorage.getItem('almarifa_v12_history');
    if (saved) setHistory(JSON.parse(saved));

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('deviceorientationabsolute', handleOrientation);
    };
  }, [fiqh]);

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
          // Absolute fallback to Makkah if user denies or it fails
          const defaultLat = 21.4225;
          const defaultLng = 39.8262;
          fetchNamazTimes(defaultLat, defaultLng);
          calculateQibla(defaultLat, defaultLng);
          setCityName(t.loc_default);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  };

  const fetchCityName = async (lat: number, lng: number) => {
    try {
      // Prioritize identifying the actual city
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
      const data = await res.json();
      const area = data.city || data.locality || data.principalSubdivision || t.loc_default;
      setCityName(area);
    } catch (e) { 
      setCityName(t.loc_default); 
    }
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
      if (data && data.data) setNamazTimes(data.data.timings);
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
      const editions = ["quran-uthmani", "en.sahih", "ur.ahmedali"];
      let dataArray: any[] = [];
      if (type === 'surah') {
        const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/editions/${editions.join(',')}`);
        const data = await res.json();
        dataArray = data.data;
      } else {
        const results = await Promise.all(editions.map(ed => 
          fetch(`https://api.alquran.cloud/v1/juz/${num}/${ed}`).then(r => r.json())
        ));
        dataArray = results.map(r => r.data);
      }
      if (dataArray && dataArray.length > 0) setAyahs(dataArray);

      const name = type === 'surah' 
        ? surahs.find(s => s.number === num)?.name || `Surah ${num}`
        : (lang === 'ur' ? PARA_NAMES_UR[num-1] : PARA_NAMES_EN[num-1]);
      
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
      const prompt = mode === 'report' ? "Provide an executive summary of my recent religious studies." : mode === 'salahMethod' ? `Detailed step-by-step guide for Salah (Namaz) according to ${sect} ${fiqh} with scholarly citations.` : query;
      const response = await ai.models.generateContent({
        model: MODELS.scholar,
        contents: [{ parts: [{ text: prompt }] }],
        config: { systemInstruction: `High-Tier Alim Scholar. Lang: ${lang}. Sect: ${sect}. Fiqh: ${fiqh}. Use strictly authenticated sources like Sihah Sittah or Al-Kutub al-Arba'ah where applicable. Cite books.` }
      });
      const text = response.text;
      if (mode === 'scholar') setChatMessages(prev => [...prev, { role: 'model', text }]);
      else if (mode === 'hadith') setHadithResult(text);
      else if (mode === 'wazaif') setWazaifResult(text);
      else if (mode === 'report') { setReportResult(text); setExpandedView('report'); }
      else if (mode === 'salahMethod') { setSalahMethodResult(text); setExpandedView('salahMethod'); }
      setShowQuotaError(false);
    } catch (err: any) { 
      console.error(err);
      if (err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED')) {
        setShowQuotaError(true);
      }
    } finally { setLoading(false); }
  };

  const openKeySelection = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setShowQuotaError(false);
    }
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
    const query = lang === 'ur' ? `آیت "${ayah.text}" کی مستند تفسیر بیان کریں جس میں فقہ ${fiqh} کا پہلو بھی شامل ہو۔` : `Explain the Tafsir of: "${ayah.text}", from the ${fiqh} perspective.`;
    setActiveTab('scholar');
    handleAIQuery(query, 'scholar');
  };

  const updateHistory = (type: string, detail: string) => {
    const newItem = { type, detail, timestamp: new Date().toISOString() };
    const newHistory = [newItem, ...history].slice(0, 30);
    setHistory(newHistory);
    localStorage.setItem('almarifa_v12_history', JSON.stringify(newHistory));
  };

  return (
    <div className={`flex h-screen bg-[#050505] text-[#fefce8] overflow-hidden ${lang === 'ur' ? 'rtl font-urdu' : 'ltr font-sans'}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      
      {/* --- Sidebar Navigation --- */}
      <nav className="w-24 bg-[#021a15] border-x border-[#d4af37]/20 flex flex-col items-center py-10 space-y-8 z-30 shadow-2xl">
        <div onClick={() => setActiveTab('home')} className="w-16 h-16 bg-[#9a3412] rounded-3xl flex items-center justify-center cursor-pointer border-2 border-[#d4af37] shadow-xl hover:scale-110 transition-all">
          <span className="text-4xl font-black">ع</span>
        </div>
        {[
          { id: 'quran', icon: '📖', label: t.quran },
          { id: 'hadith', icon: '📚', label: t.hadith },
          { id: 'scholar', icon: '👨‍🏫', label: t.scholar },
          { id: 'wazaif', icon: '✨', label: t.wazaif },
          { id: 'tools', icon: '📜', label: t.tools }
        ].map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id as any)} className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all ${activeTab === item.id ? 'bg-[#9a3412] text-white shadow-lg' : 'text-slate-500 hover:text-[#d4af37]'}`}>
            <span className="text-2xl">{item.icon}</span>
            <span className="text-[7px] font-black uppercase mt-1 tracking-widest text-center">{(t as any)[item.id]}</span>
          </button>
        ))}
        <div className="flex-1"></div>
        <button onClick={() => setLang(l => l === 'en' ? 'ur' : 'en')} className="w-12 h-12 rounded-full border border-[#d4af37]/40 flex items-center justify-center text-[10px] font-black hover:bg-[#d4af37] hover:text-black transition-all">
          {lang === 'en' ? 'اردو' : 'EN'}
        </button>
      </nav>

      {/* --- Main Workspace --- */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <header className="bg-[#022c22] border-b border-[#d4af37]/20 p-4 z-20 shadow-xl flex justify-between items-center px-10">
          <div className="flex space-x-4 space-x-reverse">
             <select value={sect} onChange={e => setSect(e.target.value)} className="bg-black text-[10px] px-6 py-2 rounded-full border border-[#d4af37]/40 text-white font-bold outline-none cursor-pointer">
                {Object.keys(SECTS).map(s => <option key={s} value={s}>{(SECTS as any)[s][lang]}</option>)}
             </select>
             <select value={fiqh} onChange={e => setFiqh(e.target.value)} className="bg-black text-[10px] px-6 py-2 rounded-full border border-[#d4af37]/40 text-white font-bold outline-none cursor-pointer">
                {(SECTS as any)[sect].fiqhs.map((f: string) => <option key={f} value={f}>{f}</option>)}
             </select>
          </div>
          <div className="flex items-center space-x-6 space-x-reverse">
             <div className="text-right hidden sm:block">
                <span className="text-[9px] font-black text-[#d4af37] block uppercase tracking-widest opacity-60">Seeker Station</span>
                <span className="text-lg font-serif font-black">{cityName || t.loc_acquiring}</span>
             </div>
             <button onClick={detectLocation} className="text-[#d4af37] hover:scale-110 transition-transform">🔄</button>
             <div className="w-3 h-3 rounded-full bg-[#d4af37] shadow-[0_0_10px_#d4af37] animate-pulse"></div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto custom-scrollbar bg-black p-6 md:p-12">
          
          {showQuotaError && (
             <div className="mb-10 bg-red-950/40 border-2 border-red-500/50 p-8 rounded-[2rem] flex flex-col items-center space-y-4 animate-in">
                <p className="text-2xl font-serif text-center">{t.quota_error}</p>
                <button onClick={openKeySelection} className="bg-red-600 text-white px-10 py-3 rounded-full font-black text-sm uppercase tracking-widest shadow-xl">Select API Key</button>
             </div>
          )}

          {activeTab === 'home' && (
            <div className="max-w-7xl mx-auto space-y-16 py-10 animate-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="bg-[#0b1c18] border-2 border-[#d4af37]/20 p-12 rounded-[4rem] shadow-2xl flex flex-col justify-center items-center text-center manuscript-card relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-5 text-9xl group-hover:scale-110 transition-transform">🕌</div>
                  <div className="mb-10">
                    <h3 className="text-[#d4af37] font-black text-xs uppercase tracking-[0.4em] mb-2">{t.namaz} — {cityName || t.loc_acquiring}</h3>
                    <p className="text-xl font-serif font-black text-white/50">{cityName ? `Station identified: ${cityName}` : t.loc_acquiring}</p>
                  </div>
                  {namazTimes ? (
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-6 w-full">
                      {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(n => (
                        <div key={n} className="flex flex-col items-center bg-black/60 p-5 rounded-[2.5rem] border border-[#d4af37]/10 hover:border-[#d4af37] transition-all">
                          <span className="text-[8px] font-black text-[#d4af37] opacity-60 mb-2 uppercase tracking-tighter">{n}</span>
                          <span className="text-base font-black text-white">{namazTimes[n]}</span>
                        </div>
                      ))}
                    </div>
                  ) : <div className="animate-pulse text-2xl font-serif italic text-white/40">Syncing with local star charts...</div>}
                </div>

                <div className="bg-[#121212] border-2 border-[#d4af37]/20 p-12 rounded-[4rem] shadow-2xl flex items-center space-x-12 space-x-reverse cursor-pointer hover:bg-[#1a1a1a] transition-all group" onClick={() => setExpandedView('qibla')}>
                  <div className="relative w-40 h-40 rounded-full border-4 border-[#d4af37]/40 flex items-center justify-center bg-white/5 shadow-[inset_0_0_30px_rgba(255,255,255,0.05)]">
                    <div className="absolute inset-0 transition-transform duration-500 ease-out" style={{transform: `rotate(${-deviceHeading}deg)`}}>
                       <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-black text-[#d4af37]">N</span>
                    </div>
                    <div className="absolute w-1 h-28 flex flex-col items-center transition-transform duration-1000 ease-out" style={{transform: `rotate(${(qiblaDegree || 0) - deviceHeading}deg)`}}>
                      <div className="w-8 h-8 bg-[#9a3412] rounded-full border-2 border-white shadow-2xl flex items-center justify-center text-[10px] -mt-4 group-hover:scale-110 transition-transform relative z-10">🕋</div>
                      <div className="flex-1 w-1 bg-gradient-to-b from-[#d4af37] to-transparent"></div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-[#d4af37] font-black text-xs uppercase tracking-[0.4em] mb-3">{t.qibla}</h3>
                    <p className="text-5xl font-serif font-black">{Math.round(qiblaDegree || 0)}° Bearing</p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-4 pt-4 border-t border-white/5">Tap to calibrate</p>
                  </div>
                </div>
              </div>

              <div className="text-center py-10 relative">
                <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none text-[30rem] font-serif translate-y-10">المعرفہ</div>
                <h1 className="text-[10rem] font-serif font-black text-[#fefce8] tracking-tighter drop-shadow-2xl relative z-10 leading-none">{t.app_name}</h1>
                <p className="text-4xl text-[#d4af37] font-medium tracking-wide mt-6 relative z-10">{t.tagline}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
                {[ {id:'quran', i:'📖'}, {id:'hadith', i:'📚'}, {id:'scholar', i:'👨‍🏫'}, {id:'wazaif', i:'✨'} ].map(item => (
                  <button key={item.id} onClick={() => setActiveTab(item.id as any)} className="bg-[#121212] p-14 rounded-[5rem] border border-white/5 hover:border-[#d4af37] transition-all group active:scale-95 shadow-xl relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 p-6 opacity-5 text-[14rem] group-hover:scale-105 transition-transform">{item.i}</div>
                    <div className="text-7xl mb-6 relative z-10">{item.i}</div>
                    <h3 className="text-3xl font-black group-hover:text-[#d4af37] relative z-10">{(t as any)[item.id]}</h3>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'quran' && (
            <div className="max-w-7xl mx-auto space-y-16">
               {!currentContent ? (
                 <div className="animate-in grid grid-cols-2 md:grid-cols-5 gap-8">
                   <div className="col-span-full flex justify-center space-x-6 space-x-reverse mb-14">
                      <button onClick={() => setViewMode('surah')} className={`px-14 py-5 rounded-full font-black text-sm border-2 transition-all ${viewMode === 'surah' ? 'bg-[#d4af37] text-black border-[#d4af37] shadow-lg' : 'border-white/10 text-slate-500'}`}>{t.surah_title}</button>
                      <button onClick={() => setViewMode('juz')} className={`px-14 py-5 rounded-full font-black text-sm border-2 transition-all ${viewMode === 'juz' ? 'bg-[#d4af37] text-black border-[#d4af37] shadow-lg' : 'border-white/10 text-slate-500'}`}>{t.juz_title}</button>
                   </div>
                   {(viewMode === 'surah' ? surahs : PARA_NAMES_UR).map((s: any, i: number) => {
                     const num = viewMode === 'surah' ? s.number : i + 1;
                     const name = viewMode === 'surah' ? s.name : (lang === 'ur' ? s : PARA_NAMES_EN[i]);
                     return (
                       <button key={i} onClick={() => loadContent(viewMode as any, num)} className="bg-[#121212] p-10 rounded-[2.5rem] border border-[#d4af37]/10 hover:border-[#d4af37] transition-all text-center group shadow-xl">
                         <span className="text-4xl font-serif font-black text-[#d4af37] block group-hover:scale-110 transition-transform">{name}</span>
                         <span className="text-[10px] text-slate-500 font-black mt-5 block uppercase tracking-widest">{viewMode} {num}</span>
                       </button>
                     );
                   })}
                 </div>
               ) : (
                 <div className="bg-[#fefce8] text-black rounded-[5rem] p-12 lg:p-24 shadow-[0_50px_100px_rgba(0,0,0,0.4)] animate-in" dir="rtl">
                    <div className="flex justify-between items-center mb-24 border-b-4 border-black/5 pb-16">
                       <button onClick={() => setCurrentContent(null)} className="text-[#9a3412] font-black text-sm uppercase border-b-2 border-[#9a3412] tracking-widest hover:scale-110 transition-transform">{t.back}</button>
                       <div className="text-center">
                          <h2 className="text-7xl lg:text-8xl font-serif font-black text-[#022c22]">{currentContent.name}</h2>
                          <p className="text-xs font-black uppercase tracking-[0.5em] text-[#9a3412] mt-6">{currentContent.englishName}</p>
                       </div>
                       <div className="flex flex-col items-center bg-[#022c22]/5 p-6 rounded-[2.5rem] border-2 border-[#022c22]/10 shadow-sm">
                          <span className="text-[9px] font-black uppercase text-[#9a3412] mb-2 tracking-widest">Reciter</span>
                          <select value={selectedQari} onChange={e => setSelectedQari(e.target.value)} className="bg-transparent font-black text-sm outline-none border-none cursor-pointer">
                             {QARIS.map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
                          </select>
                       </div>
                    </div>
                    {loading ? <div className="text-center py-40 text-5xl font-serif animate-pulse text-[#022c22]">Unrolling Divine Parchment...</div> : (
                      <div className="space-y-12">
                         {ayahs[0]?.ayahs.map((ayah: any, idx: number) => (
                           <div key={idx} className={`p-10 lg:p-14 rounded-[4rem] border-2 border-transparent shadow-lg bg-white relative flex flex-col gap-10 overflow-hidden ${playingAyah === ayah.number ? 'ring-8 ring-[#d4af37]/20 border-[#d4af37]' : ''}`}>
                              {/* Isolated Sections to prevent mixing */}
                              <div className="flex flex-col lg:flex-row gap-10 items-start">
                                 <div className="flex flex-col items-center space-y-6 shrink-0 pt-4">
                                    <div className="w-20 h-20 rounded-full bg-[#022c22] text-[#fefce8] flex items-center justify-center font-black text-2xl shadow-xl border-4 border-[#d4af37]/40">{ayah.numberInSurah}</div>
                                    <button onClick={() => playRecitation(ayah.number)} className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-2xl transition-all ${playingAyah === ayah.number ? 'bg-emerald-600 animate-pulse' : 'bg-[#9a3412]'}`}>{playingAyah === ayah.number ? <span className="text-2xl">⏸</span> : <span className="text-2xl">▶</span>}</button>
                                    <button onClick={() => explainAyah(ayah)} className="text-[10px] font-black uppercase text-[#9a3412] border-b-2 border-[#9a3412] hover:bg-[#9a3412] hover:text-white px-5 py-2 rounded-full transition-all">Tafsir</button>
                                 </div>
                                 <div className="flex-1 text-right w-full">
                                    {/* Section 1: Noble Arabic */}
                                    <div className="mb-10 pb-10 border-b border-black/5">
                                       <span className="text-[9px] font-black text-[#022c22]/40 uppercase tracking-[0.6em] mb-4 block">Al-Qur'an Al-Karim</span>
                                       <p className="text-4xl lg:text-6xl leading-[2] font-serif text-black font-bold break-words">{ayah.text}</p>
                                    </div>
                                    
                                    {/* Section 2: English (Strictly Isolated) */}
                                    <div className="bg-[#9a3412]/5 p-8 rounded-[3rem] border-r-[12px] border-[#9a3412] text-left mb-6" dir="ltr">
                                       <span className="text-[9px] font-black text-[#9a3412] uppercase tracking-widest mb-3 block">Sahih International (English)</span>
                                       <p className="text-lg lg:text-xl italic opacity-90 leading-[1.6] font-medium font-sans max-w-full overflow-hidden">"{ayahs[1].ayahs[idx].text}"</p>
                                    </div>

                                    {/* Section 3: Urdu (Strictly Isolated) */}
                                    <div className="bg-[#022c22]/5 p-8 rounded-[3rem] border-r-[12px] border-[#022c22] text-right" dir="rtl">
                                       <span className="text-[9px] font-black text-[#022c22] uppercase tracking-widest mb-3 block">اردو ترجمہ (احمد علی)</span>
                                       <p className="text-3xl lg:text-4xl text-[#022c22] leading-[2.5] font-bold font-urdu break-words">{ayahs[2].ayahs[idx].text}</p>
                                    </div>
                                 </div>
                              </div>
                           </div>
                         ))}
                      </div>
                    )}
                 </div>
               )}
            </div>
          )}

          {activeTab === 'scholar' && (
            <div className="h-full flex flex-col max-w-5xl mx-auto">
               <div className="flex-1 overflow-y-auto space-y-12 pb-48 custom-scrollbar">
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 py-20 pointer-events-none">
                       <span className="text-[16rem]">🕌</span>
                       <p className="text-5xl font-serif italic text-center px-10">Converse with the Alim AI for deep scholarly insights.</p>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in`}>
                       <div className={`max-w-[85%] p-12 lg:p-16 rounded-[4rem] shadow-2xl ${msg.role === 'user' ? 'bg-[#9a3412] text-white border-b-8 border-black/20' : 'bg-[#0b1c18] border-2 border-[#d4af37]/20 manuscript-card text-[#fefce8]'}`}>
                          <p className="text-3xl font-serif leading-[2] whitespace-pre-wrap">{msg.text}</p>
                       </div>
                    </div>
                  ))}
               </div>
               <div className="fixed bottom-12 left-24 right-0 px-12 flex justify-center z-40">
                  <form onSubmit={e => { e.preventDefault(); handleAIQuery(chatInput, 'scholar'); setChatInput(''); }} className="w-full max-w-4xl bg-[#121212]/95 p-4 rounded-full border-2 border-[#d4af37]/40 flex shadow-[0_30px_60px_rgba(0,0,0,0.6)] backdrop-blur-3xl">
                     <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Engage in scholarly dialogue..." className="flex-1 bg-transparent px-10 text-2xl outline-none text-white font-serif"/>
                     <button type="submit" className="bg-[#9a3412] w-20 h-20 rounded-full flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all group">
                       <svg className="w-10 h-10 text-white group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" strokeWidth={2}/></svg>
                     </button>
                  </form>
               </div>
            </div>
          )}

          {activeTab === 'hadith' && (
            <div className="max-w-6xl mx-auto space-y-16">
               <div className="text-center">
                  <h2 className="text-8xl font-serif font-black mb-6">{t.hadith}</h2>
                  <p className="text-[#d4af37] text-sm font-black uppercase tracking-[0.3em] opacity-80">Authenticated Traditions: {(SECTS as any)[sect].sources}</p>
               </div>
               <form onSubmit={e => { e.preventDefault(); handleAIQuery(hadithQuery, 'hadith'); }} className="relative bg-[#121212] p-2 rounded-full border-2 border-[#d4af37]/30 flex items-center shadow-2xl focus-within:border-[#d4af37] transition-all">
                  <input type="text" value={hadithQuery} onChange={e => setHadithQuery(e.target.value)} placeholder="Consult the Prophet's words (PBUH)..." className="flex-1 bg-transparent px-10 text-2xl border-none outline-none py-8 text-white font-serif"/>
                  <button type="submit" className="bg-[#d4af37] text-black px-16 py-8 rounded-full font-black text-2xl shadow-xl hover:bg-white transition-all">{t.search}</button>
               </form>
               {hadithResult && <div className="bg-[#0b1c18] p-20 rounded-[5rem] border border-[#d4af37]/30 shadow-2xl manuscript-card animate-in"><p className="text-4xl font-serif leading-[2] whitespace-pre-wrap">{hadithResult}</p></div>}
            </div>
          )}

          {activeTab === 'tools' && (
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 animate-in pb-20">
               <div className="bg-[#0b1c18] p-16 rounded-[5rem] border-2 border-[#d4af37]/20 shadow-2xl manuscript-card text-center group hover:border-[#d4af37] transition-all">
                  <h2 className="text-6xl font-serif font-black mb-8 pb-8 border-b border-[#d4af37]/10">{t.taqreer}</h2>
                  <p className="opacity-60 mb-12 italic text-2xl px-10">{t.report_desc}</p>
                  <button onClick={() => handleAIQuery('', 'report')} className="w-full bg-[#d4af37] text-black py-10 rounded-full font-black text-3xl shadow-xl hover:bg-white transition-all">{t.report_btn}</button>
               </div>
               <div className="bg-[#121212] p-16 rounded-[5rem] border-2 border-[#9a3412]/20 shadow-2xl text-center group hover:border-[#9a3412] transition-all">
                  <h2 className="text-6xl font-serif font-black mb-8 pb-8 border-b border-[#d4af37]/10">{t.method_label}</h2>
                  <p className="opacity-60 mb-12 italic text-2xl px-10">{t.method_desc}</p>
                  <button onClick={() => handleAIQuery('', 'salahMethod')} className="w-full bg-[#9a3412] text-white py-10 rounded-full font-black text-3xl shadow-xl hover:bg-[#d4af37] transition-all">Observe Salah Guide</button>
               </div>
               <div className="bg-[#121212] p-16 rounded-[5rem] border-2 border-white/5 shadow-2xl text-center group hover:border-white/20 transition-all">
                  <h2 className="text-6xl font-serif font-black mb-8 pb-8 border-b border-[#d4af37]/10">{t.history_label}</h2>
                  <p className="opacity-60 mb-12 italic text-2xl px-10">Review your past scholarly inquiries.</p>
                  <button onClick={() => setExpandedView('history')} className="w-full bg-white text-black py-10 rounded-full font-black text-3xl shadow-xl hover:bg-slate-200 transition-all">History</button>
               </div>
               <div className="bg-[#022c22]/30 p-16 rounded-[5rem] border-2 border-[#d4af37]/20 shadow-2xl text-center">
                  <h2 className="text-6xl font-serif font-black mb-10 pb-8 border-b border-[#d4af37]/10">{t.namaz}</h2>
                  <div className="mb-10 flex flex-col items-center">
                     <span className="text-xs font-black text-[#d4af37] uppercase tracking-[0.5em] opacity-60 mb-3">Station Identified</span>
                     <p className="text-4xl font-serif font-black">{cityName || t.loc_acquiring}</p>
                  </div>
                  {namazTimes ? (
                    <div className="grid grid-cols-2 gap-10">
                       {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(name => (
                         <div key={name} className="bg-black/60 p-12 rounded-[3rem] flex flex-col items-center border border-white/5 shadow-inner hover:bg-[#d4af37]/10 transition-all">
                            <span className="text-[10px] font-black text-[#d4af37] tracking-[0.4em] uppercase mb-4">{name}</span>
                            <span className="text-6xl font-black">{namazTimes[name]}</span>
                         </div>
                       ))}
                    </div>
                  ) : <div className="text-center p-16 opacity-40 animate-pulse text-3xl font-serif italic">Syncing namaz station...</div>}
               </div>
            </div>
          )}
        </main>

        <footer className="bg-[#021a15] border-t border-[#d4af37]/20 p-6 text-center z-20 shadow-2xl flex flex-col items-center">
           <p className="max-w-4xl mx-auto text-[11px] text-slate-500 font-bold uppercase tracking-[0.4em] leading-loose mb-3">{t.disclaimer}</p>
           <button onClick={openKeySelection} className="text-[9px] font-black text-[#d4af37]/40 uppercase tracking-widest border border-[#d4af37]/20 px-4 py-1 rounded-full hover:bg-[#d4af37]/10 transition-all">System Connection & API</button>
        </footer>
      </div>

      {/* --- Overlay Components --- */}
      {expandedView !== 'none' && (
        <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col animate-in duration-500">
           <header className="bg-[#022c22] border-b border-[#d4af37]/20 p-8 flex justify-between items-center px-16">
              <button onClick={() => setExpandedView('none')} className="bg-[#d4af37] text-black px-10 py-4 rounded-full font-black text-xs uppercase tracking-widest shadow-xl hover:scale-105 transition-transform">← {t.back}</button>
              <h2 className="text-4xl font-serif font-black text-[#d4af37] uppercase tracking-widest">{t[expandedView as keyof typeof t] || expandedView}</h2>
           </header>
           <div className="flex-1 overflow-y-auto p-12 lg:p-24 flex justify-center bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]">
              <div className="w-full max-w-6xl bg-[#fefce8] text-black rounded-[5rem] p-16 lg:p-32 shadow-2xl manuscript-card relative border-4 border-[#d4af37]/30">
                 {expandedView === 'qibla' && (
                   <div className="flex flex-col items-center justify-center py-20 relative">
                      <div className="relative w-96 h-96 lg:w-[32rem] lg:h-[32rem] rounded-full border-[24px] border-[#d4af37] flex items-center justify-center shadow-[0_80px_120px_rgba(0,0,0,0.6)] bg-[#0b1c18] overflow-hidden">
                         <div className="absolute inset-0 opacity-10 flex items-center justify-center scale-150 rotate-[45deg]">
                            <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/az-subtle.png')]"></div>
                         </div>
                         <div className="absolute inset-0 rounded-full flex items-center justify-center pointer-events-none transition-transform duration-500 ease-out" style={{transform: `rotate(${-deviceHeading}deg)`}}>
                            <span className="absolute top-12 font-black text-[#d4af37] text-3xl">N</span>
                            <span className="absolute right-12 font-black text-[#d4af37]/20 text-xl">E</span>
                            <span className="absolute bottom-12 font-black text-[#d4af37]/20 text-xl">S</span>
                            <span className="absolute left-12 font-black text-[#d4af37]/20 text-xl">W</span>
                         </div>
                         <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                            <p className="text-xs font-black text-[#d4af37]/60 uppercase tracking-[0.5em] mt-32">{cityName ? `Station: ${cityName}` : 'Aligning to True North'}</p>
                         </div>
                         <div className="w-10 h-10 rounded-full bg-black z-10 border-4 border-[#d4af37] shadow-xl"></div>
                         {/* Precision Astro Needle */}
                         <div className="absolute w-2 h-[85%] flex flex-col items-center transition-transform duration-1000 cubic-bezier(0.2, 0.8, 0.2, 1)" style={{transform: `rotate(${(qiblaDegree || 0) - deviceHeading}deg)`}}>
                            <div className="w-24 h-24 bg-[#9a3412] rounded-full flex items-center justify-center text-white shadow-[0_0_50px_rgba(154,52,18,0.5)] border-4 border-[#fefce8] -mt-12 relative z-20">
                               <span className="text-4xl">🕋</span>
                            </div>
                            <div className="flex-1 w-2 bg-gradient-to-t from-transparent via-[#d4af37] to-[#d4af37] rounded-full shadow-2xl relative">
                               <div className="absolute top-0 w-6 h-6 bg-[#d4af37] rotate-45 -mt-3 -left-2 shadow-xl"></div>
                            </div>
                         </div>
                      </div>
                      <div className="mt-24 text-center space-y-8">
                         <div className="bg-black/5 px-12 py-6 rounded-[3rem] border border-black/10">
                            <span className="text-xs font-black text-[#9a3412] uppercase tracking-[0.5em] mb-3 block">Detected Local Station</span>
                            <h2 className="text-6xl font-serif font-black text-[#022c22]">{cityName || t.loc_acquiring}</h2>
                         </div>
                         <p className="text-8xl font-serif font-black text-[#9a3412] tracking-tighter">{Math.round(qiblaDegree || 0)}° Bearing</p>
                         <p className="text-xl opacity-60 font-medium italic max-w-lg mx-auto leading-relaxed">The Astro-instrument indicates the direct orientation to the Noble Kaaba from your station in {cityName}. {!hasCompass && "Calculated from True North relative to your screen top."}</p>
                      </div>
                   </div>
                 )}
                 {expandedView === 'salahMethod' && <div className="font-serif text-4xl leading-[2.5] whitespace-pre-wrap p-10">{salahMethodResult}</div>}
                 {expandedView === 'report' && <div className="font-serif text-4xl leading-[2.5] whitespace-pre-wrap p-10">{reportResult}</div>}
                 {expandedView === 'history' && (
                    <div className="space-y-12 p-10">
                       <h2 className="text-6xl font-serif font-black text-center mb-20">{t.history_label}</h2>
                       {history.length > 0 ? history.map((h, i) => (
                          <div key={i} className="bg-black/5 p-12 rounded-[4rem] border-b-2 border-black/10 flex justify-between items-center hover:bg-black/10 transition-all">
                             <div className="flex flex-col">
                                <span className="text-xs font-black text-[#9a3412] uppercase tracking-widest mb-2">{h.type}</span>
                                <p className="text-3xl font-serif italic text-slate-800">"{h.detail}"</p>
                             </div>
                             <span className="text-sm opacity-40 font-bold bg-white px-6 py-2 rounded-full">{new Date(h.timestamp).toLocaleDateString()}</span>
                          </div>
                       )) : <p className="text-center opacity-40 text-3xl font-serif italic">The record of your scholarly journey is currently empty.</p>}
                    </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {loading && (activeTab !== 'scholar') && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-3xl flex flex-col items-center justify-center text-center">
           <div className="w-40 h-40 border-[12px] border-[#d4af37]/20 border-t-[#d4af37] rounded-full animate-spin mb-16 shadow-[0_0_60px_#d4af3730]"></div>
           <p className="text-6xl font-serif font-black text-[#d4af37] animate-pulse tracking-widest">{t.loading}</p>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&display=swap');
        .font-serif { font-family: 'Amiri', serif; }
        .font-urdu { font-family: 'Noto Nastaliq Urdu', serif; line-height: 2.8; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #d4af3740; border-radius: 20px; }
        .manuscript-card { background-image: url('https://www.transparenttextures.com/patterns/old-map.png'); background-blend-mode: overlay; }
        .animate-in { animation: fadeIn 0.8s both cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        select { background-image: none !important; }
        option { background: #0b1c18; color: white; }
      `}</style>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<AlMarifaApp />);
