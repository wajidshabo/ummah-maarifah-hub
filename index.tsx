
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- Constants & Config ---
const MODELS = {
  scholar: 'gemini-3-pro-preview',
  utility: 'gemini-3-flash-preview',
};

const SECT_MATRIX: Record<string, string[]> = {
  Sunni: ["حنفی", "شافعی", "مالکی", "حنبلی", "اہلِ حدیث"],
  Shia: ["جعفری (اثنا عشری)", "اسماعیلی", "زیدی"],
  General: ["علمی و تقابلی"]
};

const QARI_LIST = [
  { id: 'ar.alafasy', name: 'مشاری راشد العفاسی' },
  { id: 'ar.menshawi', name: 'محمد صدیق المنشاوی' },
  { id: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد' },
  { id: 'ar.hussary', name: 'محمود خلیل الحصری' }
];

const PARA_NAMES_UR = [
  "الف لام میم", "سیقول", "تلک الرسل", "لن تنالوا", "والمحصنات", "لا یحب اللہ", "واذا سمعوا", "ولو اننا", "قال الملاء", "واعلموا",
  "یعتذرون", "ومامن دابۃ", "وما ابرئ", "الر", "سبحان الذی", "قال الم", "اقترب", "قد افلح", "وقال الذین", "امن خلق",
  "اتل ما اوحی", "ومن یقنت", "وما لی", "فمن اظلم", "الیہ یرد", "حم", "قال فما خطبکم", "قد سمع اللہ", "تبارک الذی", "عم یتساءلون"
];

const HIJRI_MONTHS_UR = ["محرم الحرام", "صفر المظفر", "ربیع الاول", "ربیع الثانی", "جمادی الاول", "جمادی الثانی", "رجب المرجب", "شعبان المعظم", "رمضان المبارک", "شوال المکرم", "ذوالقعدہ", "ذوالحجہ"];

const AlMarifaApp = () => {
  // --- Core State ---
  const [sect, setSect] = useState<string | null>(null);
  const [fiqh, setFiqh] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [loading, setLoading] = useState(false);
  const [showSectPicker, setShowSectPicker] = useState(false);

  // --- Location & Time ---
  const [namazTimes, setNamazTimes] = useState<any>(null);
  const [hijriDate, setHijriDate] = useState<any>(null);
  const [dailyReminder, setDailyReminder] = useState<string>("تحقیق جاری ہے...");
  const [iftarCountdown, setIftarCountdown] = useState<string>("00:00:00");
  const [adhanEnabled, setAdhanEnabled] = useState(false);
  const [userCoords, setUserCoords] = useState<{lat: number, lng: number} | null>(null);

  // --- Quran Player ---
  const [surahList, setSurahList] = useState<any[]>([]);
  const [currentContent, setCurrentContent] = useState<any>(null);
  const [ayahData, setAyahData] = useState<{ arabic: any[], urdu: any[] }>({ arabic: [], urdu: [] });
  const [selectedQari, setSelectedQari] = useState(QARI_LIST[0].id);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [recitationMode, setRecitationMode] = useState<'single' | 'repeat' | 'auto'>('auto');
  const [volume, setVolume] = useState(0.8);

  // --- AI & Search ---
  const [queries, setQueries] = useState<Record<string, string>>({ hadith: '', scholar: '', taleem: '', wazaif: '' });
  const [history, setHistory] = useState<Record<string, any[]>>({ hadith: [], scholar: [], taleem: [], wazaif: [] });
  const [tafseers, setTafseers] = useState<Record<number, string>>({});
  const [selectedFile, setSelectedFile] = useState<{data: string, mimeType: string, name: string} | null>(null);

  // --- Hall & Qibla ---
  const [activeHall, setActiveHall] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [compassHeading, setCompassHeading] = useState<number>(0);
  const [qiblaAngle, setQiblaAngle] = useState<number>(0);
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [hallMessages, setHallMessages] = useState<{user: string, text: string, time: string, role: string, isSpeaker?: boolean}[]>([]);
  const [chatInput, setChatInput] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const ayahRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // --- Effects ---
  useEffect(() => {
    if (sect && fiqh) {
      detectLocation();
      fetchSurahList();
      generateReminder();
    }
  }, [sect, fiqh]);

  useEffect(() => {
    const ticker = setInterval(updateClocks, 1000);
    return () => clearInterval(ticker);
  }, [namazTimes, adhanEnabled]);

  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [hallMessages]);

  useEffect(() => {
    if (playingAyah !== null && ayahRefs.current[playingAyah]) {
      ayahRefs.current[playingAyah]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [playingAyah]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (activeTab === 'qibla') {
      const handleOrientation = (e: DeviceOrientationEvent) => {
        let heading = 0;
        if ((e as any).webkitCompassHeading !== undefined) {
          heading = (e as any).webkitCompassHeading;
        } else if (e.alpha !== null) {
          heading = 360 - e.alpha;
        }
        setCompassHeading(heading);
      };
      window.addEventListener('deviceorientation', handleOrientation, true);
      window.addEventListener('deviceorientationabsolute', handleOrientation, true);
      return () => {
        window.removeEventListener('deviceorientation', handleOrientation);
        window.removeEventListener('deviceorientationabsolute', handleOrientation);
      };
    }
  }, [activeTab]);

  // --- Logic ---
  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((p) => {
        const { latitude, longitude } = p.coords;
        setUserCoords({ lat: latitude, lng: longitude });
        fetchPrayers(latitude, longitude);
        calculateQibla(latitude, longitude);
      }, () => {
        fetchPrayers(21.4225, 39.8262);
        calculateQibla(21.4225, 39.8262);
      });
    }
  };

  const calculateQibla = (lat: number, lng: number) => {
    const makkahLat = 21.4225;
    const makkahLng = 39.8262;
    const phi1 = lat * Math.PI / 180;
    const phi2 = makkahLat * Math.PI / 180;
    const deltaL = (makkahLng - lng) * Math.PI / 180;
    const y = Math.sin(deltaL);
    const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaL);
    const q = Math.atan2(y, x) * 180 / Math.PI;
    setQiblaAngle((q + 360) % 360);
  };

  const fetchPrayers = async (lat: number, lng: number) => {
    try {
      const method = sect === 'Shia' ? 8 : (fiqh?.includes('حنفی') ? 1 : 3);
      const res = await fetch(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`);
      const data = await res.json();
      setNamazTimes(data.data.timings);
      setHijriDate(data.data.date.hijri);
    } catch {}
  };

  const updateClocks = () => {
    if (!namazTimes?.Maghrib) return;
    const now = new Date();
    const [h, m] = namazTimes.Maghrib.split(':').map(Number);
    const target = new Date();
    target.setHours(h, m, 0);
    if (target < now) target.setDate(target.getDate() + 1);
    const diff = target.getTime() - now.getTime();
    const hh = Math.floor(diff / 3600000);
    const mm = Math.floor((diff % 3600000) / 60000);
    const ss = Math.floor((diff % 60000) / 1000);
    setIftarCountdown(`${hh}:${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`);
  };

  const generateReminder = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const res = await ai.models.generateContent({
        model: MODELS.utility,
        contents: `اردو میں ایک بہت مختصر (8 الفاظ) اسلامی پیغام برائے ${fiqh}۔`
      });
      setDailyReminder(res.text || "اللہ کی یاد میں سکون ہے۔");
    } catch {
      setDailyReminder("نیک اعمال ہی بہترین ساتھی ہیں۔");
    }
  };

  const handleAI = async (mode: string, text: string, ayah?: number) => {
    if (!text && !ayah && !selectedFile) return;
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const systemInstruction = `آپ ایک ماہر اسلامی محقق ہیں۔ آپ کا مسلک ${sect} اور فقہ ${fiqh} ہے۔ جواب مکمل تفصیل کے ساتھ اردو میں دیں۔ طویل روایات اور پیچیدہ مسائل کی صورت میں ویب سرچ کا استعمال کریں اور علمی حوالہ جات پیش کریں۔ طویل روایات کا عمیق مطالعہ پیش کریں۔`;
      
      if (mode === 'tafseer' && ayah) {
        const res = await ai.models.generateContent({
          model: MODELS.scholar,
          contents: `آیت نمبر ${ayah} کی جامع اور تفصیلی تفسیر فقہ ${fiqh} کے مطابق دیں۔`,
          config: { systemInstruction, thinkingConfig: { thinkingBudget: 32768 } }
        });
        setTafseers(prev => ({ ...prev, [ayah]: res.text || "" }));
      } else {
        const parts: any[] = [{ text: text || "مفصل تجزیہ کریں۔" }];
        if (selectedFile) parts.push({ inlineData: { data: selectedFile.data, mimeType: selectedFile.mimeType } });
        
        const res = await ai.models.generateContent({
          model: MODELS.scholar,
          contents: { parts },
          config: { 
            systemInstruction, 
            tools: [{ googleSearch: {} }],
            thinkingConfig: { thinkingBudget: 32768 }
          }
        });

        const answer = res.text || "معذرت، تحقیق مکمل نہیں ہو سکی۔";
        const sources = res.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        setHistory(prev => ({ 
          ...prev, 
          [mode]: [...(prev[mode] || []), { q: text || "دستاویز کا جائزہ", a: answer, sources }] 
        }));
        setSelectedFile(null);
      }
    } catch (e) {
      alert("رابطے میں دشواری۔");
    } finally {
      setLoading(false);
    }
  };

  const loadQuran = async (type: 'surah' | 'para', n: number) => {
    setLoading(true);
    ayahRefs.current = {};
    try {
      let ar, ur;
      if (type === 'surah') {
        const res = await fetch(`https://api.alquran.cloud/v1/surah/${n}/editions/quran-uthmani,ur.jalandhry`);
        const data = await res.json();
        ar = data.data[0].ayahs; ur = data.data[1].ayahs;
      } else {
        const [r1, r2] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/juz/${n}/quran-uthmani`),
          fetch(`https://api.alquran.cloud/v1/juz/${n}/ur.jalandhry`)
        ]);
        const d1 = await r1.json(); const d2 = await r2.json();
        ar = d1.data.ayahs; ur = d2.data.ayahs;
      }
      setAyahData({ arabic: ar, urdu: ur });
      setCurrentContent({ type, n, name: type === 'surah' ? (surahList.find(s => s.number === n)?.name || 'سورت') : PARA_NAMES_UR[n-1] });
    } catch {
      alert("مواد دستیاب نہیں۔");
    } finally {
      setLoading(false);
    }
  };

  const playAyah = (num: number) => {
    if (!audioRef.current) return;
    setPlayingAyah(num);
    audioRef.current.src = `https://cdn.islamic.network/quran/audio/128/${selectedQari}/${num}.mp3`;
    audioRef.current.volume = volume;
    audioRef.current.play();
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingAyah(null);
  };

  const handleAudioEnd = () => {
    if (recitationMode === 'repeat' && playingAyah !== null) {
      playAyah(playingAyah);
    } else if (recitationMode === 'auto' && playingAyah !== null) {
      const idx = ayahData.arabic.findIndex(a => a.number === playingAyah);
      if (idx < ayahData.arabic.length - 1) playAyah(ayahData.arabic[idx + 1].number);
      else setPlayingAyah(null);
    } else {
      setPlayingAyah(null);
    }
  };

  const startHall = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(s);
      setActiveHall(true);
      setHallMessages([
        { user: "سسٹم", text: "محفل فعال ہے۔ آپ 'منتظم' کے طور پر لاگ ان ہیں۔", time: "ابھی", role: "admin" },
        { user: "طالب علم", text: "السلام علیکم، ایک طویل روایت کے بارے میں سوال ہے۔", time: "ابھی", role: "student" }
      ]);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 500);
    } catch {
      alert("کیمرہ دستیاب نہیں۔");
    }
  };

  const stopHall = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    setActiveHall(false);
    setIsRecording(false);
  };

  const toggleMic = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => track.enabled = !micEnabled);
    }
    setMicEnabled(!micEnabled);
  };

  const toggleVideo = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => track.enabled = !videoEnabled);
    }
    setVideoEnabled(!videoEnabled);
  };

  const sendHallChat = async () => {
    if (!chatInput.trim()) return;
    const msg = { user: "آپ", text: chatInput, time: "ابھی", role: "منتظم", isSpeaker: true };
    setHallMessages(prev => [...prev, msg]);
    const input = chatInput;
    setChatInput("");
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const res = await ai.models.generateContent({
        model: MODELS.utility,
        contents: `محفل میں منتظم نے کہا: "${input}"۔ طالب علم بن کر اردو میں مختصر جواب دیں۔`
      });
      setHallMessages(prev => [...prev, { user: "طالب علم", text: res.text || "سبحان اللہ۔", time: "ابھی", role: "student" }]);
    } catch {}
  };

  const fetchSurahList = async () => {
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      const data = await res.json();
      setSurahList(data.data || []);
    } catch {}
  };

  // --- Render ---
  if (!sect || !fiqh || showSectPicker) {
    return (
      <div className="min-h-screen bg-[#020202] flex items-center justify-center p-8 urdu-text" dir="rtl">
        <div className="w-full max-w-lg bg-[#011a15] border-2 border-[#d4af37]/40 p-12 rounded-[4rem] shadow-2xl text-center">
          <h1 className="text-6xl font-black text-white mb-12 drop-shadow-lg">المعرفہ</h1>
          <div className="space-y-6">
            {!sect ? (
              Object.keys(SECT_MATRIX).map(s => (
                <button key={s} onClick={() => setSect(s)} className="w-full py-6 bg-black/40 border border-white/10 rounded-3xl text-white font-black hover:border-[#d4af37] transition-all text-2xl">{s}</button>
              ))
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {SECT_MATRIX[sect].map(f => (
                  <button key={f} onClick={() => { setFiqh(f); setShowSectPicker(false); }} className="p-6 bg-black/40 border border-white/10 rounded-2xl text-white text-xl hover:border-[#d4af37] font-bold">{f}</button>
                ))}
                <button onClick={() => setSect(null)} className="col-span-2 text-sm text-[#d4af37] mt-6 hover:underline font-black">واپس</button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-black text-[#fefce8] overflow-hidden urdu-text" dir="rtl">
      <audio ref={audioRef} onEnded={handleAudioEnd} />
      
      <nav className="w-full md:w-28 bg-[#011410] border-l border-[#d4af37]/20 flex flex-row md:flex-col items-center justify-around py-4 md:py-12 z-50">
        {['home', 'quran', 'hadith', 'scholar', 'qibla', 'halls'].map((id) => (
          <button key={id} onClick={() => { setActiveTab(id); setCurrentContent(null); stopHall(); stopAudio(); }} className={`flex flex-col items-center group transition-all duration-300 ${activeTab === id ? 'text-[#d4af37] scale-110' : 'text-slate-600'}`}>
            <span className="text-4xl mb-2">{id === 'home' ? '🕌' : id === 'quran' ? '📖' : id === 'hadith' ? '📚' : id === 'scholar' ? '👨‍🏫' : id === 'qibla' ? '🧭' : '🏛️'}</span>
            <span className="text-[9px] font-black uppercase tracking-widest">{id}</span>
          </button>
        ))}
      </nav>

      <div className="flex-1 flex flex-col relative overflow-hidden bg-[radial-gradient(circle_at_center,_#011a15_0%,_#000_100%)]">
        <header className="bg-black/60 backdrop-blur-xl border-b border-[#d4af37]/10 p-6 flex justify-between items-center px-12 z-40 shadow-2xl">
           <button onClick={() => setShowSectPicker(true)} className="text-[10px] font-black border border-[#d4af37]/40 px-6 py-2 rounded-full text-[#d4af37] uppercase">{fiqh} / {sect}</button>
           <div className="text-right">
             <span className="text-[10px] text-[#d4af37] font-black tracking-widest">{hijriDate ? `${hijriDate.day} ${HIJRI_MONTHS_UR[parseInt(hijriDate.month.number)-1]}` : 'تارِیخ...'}</span>
             <h2 className="text-3xl font-black tracking-tighter">المعرفہ</h2>
           </div>
        </header>

        <main className="flex-1 overflow-y-auto custom-scrollbar p-10 pb-40">
          
          {activeTab === 'home' && (
            <div className="max-w-6xl mx-auto space-y-16 animate-in">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="bg-[#02211b]/80 p-12 rounded-[5rem] border border-[#d4af37]/30 shadow-2xl text-center relative overflow-hidden">
                  <div className="flex flex-col items-center">
                    <h3 className="text-[#d4af37] font-black text-xs uppercase tracking-[0.3em] mb-4">نماز کے اوقات</h3>
                    {namazTimes ? (
                      <div className="grid grid-cols-3 gap-4 w-full">
                        {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(n => (
                          <div key={n} className="p-4 bg-black/40 rounded-3xl border border-white/5">
                            <span className="text-[9px] text-[#d4af37] font-black block">{n}</span>
                            <span className="text-xl font-black">{namazTimes[n]}</span>
                          </div>
                        ))}
                      </div>
                    ) : <span className="opacity-40 animate-pulse">لوڈ ہو رہا ہے...</span>}
                  </div>
                </div>
                <div className="bg-[#121212]/80 p-12 rounded-[5rem] border border-[#9a3412]/30 flex flex-col items-center justify-center text-center shadow-2xl">
                  <span className="text-xs text-[#d4af37] mb-4 font-black uppercase tracking-[0.4em]">افطار کا وقت</span>
                  <span className="text-8xl font-black tracking-tighter text-white drop-shadow-[0_0_20px_#fff3]">{iftarCountdown}</span>
                  <p className="mt-8 text-2xl font-bold italic opacity-80">"{dailyReminder}"</p>
                </div>
              </div>
              <div className="text-center py-24 relative">
                <div className="absolute inset-0 opacity-[0.05] pointer-events-none flex items-center justify-center text-[25rem] font-black select-none">🕋</div>
                <h1 className="text-9xl font-black text-white leading-none drop-shadow-2xl">المعرفہ</h1>
                <p className="text-3xl text-[#d4af37] font-light mt-8 tracking-[0.5em] uppercase">فقہی و علمی سنگم</p>
              </div>
            </div>
          )}

          {activeTab === 'quran' && (
            <div className="max-w-7xl mx-auto animate-in">
               {!currentContent ? (
                 <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {surahList.map(s => <button key={s.number} onClick={() => loadQuran('surah', s.number)} className="bg-[#121212]/80 p-10 rounded-[3rem] border border-white/10 hover:border-[#d4af37] text-center transition-all hover:scale-105 shadow-xl"><span className="text-4xl font-bold text-[#d4af37] block mb-2">{s.name}</span><span className="text-[10px] opacity-40 uppercase tracking-widest font-black text-[#d4af37]">نمبر {s.number}</span></button>)}
                 </div>
               ) : (
                 <div className="bg-[#000d0a] text-[#fefce8] rounded-[5rem] p-12 md:p-24 shadow-[0_40px_100px_#000b] relative min-h-screen border-2 border-[#d4af37]/10">
                    {/* Sticky Playback Bar */}
                    <div className="sticky top-8 z-50 bg-[#011a15]/95 backdrop-blur-3xl p-8 rounded-[3rem] border border-[#d4af37]/40 flex flex-wrap gap-8 items-center justify-center mb-16 shadow-[0_20px_60px_#000e]">
                       <div className="flex flex-col gap-2">
                         <span className="text-[9px] font-black text-[#d4af37] uppercase tracking-widest">انتخابِ قاری</span>
                         <select value={selectedQari} onChange={e => setSelectedQari(e.target.value)} className="bg-black text-[#d4af37] text-xs px-6 py-2.5 rounded-full outline-none font-black shadow-lg border border-white/10">
                            {QARI_LIST.map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
                         </select>
                       </div>
                       <div className="flex flex-col gap-2">
                         <span className="text-[9px] font-black text-[#d4af37] uppercase tracking-widest">تلاوت کا طریقہ</span>
                         <div className="flex bg-black/60 rounded-full p-1.5 border border-white/10 shadow-inner">
                            <button onClick={() => setRecitationMode('single')} className={`px-6 py-2 rounded-full text-[10px] font-black transition-all ${recitationMode === 'single' ? 'bg-[#d4af37] text-black shadow-md' : 'text-slate-400'}`}>آیت</button>
                            <button onClick={() => setRecitationMode('repeat')} className={`px-6 py-2 rounded-full text-[10px] font-black transition-all ${recitationMode === 'repeat' ? 'bg-[#d4af37] text-black shadow-md' : 'text-slate-400'}`}>تکرار</button>
                            <button onClick={() => setRecitationMode('auto')} className={`px-6 py-2 rounded-full text-[10px] font-black transition-all ${recitationMode === 'auto' ? 'bg-[#d4af37] text-black shadow-md' : 'text-slate-400'}`}>مسلسل</button>
                         </div>
                       </div>
                       
                       {/* Volume Control */}
                       <div className="flex flex-col gap-2 min-w-[120px]">
                         <span className="text-[9px] font-black text-[#d4af37] uppercase tracking-widest flex items-center gap-2">آواز (Volume) <span className="opacity-40">{Math.round(volume * 100)}%</span></span>
                         <div className="flex items-center gap-3">
                           <span className="text-xs">🔈</span>
                           <input 
                              type="range" 
                              min="0" 
                              max="1" 
                              step="0.05" 
                              value={volume} 
                              onChange={(e) => setVolume(parseFloat(e.target.value))}
                              className="w-full accent-[#d4af37] h-1.5 bg-white/10 rounded-full cursor-pointer appearance-none transition-all hover:bg-white/20"
                           />
                           <span className="text-xs">🔊</span>
                         </div>
                       </div>

                       <div className="flex gap-4 self-end">
                          <button onClick={stopAudio} className="bg-red-600 text-white px-10 py-3.5 rounded-full text-[10px] font-black hover:bg-red-700 transition-all shadow-xl hover:scale-105 active:scale-95">تلاوت روکیں</button>
                          <button onClick={() => setCurrentContent(null)} className="bg-white text-black px-12 py-3.5 rounded-full text-[10px] font-black hover:bg-slate-200 transition-all shadow-xl hover:scale-105 active:scale-95">واپس فہرست</button>
                       </div>
                    </div>
                    
                    {/* Quran Display Area */}
                    <div className="space-y-48">
                       {ayahData.arabic.map((ayah, i) => (
                         <div 
                            key={i} 
                            ref={el => ayahRefs.current[ayah.number] = el}
                            className={`group relative p-16 rounded-[4rem] transition-all duration-1000 border-2 ${playingAyah === ayah.number ? 'bg-[#001f19] border-[#d4af37] shadow-[0_50px_100px_rgba(212,175,55,0.4)] scale-100' : 'bg-transparent border-transparent hover:bg-white/5'}`}
                          >
                            {/* Detailed Highlighting for the ACTIVE verse */}
                            {playingAyah === ayah.number && (
                               <div className="absolute inset-0 bg-gradient-to-l from-[#d4af37]/10 via-[#d4af37]/5 to-transparent rounded-[4rem] pointer-events-none border-l-8 border-[#ffd700] ring-4 ring-[#ffd700]/20"></div>
                            )}

                            {/* Arabic Verse Container (Isolated and sized correctly) */}
                            <div className="flex items-start justify-between mb-28 relative z-10">
                               <div className="flex flex-col items-center justify-center gap-6 pt-10 min-w-[70px]">
                                 <div className={`w-6 h-6 rounded-full transition-all duration-500 ${playingAyah === ayah.number ? 'bg-[#ffd700] shadow-[0_0_30px_#ffd700] animate-pulse scale-125' : 'bg-white/10'}`}></div>
                                 <span className={`text-2xl font-black transition-all duration-500 ${playingAyah === ayah.number ? 'text-[#ffd700] scale-125' : 'text-white/20'}`}>{ayah.numberInSurah || ayah.number}</span>
                               </div>
                               <div className={`flex-1 text-right overflow-hidden pr-10 rounded-[3rem] transition-all duration-700 ${playingAyah === ayah.number ? 'bg-black/40 py-8 shadow-2xl' : 'py-2'}`}>
                                  {/* REDUCED SIZE Arabic text with explicit line spacing */}
                                  <p 
                                    className={`text-4xl md:text-6xl font-bold leading-[3.6] quran-text select-all transition-all duration-700 block px-6 ${
                                      playingAyah === ayah.number 
                                      ? 'text-[#ffd700] drop-shadow-[0_4px_15px_rgba(255,215,0,0.8)]' 
                                      : 'text-[#d4af37] opacity-60'
                                    }`}
                                    style={{ direction: 'rtl', wordSpacing: '0.2em' }}
                                  >
                                    {ayah.text}
                                  </p>
                               </div>
                            </div>
                            
                            {/* Urdu Translation Container (Clearly separated by gutter) */}
                            <div className={`p-16 bg-black/70 rounded-[3.5rem] border-r-[20px] transition-all duration-700 relative z-10 shadow-2xl mt-12 ${
                              playingAyah === ayah.number ? 'border-[#ffd700] bg-black/90 translate-y-[-4px]' : 'border-white/5 opacity-40'
                            }`}>
                               <p className={`text-2xl md:text-4xl font-bold leading-[2.8] urdu-justify transition-all duration-700 ${
                                 playingAyah === ayah.number ? 'text-[#fefce8] drop-shadow-sm' : 'text-slate-400'
                               }`}>
                                  {ayahData.urdu[i]?.text}
                               </p>
                            </div>
                            
                            {/* Verse Controls */}
                            <div className="flex justify-between items-center px-10 mt-20 relative z-10">
                               <div className="flex items-center gap-10">
                                  <button onClick={() => playAyah(ayah.number)} className={`w-32 h-32 rounded-full flex items-center justify-center text-6xl transition-all duration-500 shadow-2xl ${playingAyah === ayah.number ? 'bg-red-600 text-white animate-pulse' : 'bg-[#d4af37] text-black hover:scale-110 active:scale-90 ring-4 ring-white/5'}`}>
                                     {playingAyah === ayah.number ? '⬛' : '▶'}
                                  </button>
                                  {playingAyah === ayah.number && (
                                     <div className="flex flex-col gap-2">
                                        <div className="flex gap-2">
                                          {[1,2,3,4].map(j => <div key={j} className="w-2 h-8 bg-[#ffd700] rounded-full animate-bar" style={{ animationDelay: `${j * 0.15}s` }}></div>)}
                                        </div>
                                        <span className="text-[14px] font-black text-[#ffd700] uppercase tracking-widest bg-black/40 px-4 py-1 rounded-full border border-[#ffd700]/20">تلاوت: {selectedQari.split('.')[1]}</span>
                                     </div>
                                  )}
                               </div>
                               <button onClick={() => handleAI('tafseer', '', ayah.number)} className="bg-[#011a15] text-[#d4af37] px-20 py-8 rounded-[3.5rem] text-md font-black hover:bg-black transition-all border-2 border-[#d4af37]/40 shadow-2xl hover:scale-105 uppercase tracking-[0.3em] active:scale-95">علمی و فقہی تفسیر</button>
                            </div>
                            
                            {/* AI Tafseer Section */}
                            {tafseers[ayah.number] && (
                              <div className="mt-16 p-20 bg-[#001a15] text-[#fefce8] rounded-[4.5rem] border-4 border-[#d4af37]/50 text-3xl leading-[2.8] urdu-justify shadow-[0_50px_100px_#000] animate-in relative overflow-hidden border-t-8 border-t-[#ffd700]">
                                 <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none text-[20rem]">📖</div>
                                 <span className="block text-[14px] text-[#ffd700] font-black uppercase tracking-[0.8em] mb-12 border-b-2 border-[#d4af37]/30 pb-6">تحقیقی تجزیہ: فقہ {fiqh}</span>
                                 <div className="relative z-10 whitespace-pre-wrap">{tafseers[ayah.number]}</div>
                              </div>
                            )}
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>
          )}

          {['scholar', 'hadith', 'taleem', 'wazaif'].includes(activeTab) && (
            <div className="max-w-6xl mx-auto space-y-20 animate-in">
               <div className="text-center">
                  <h2 className="text-8xl font-black mb-10 tracking-tighter drop-shadow-xl capitalize text-white">{(activeTab)}</h2>
                  <p className="text-xl opacity-60 max-w-2xl mx-auto leading-relaxed text-[#fefce8]">طویل روایات، قصص الانبیاء اور پیچیدہ فقہی مسائل پر مستند مآخذ کی روشنی میں تحقیق۔</p>
               </div>
               
               <div className="max-w-4xl mx-auto space-y-8">
                  <textarea 
                      value={queries[activeTab] || ''} 
                      onChange={e => setQueries({...queries, [activeTab]: e.target.value})} 
                      placeholder="اپنی طویل روایت یا سوال یہاں درج کریں..." 
                      className="w-full bg-[#121212]/90 min-h-[400px] p-12 rounded-[4rem] border-2 border-[#d4af37]/20 text-3xl outline-none focus:border-[#d4af37]/60 shadow-[0_30px_60px_#000b] custom-scrollbar leading-relaxed text-right placeholder:opacity-20 text-white" 
                  />
                  <div className="flex justify-between items-center px-6">
                     <div className="flex gap-4">
                        <button onClick={() => handleAI(activeTab, queries[activeTab])} className="bg-[#d4af37] text-black px-24 py-10 rounded-[3rem] font-black shadow-2xl hover:scale-105 active:scale-95 transition-all text-2xl tracking-[0.2em] uppercase">تحقیق کریں (AI SEARCH)</button>
                        <div className={`p-4 rounded-3xl border-2 transition-all shadow-xl flex items-center gap-4 ${selectedFile ? 'bg-emerald-600 border-emerald-400' : 'bg-black/60 border-white/10 text-[#d4af37]'}`}>
                           <span className="text-4xl cursor-pointer" onClick={() => document.getElementById('file-in')?.click()}>📎</span>
                           <input id="file-in" type="file" className="hidden" onChange={(e) => {
                             const f = e.target.files?.[0]; if(f) {
                               const r = new FileReader(); r.onloadend = () => setSelectedFile({data: (r.result as string).split(',')[1], mimeType: f.type, name: f.name});
                               r.readAsDataURL(f);
                             }
                           }} />
                           {selectedFile && <span className="text-xs font-black uppercase tracking-widest text-[#d4af37]">{selectedFile.name.slice(0, 10)}...</span>}
                        </div>
                     </div>
                  </div>
               </div>

               <div className="space-y-16">
                 {history[activeTab]?.map((item, idx) => (
                   <div key={idx} className="space-y-8">
                      <div className="bg-[#1a1a1a]/80 p-10 rounded-[3.5rem] border border-white/10 w-fit ml-auto max-w-[90%] shadow-2xl backdrop-blur-md text-right"><p className="text-2xl font-bold opacity-80 text-[#fefce8]">{item.q}</p></div>
                      <div className="bg-[#02211b]/95 p-16 md:p-24 rounded-[5rem] border-2 border-[#d4af37]/50 shadow-[0_50px_100px_rgba(0,0,0,0.6)] leading-[2.5] text-3xl urdu-justify backdrop-blur-3xl relative text-[#fefce8]">
                        {item.a}
                        {item.sources && item.sources.length > 0 && (
                          <div className="mt-12 pt-12 border-t border-[#d4af37]/20">
                            <h5 className="text-[10px] font-black uppercase tracking-[0.5em] text-[#d4af37] mb-6">علمی مآخذ (Grounding Sources)</h5>
                            <div className="flex flex-wrap gap-4">
                              {item.sources.map((c: any, ci: number) => c.web && (
                                <a key={ci} href={c.web.uri} target="_blank" rel="noopener noreferrer" className="bg-white/5 border border-white/10 px-6 py-3 rounded-full text-xs font-black text-[#d4af37] hover:bg-white/10 transition-all">🔗 {c.web.title || 'Source'}</a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                   </div>
                 ))}
               </div>
            </div>
          )}

          {activeTab === 'halls' && (
            <div className="max-w-7xl mx-auto h-full animate-in">
              {!activeHall ? (
                <div className="flex flex-col items-center justify-center min-h-[65vh] space-y-12 p-20 bg-[#011a15]/80 backdrop-blur-md rounded-[6rem] border-2 border-[#d4af37]/30 shadow-2xl text-center">
                   <div className="text-9xl mb-10">🏛️</div>
                   <h2 className="text-8xl font-black tracking-tighter drop-shadow-2xl text-white">محفلِ علم و مذاکرہ</h2>
                   <p className="opacity-40 max-w-2xl mx-auto text-2xl leading-relaxed text-[#fefce8]">براہِ راست علمی مجالس، مذاکرے اور آن لائن فقہی سوال و جواب۔</p>
                   <button onClick={startHall} className="bg-[#d4af37] text-black px-20 py-8 rounded-full text-3xl font-black shadow-2xl hover:scale-110 active:scale-95 transition-all uppercase tracking-[0.2em]">محفل کا آغاز کریں</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-10 h-[80vh]">
                   <div className="lg:col-span-3 flex flex-col space-y-8">
                      <div className="flex-1 bg-black rounded-[5rem] overflow-hidden border-4 border-[#d4af37]/40 relative group shadow-[0_60px_120px_#000b]">
                         <video ref={videoRef} autoPlay playsInline className={`w-full h-full object-cover ${!videoEnabled ? 'opacity-0' : 'opacity-100'}`} />
                         {!videoEnabled && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#011a15] backdrop-blur-3xl">
                               <span className="text-4xl font-black text-[#d4af37]/30 tracking-[0.4em] uppercase">کیمرہ بند ہے</span>
                            </div>
                         )}
                         <div className="absolute top-12 inset-x-12 flex justify-between items-start z-10">
                            <div className="flex gap-6">
                               <div className="bg-black/60 backdrop-blur-2xl border border-white/15 text-white px-8 py-4 rounded-[2rem] text-xs font-black flex items-center gap-4 shadow-2xl">
                                  <span className="w-3.5 h-3.5 bg-red-600 rounded-full animate-ping"></span> براہِ راست (LIVE)
                               </div>
                               {isRecording && <div className="bg-red-600 text-white px-8 py-4 rounded-[2rem] text-xs font-black flex items-center gap-4 animate-pulse">● ریکارڈنگ (REC)</div>}
                            </div>
                            <div className="bg-[#d4af37] text-black px-8 py-4 rounded-[2rem] text-xs font-black shadow-2xl uppercase tracking-[0.2em]">منتظم (Moderator)</div>
                         </div>
                         <div className="absolute top-36 left-12 w-72 space-y-6 opacity-0 group-hover:opacity-100 transition-all duration-700">
                            <div className="bg-black/80 backdrop-blur-3xl p-8 rounded-[3rem] border border-[#d4af37]/40 shadow-2xl">
                               <button onClick={() => setHallMessages(prev => [...prev, {user: "سسٹم", text: "تمام شرکاء کو میوٹ کر دیا گیا ہے۔", time: "ابھی", role: "system"}])} className="w-full py-4 rounded-[1.5rem] bg-red-600/20 text-red-500 border border-red-500/50 text-[10px] font-black mb-4">سب کو میوٹ کریں (Mute All)</button>
                               <button onClick={() => setIsRecording(!isRecording)} className={`w-full py-4 rounded-[1.5rem] text-[10px] font-black border ${isRecording ? 'bg-white text-black' : 'bg-white/5 text-white'}`}>{isRecording ? 'ریکارڈنگ روکیں' : 'ریکارڈنگ شروع کریں'}</button>
                            </div>
                         </div>
                         <div className="absolute bottom-16 left-1/2 -translate-x-1/2 flex items-center gap-12 p-8 bg-black/70 backdrop-blur-3xl border border-white/20 rounded-[4rem] opacity-0 group-hover:opacity-100 transition-all duration-700">
                            <button onClick={toggleMic} className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl shadow-2xl ${!micEnabled ? 'bg-red-600 text-white' : 'bg-white/10 text-[#d4af37]'}`}>{micEnabled ? '🎙️' : '🔇'}</button>
                            <button onClick={toggleVideo} className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl shadow-2xl ${!videoEnabled ? 'bg-red-600 text-white' : 'bg-white/10 text-[#d4af37]'}`}>{videoEnabled ? '📹' : '📵'}</button>
                            <button onClick={stopHall} className="w-24 h-24 rounded-full flex items-center justify-center text-4xl bg-red-600 text-white shadow-2xl border-4 border-white/20">🔚</button>
                         </div>
                         {micEnabled && (
                            <div className="absolute bottom-12 right-12 flex gap-1.5 items-end h-20 pointer-events-none">
                               {[1,2,3,4,5,6].map(i => <div key={i} className="w-2.5 bg-[#d4af37] rounded-full animate-bar" style={{ animationDelay: `${i * 0.1}s`, height: `${30 + Math.random() * 70}%` }}></div>)}
                            </div>
                         )}
                      </div>
                      <div className="bg-[#02211b]/90 p-10 rounded-[4rem] border border-[#d4af37]/30 shadow-2xl flex justify-between items-center">
                         <div className="flex-1"><h4 className="text-[#d4af37] font-black mb-3 text-[10px] uppercase tracking-[0.5em]">موضوع</h4><p className="text-3xl opacity-90 font-black text-white">طویل تاریخی روایات: فقہ {fiqh} کی روشنی میں علمی تجزیہ</p></div>
                         <div className="bg-black/40 p-6 rounded-[2.5rem] border border-white/10 ml-8 min-w-[200px] text-center shadow-lg"><span className="text-[9px] block opacity-40 uppercase tracking-[0.3em] mb-2 font-black text-[#d4af37]">صدرِ مجلس</span><span className="text-xl font-black text-[#d4af37] tracking-tighter uppercase">{sect} / {fiqh}</span></div>
                      </div>
                   </div>

                   <div className="flex flex-col bg-[#121212]/95 backdrop-blur-xl rounded-[5rem] border-2 border-white/10 overflow-hidden shadow-2xl">
                      <div className="p-10 border-b border-white/10 bg-black/50 flex justify-between items-center"><h3 className="font-black text-sm uppercase text-[#d4af37] tracking-[0.2em]">گفتگو</h3><div className="flex -space-x-4 rtl:space-x-reverse">{[1,2,3].map(i => <div key={i} className="w-12 h-12 rounded-full border-[6px] border-[#121212] bg-[#02211b] flex items-center justify-center text-[#d4af37] font-black ring-2 ring-[#d4af37]/20 shadow-xl text-white">👤</div>)}</div></div>
                      <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">
                         {hallMessages.map((m, i) => (
                           <div key={i} className={`flex flex-col ${m.role === 'student' ? 'items-end' : 'items-start'}`}>
                              <div className="flex items-center gap-4 mb-3">
                                <span className={`text-[8px] px-4 py-1.5 rounded-full font-black uppercase border ${m.role === 'admin' ? 'bg-[#d4af37] text-black border-[#d4af37]' : 'bg-white/5 text-slate-400'}`}>{m.role === 'student' ? 'Participant' : m.role}</span>
                                <span className={`text-xs font-black text-[#d4af37] uppercase flex items-center gap-2 ${m.isSpeaker ? 'text-white' : ''}`}>{m.user} {m.isSpeaker && <span className="text-red-500 animate-pulse text-lg">🎙️</span>}</span>
                              </div>
                              <div className={`p-8 rounded-[3rem] max-w-[95%] text-xl leading-relaxed shadow-2xl border ${m.role === 'system' ? 'bg-black/80 border-[#d4af37]/30 text-center w-full italic text-[#d4af37]' : m.role === 'admin' ? 'bg-[#02211b] text-white' : 'bg-[#1a1a1a]/80 text-slate-300'}`}>{m.text}</div>
                              <span className="text-[9px] mt-3 opacity-20 tracking-[0.2em] font-mono font-black text-[#fefce8]">{m.time}</span>
                           </div>
                         ))}
                         <div ref={chatEndRef} />
                      </div>
                      <div className="p-8 bg-black/60 border-t border-white/15 flex gap-4">
                         <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendHallChat()} placeholder="سوال لکھیں..." className="flex-1 bg-black/50 border-2 border-white/10 rounded-[2.5rem] px-10 py-6 text-xl outline-none focus:border-[#d4af37]/60 transition-all placeholder:opacity-20 text-white" />
                         <button onClick={sendHallChat} className="bg-[#d4af37] text-black w-20 h-20 rounded-[2.5rem] flex items-center justify-center font-black shadow-2xl text-3xl hover:scale-105 active:scale-90">🚀</button>
                      </div>
                   </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'qibla' && (
            <div className="max-w-5xl mx-auto flex flex-col items-center justify-center animate-in min-h-[65vh] text-center space-y-16">
              <h2 className="text-8xl font-black tracking-tighter drop-shadow-xl text-white">قبلہ نما (Qibla)</h2>
              <div className="relative w-96 h-96 flex items-center justify-center group">
                <div className="absolute inset-0 border-[8px] border-[#d4af37]/10 rounded-full bg-black/40 shadow-[0_0_100px_rgba(212,175,55,0.1)] group-hover:scale-105 transition-transform duration-1000"></div>
                <div className="absolute inset-0 border-4 border-[#d4af37]/30 rounded-full" style={{ transform: `rotate(${-compassHeading}deg)` }}>
                  <div className="absolute top-6 left-1/2 -translate-x-1/2 text-[#d4af37] font-black text-4xl drop-shadow-[0_0_10px_#d4af37]">N</div>
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full flex items-center justify-center" style={{ transform: `rotate(${qiblaAngle}deg)` }}>
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 text-7xl filter drop-shadow-[0_0_20px_#d4af37]">🕋</div>
                  </div>
                </div>
                <div className="relative z-10 w-2.5 h-48 bg-gradient-to-t from-transparent via-[#d4af37] to-[#d4af37] rounded-full shadow-[0_0_30px_#d4af3755]"></div>
              </div>
              <div className="bg-[#121212]/80 p-8 rounded-[3rem] border border-[#d4af37]/20 min-w-[280px] shadow-2xl backdrop-blur-md">
                <span className="text-6xl font-black tracking-tighter text-white">{Math.round(qiblaAngle)}°</span>
                <span className="block text-[10px] text-[#d4af37] font-black uppercase mt-4 tracking-[0.3em]">زاویہ مکہ مکرمہ</span>
              </div>
            </div>
          )}

        </main>
      </div>

      {loading && (
        <div className="fixed inset-0 z-[600] bg-black/98 backdrop-blur-[40px] flex flex-col items-center justify-center text-center p-16">
           <div className="w-40 h-40 border-[10px] border-[#d4af37]/10 border-t-[#d4af37] rounded-full animate-spin mb-12 shadow-[0_0_100px_rgba(212,175,55,0.25)]"></div>
           <p className="text-5xl font-black text-[#d4af37] animate-pulse tracking-tighter mb-4">تحقیق جاری ہے...</p>
           <p className="text-white/40 text-sm uppercase tracking-[0.8em] font-light italic">Deep Scholarly Research in Progress</p>
        </div>
      )}

      <style>{`
        .urdu-text { font-family: 'Noto Nastaliq Urdu', serif; }
        .quran-text { font-family: 'Amiri', serif; }
        .urdu-justify { text-align: justify; text-justify: inter-word; line-height: 2.8; }
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #d4af3730; border-radius: 20px; background-clip: content-box; border: 2px solid transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #d4af3780; }
        .animate-in { animation: fadeIn 1.2s both cubic-bezier(0.23, 1, 0.32, 1); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(50px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bar { 0%, 100% { height: 20%; } 50% { height: 100%; } }
        .animate-bar { animation: bar 1s infinite ease-in-out; }
        body { overscroll-behavior-y: contain; background: black; }
        * { color-scheme: dark; }

        /* Prevent Text Mixing */
        .quran-text {
          white-space: normal;
          word-break: keep-all;
          overflow-wrap: normal;
          text-shadow: 0 1px 2px rgba(0,0,0,0.8);
          display: inline-block; /* Ensure consistent spacing */
          width: 100%;
        }

        /* Responsive spacing for mobile */
        @media (max-width: 768px) {
           .quran-text { line-height: 2.8 !important; }
        }

        /* Custom Range Slider Styling */
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #ffd700;
          cursor: pointer;
          box-shadow: 0 0 10px #ffd700;
          margin-top: -6px;
        }
        input[type=range]::-webkit-slider-runnable-track {
          width: 100%;
          height: 4px;
          cursor: pointer;
          background: rgba(212, 175, 55, 0.2);
          border-radius: 2px;
        }
      `}</style>
    </div>
  );
};

const rootNode = document.getElementById('root');
if (rootNode) {
  createRoot(rootNode).render(<AlMarifaApp />);
}
