import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Flame, Search, Check, ArrowRight, ChevronLeft, Award, User, Trophy, Sparkles, Medal, ShieldCheck, Crown, RotateCcw, Home, Settings, Clock } from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { fetchVerse } from './services/verseService';
import { BIBLE_BOOKS } from './data/bible';
import { BIBLE_TOPICS } from './data/topics';
import confetti from 'canvas-confetti';

type AppState = 'HOME' | 'CHOOSE_VERSE' | 'PRACTICE' | 'PROFILE' | 'REVIEW' | 'PRACTICE_REVIEW' | 'SETTINGS';
type PracticeStep = 'READ' | 'FILL_BLANKS' | 'ORDER_WORDS' | 'FIRST_LETTERS' | 'CHOOSE_NEXT_WORD' | 'TYPE_VERSE' | 'SUCCESS';

interface AppSettings {
  targetRepetitions: number;
  bibleVersion: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  targetRepetitions: 10,
  bibleVersion: 'Reina Valera 1960'
};

interface Verse {
  reference: string;
  text: string;
  practiceCount?: number;
  learnedAt?: string;
}

const normalizeText = (text: string) => {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[.,;:!?()¿¡"'-]/g, "") // remove punctuation
    .replace(/\s+/g, " ") // normalize spaces
    .toLowerCase()
    .trim();
};

function getWordDiff(targetWords: string[], inputWords: string[]) {
  const m = targetWords.length;
  const n = inputWords.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (normalizeText(targetWords[i - 1]) === normalizeText(inputWords[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = m, j = n;
  const result = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && normalizeText(targetWords[i - 1]) === normalizeText(inputWords[j - 1])) {
      result.unshift({ type: 'correct', expected: targetWords[i - 1], input: inputWords[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ type: 'extra', input: inputWords[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      result.unshift({ type: 'missing', expected: targetWords[i - 1] });
      i--;
    }
  }

  const combinedResult = [];
  for (let k = 0; k < result.length; k++) {
    if (result[k].type === 'missing' && result[k+1]?.type === 'extra') {
      combinedResult.push({ type: 'wrong', expected: result[k].expected, input: result[k+1].input });
      k++;
    } else if (result[k].type === 'extra' && result[k+1]?.type === 'missing') {
      combinedResult.push({ type: 'wrong', expected: result[k+1].expected, input: result[k].input });
      k++;
    } else {
      combinedResult.push(result[k]);
    }
  }
  return combinedResult;
}

let audioCtx: AudioContext | null = null;

export const playClickSound = () => {
  try {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.04);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.04);
  } catch (e) {}
};

export const playSuccessSound = () => {
  try {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.3);
  } catch (e) {}
};

export const playErrorSound = () => {
  try {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.2);
  } catch (e) {}
};

function BottomNav({ currentTab, onTabChange }: { currentTab: AppState, onTabChange: (tab: AppState) => void }) {
  const handleTabChange = (tab: AppState) => {
    playClickSound();
    onTabChange(tab);
  };

  return (
    <div className="absolute bottom-0 left-0 w-full bg-white/90 backdrop-blur-xl border-t border-slate-200/50 pb-[env(safe-area-inset-bottom)] z-50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)]">
      <div className="flex justify-around items-center h-20 px-2 gap-1">
        <button 
          onClick={() => handleTabChange('HOME')}
          className={`relative flex flex-col items-center justify-center w-full h-16 rounded-2xl space-y-1 transition-all duration-300 ${currentTab === 'HOME' ? 'text-green-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
        >
          {currentTab === 'HOME' && <motion.div layoutId="nav-pill" className="absolute inset-0 bg-green-50 rounded-2xl -z-10" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
          <Home className={`w-6 h-6 transition-all ${currentTab === 'HOME' ? 'fill-green-100 stroke-green-600 scale-110' : 'stroke-slate-400'}`} />
          <span className={`text-[10px] font-bold uppercase tracking-wider transition-all ${currentTab === 'HOME' ? 'opacity-100' : 'opacity-70'}`}>Inicio</span>
        </button>
        <button 
          onClick={() => handleTabChange('REVIEW')}
          className={`relative flex flex-col items-center justify-center w-full h-16 rounded-2xl space-y-1 transition-all duration-300 ${currentTab === 'REVIEW' ? 'text-green-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
        >
          {currentTab === 'REVIEW' && <motion.div layoutId="nav-pill" className="absolute inset-0 bg-green-50 rounded-2xl -z-10" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
          <RotateCcw className={`w-6 h-6 transition-all ${currentTab === 'REVIEW' ? 'stroke-[2.5px] stroke-green-600 scale-110' : 'stroke-slate-400'}`} />
          <span className={`text-[10px] font-bold uppercase tracking-wider transition-all ${currentTab === 'REVIEW' ? 'opacity-100' : 'opacity-70'}`}>Repaso</span>
        </button>
        <button 
          onClick={() => handleTabChange('PROFILE')}
          className={`relative flex flex-col items-center justify-center w-full h-16 rounded-2xl space-y-1 transition-all duration-300 ${currentTab === 'PROFILE' ? 'text-green-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
        >
          {currentTab === 'PROFILE' && <motion.div layoutId="nav-pill" className="absolute inset-0 bg-green-50 rounded-2xl -z-10" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
          <User className={`w-6 h-6 transition-all ${currentTab === 'PROFILE' ? 'fill-green-100 stroke-green-600 scale-110' : 'stroke-slate-400'}`} />
          <span className={`text-[10px] font-bold uppercase tracking-wider transition-all ${currentTab === 'PROFILE' ? 'opacity-100' : 'opacity-70'}`}>Perfil</span>
        </button>
        <button 
          onClick={() => handleTabChange('SETTINGS')}
          className={`relative flex flex-col items-center justify-center w-full h-16 rounded-2xl space-y-1 transition-all duration-300 ${currentTab === 'SETTINGS' ? 'text-green-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
        >
          {currentTab === 'SETTINGS' && <motion.div layoutId="nav-pill" className="absolute inset-0 bg-green-50 rounded-2xl -z-10" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
          <Settings className={`w-6 h-6 transition-all ${currentTab === 'SETTINGS' ? 'fill-green-100 stroke-green-600 scale-110' : 'stroke-slate-400'}`} />
          <span className={`text-[10px] font-bold uppercase tracking-wider transition-all ${currentTab === 'SETTINGS' ? 'opacity-100' : 'opacity-70'}`}>Ajustes</span>
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [appState, setAppState] = useState<AppState>('HOME');
  const [currentVerse, setCurrentVerse] = useState<Verse | null>(null);
  const [reviewVerse, setReviewVerse] = useState<Verse | null>(null);
  const [streak, setStreak] = useState(0);
  const [lastPracticed, setLastPracticed] = useState<string | null>(null);
  const [isPracticedToday, setIsPracticedToday] = useState(false);
  const [learnedVerses, setLearnedVerses] = useState<Verse[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load from local storage
  useEffect(() => {
    const savedVerse = localStorage.getItem('currentVerse');
    if (savedVerse) setCurrentVerse(JSON.parse(savedVerse));

    const savedStreak = localStorage.getItem('streak');
    if (savedStreak) setStreak(parseInt(savedStreak));

    const savedLearned = localStorage.getItem('learnedVerses');
    if (savedLearned) setLearnedVerses(JSON.parse(savedLearned));

    const savedSettings = localStorage.getItem('settings');
    if (savedSettings) setSettings(JSON.parse(savedSettings));

    const savedLastPracticed = localStorage.getItem('lastPracticed');
    if (savedLastPracticed) {
      setLastPracticed(savedLastPracticed);
      const today = new Date().toISOString().split('T')[0];
      if (savedLastPracticed === today) {
        setIsPracticedToday(true);
      } else {
        // Check if streak was broken (yesterday)
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        if (savedLastPracticed !== yesterdayStr) {
          setStreak(0);
          localStorage.setItem('streak', '0');
        }
      }
    }
  }, []);

  const handleSaveVerse = (verse: Verse) => {
    const newVerse = { ...verse, practiceCount: 0 };
    setCurrentVerse(newVerse);
    localStorage.setItem('currentVerse', JSON.stringify(newVerse));
    setAppState('HOME');
  };

  const handleCompletePractice = () => {
    const today = new Date().toISOString().split('T')[0];
    if (lastPracticed !== today) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      localStorage.setItem('streak', newStreak.toString());
      setLastPracticed(today);
      localStorage.setItem('lastPracticed', today);
      setIsPracticedToday(true);

      if (currentVerse) {
        const newCount = (currentVerse.practiceCount || 0) + 1;
        const updatedVerse = { ...currentVerse, practiceCount: newCount };
        
        if (newCount >= settings.targetRepetitions && !updatedVerse.learnedAt) {
          updatedVerse.learnedAt = new Date().toISOString();
          const newLearned = [...learnedVerses, updatedVerse];
          setLearnedVerses(newLearned);
          localStorage.setItem('learnedVerses', JSON.stringify(newLearned));
        }
        
        setCurrentVerse(updatedVerse);
        localStorage.setItem('currentVerse', JSON.stringify(updatedVerse));
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans selection:bg-green-200 flex justify-center">
      <div className="w-full max-w-md min-h-screen flex flex-col bg-slate-50 shadow-2xl overflow-hidden relative">
        <div className="flex-1 overflow-y-auto custom-scrollbar pb-24">
          <AnimatePresence mode="wait">
            {appState === 'HOME' && (
              <HomeView 
                key="home"
                currentVerse={currentVerse} 
                streak={streak} 
                isPracticedToday={isPracticedToday}
                hasLearnedVerses={learnedVerses.length > 0}
                settings={settings}
                onPractice={() => setAppState('PRACTICE')} 
                onChangeVerse={() => setAppState('CHOOSE_VERSE')} 
              />
            )}
            {appState === 'CHOOSE_VERSE' && (
              <ChooseVerseView 
                key="choose"
                settings={settings}
                onBack={() => setAppState('HOME')} 
                onSave={handleSaveVerse} 
              />
            )}
            {appState === 'PRACTICE' && currentVerse && (
              <PracticeView 
                key="practice"
                verse={currentVerse} 
                onComplete={() => {
                  handleCompletePractice();
                  setAppState('HOME');
                }} 
                onBack={() => setAppState('HOME')}
              />
            )}
            {appState === 'PROFILE' && (
              <ProfileView 
                key="profile"
                streak={streak}
                learnedVerses={learnedVerses}
              />
            )}
            {appState === 'REVIEW' && (
              <ReviewView
                key="review"
                learnedVerses={learnedVerses}
                onSelectVerse={(verse: Verse) => {
                  setReviewVerse(verse);
                  setAppState('PRACTICE_REVIEW');
                }}
              />
            )}
            {appState === 'PRACTICE_REVIEW' && reviewVerse && (
              <PracticeView 
                key="practice_review"
                verse={reviewVerse} 
                onComplete={() => {
                  setReviewVerse(null);
                  setAppState('REVIEW');
                }} 
                onBack={() => {
                  setReviewVerse(null);
                  setAppState('REVIEW');
                }}
              />
            )}
            {appState === 'SETTINGS' && (
              <SettingsView 
                key="settings"
                settings={settings}
                onSaveSettings={(newSettings: AppSettings) => {
                  setSettings(newSettings);
                  localStorage.setItem('settings', JSON.stringify(newSettings));
                  setAppState('HOME');
                }}
              />
            )}
          </AnimatePresence>
        </div>
        
        {['HOME', 'REVIEW', 'PROFILE', 'SETTINGS'].includes(appState) && (
          <BottomNav currentTab={appState} onTabChange={setAppState} />
        )}
      </div>
    </div>
  );
}

function ReviewView({ learnedVerses, onSelectVerse }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex-1 flex flex-col p-6 h-full"
    >
      <header className="flex items-center gap-4 mb-6 shrink-0">
        <h2 className="text-2xl font-bold text-slate-800">Repaso</h2>
      </header>

      <p className="text-slate-600 mb-6 font-medium">Selecciona un versículo que ya hayas aprendido para repasarlo.</p>

      <div className="flex-1 space-y-3 pb-8">
        {learnedVerses.length === 0 ? (
          <div className="text-center p-8 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">Aún no has aprendido ningún versículo.</p>
          </div>
        ) : (
          learnedVerses.map((verse: Verse, idx: number) => (
            <button 
              key={idx} 
              onClick={() => { playClickSound(); onSelectVerse(verse); }}
              className="w-full text-left bg-white p-5 rounded-3xl shadow-sm border border-slate-200 hover:border-green-400 hover:shadow-md transition-all group"
            >
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-bold text-green-600 text-lg">{verse.reference}</h4>
                <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center group-hover:bg-green-100 transition-colors">
                  <ArrowRight className="w-4 h-4 text-green-600" />
                </div>
              </div>
              <p className="text-sm text-slate-600 italic line-clamp-2 leading-relaxed">"{verse.text}"</p>
            </button>
          ))
        )}
      </div>
    </motion.div>
  );
}

function HomeView({ currentVerse, streak, isPracticedToday, hasLearnedVerses, settings, onPractice, onChangeVerse }: any) {
  const progress = currentVerse ? (currentVerse.practiceCount || 0) : 0;
  const isLearned = progress >= settings.targetRepetitions;
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!isPracticedToday) return;

    const updateTimer = () => {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const diff = tomorrow.getTime() - now.getTime();
      
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);
      const s = Math.floor((diff / 1000) % 60);
      
      setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [isPracticedToday]);

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex-1 flex flex-col p-6"
    >
      <header className="flex justify-between items-center mb-8 pt-2">
        <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-500 flex items-center gap-2">
          <BookOpen className="w-7 h-7 text-green-600" />
          BibliaLingo
        </h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-orange-600 font-bold bg-orange-100/80 px-4 py-1.5 rounded-full shadow-sm">
            <Flame className="w-5 h-5 fill-orange-500" />
            <span className="text-lg">{streak}</span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col justify-center pb-4">
        {!currentVerse ? (
          <div className="text-center space-y-6 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-12 h-12 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Aún no tienes un versículo</h2>
            <p className="text-slate-500 font-medium">Elige un versículo para empezar a memorizarlo diariamente.</p>
            <Button size="lg" className="w-full mt-4 rounded-2xl h-14 text-lg shadow-md shadow-green-500/20" onClick={() => { playClickSound(); onChangeVerse(); }}>
              Elegir Versículo
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="bg-white border border-slate-200 rounded-3xl p-7 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-400 to-emerald-500"></div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Versículo Actual</h3>
              <h2 className="text-3xl font-black text-slate-800 mb-4">{currentVerse.reference}</h2>
              <p className="text-xl text-slate-600 italic leading-relaxed font-serif">"{currentVerse.text}"</p>
              <p className="text-sm text-slate-400 mt-6 text-right font-medium">{settings.bibleVersion}</p>
              
              <div className="mt-6 pt-6 border-t border-slate-100">
                <div className="flex justify-between text-sm font-bold mb-3">
                  <span className="text-slate-500">Progreso de memorización</span>
                  <span className={isLearned ? "text-green-500" : "text-blue-500"}>{progress} / {settings.targetRepetitions}</span>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out relative ${isLearned ? 'bg-gradient-to-r from-green-400 to-emerald-500' : 'bg-gradient-to-r from-blue-400 to-indigo-500'}`}
                    style={{ width: `${Math.min(100, (progress / settings.targetRepetitions) * 100)}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20 w-full h-full" style={{ backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,0.15) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0.15) 75%, transparent 75%, transparent)', backgroundSize: '1rem 1rem' }}></div>
                  </div>
                </div>
              </div>
            </div>

            {isLearned ? (
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl text-green-800 font-bold flex items-center gap-4 shadow-sm">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm shrink-0">
                    <Trophy className="w-6 h-6 text-yellow-500 fill-yellow-500" />
                  </div>
                  <span className="text-sm leading-tight">¡Felicidades! Has memorizado este versículo al 100%.</span>
                </div>
                <Button size="lg" className="w-full text-lg h-16 rounded-2xl shadow-md shadow-green-500/20" onClick={() => { playClickSound(); onChangeVerse(); }}>
                  Elegir nuevo versículo
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {isPracticedToday && (
                  <div className="flex items-center justify-between p-4 bg-orange-50 rounded-2xl border border-orange-100 shadow-sm">
                    <span className="text-xs text-orange-600 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4" /> Próximo progreso
                    </span>
                    <span className="text-xl font-mono font-black text-orange-500 tracking-tight">{timeLeft}</span>
                  </div>
                )}
                <Button 
                  size="lg" 
                  className={`w-full text-lg rounded-2xl transition-all ${isPracticedToday ? 'h-auto py-4 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-200 text-emerald-800 shadow-sm' : 'h-16 shadow-md shadow-green-500/20'}`} 
                  onClick={() => { playClickSound(); onPractice(); }}
                  variant={isPracticedToday ? "outline" : "default"}
                >
                  {isPracticedToday ? (
                    <span className="flex flex-col items-center gap-1.5">
                      <span className="flex items-center gap-2 font-black text-emerald-700">
                        <Sparkles className="w-5 h-5 text-emerald-500 fill-emerald-500" /> ¡Práctica completada!
                      </span>
                      <span className="text-sm font-medium text-emerald-600/80">Toca para repasar (sin progreso)</span>
                    </span>
                  ) : (
                    "Practicar Ahora"
                  )}
                </Button>
                <Button variant="ghost" className="w-full h-14 rounded-2xl font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-200/50" onClick={() => { playClickSound(); onChangeVerse(); }}>
                  Cambiar versículo
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ChooseVerseView({ onBack, onSave, settings }: any) {
  const [tab, setTab] = useState<'topics' | 'search' | 'browse'>('topics');
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [browseStep, setBrowseStep] = useState<'book' | 'chapter' | 'verse'>('book');
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);

  const [reference, setReference] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (searchRef: string = reference) => {
    if (!searchRef.trim()) return;
    setIsLoading(true);
    setError('');
    try {
      const text = await fetchVerse(searchRef, settings.bibleVersion);
      onSave({ reference: searchRef, text });
    } catch (err: any) {
      setError(err.message || 'Error al buscar el versículo.');
      if (tab === 'browse') setTab('search');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookSelect = (book: any) => {
    setSelectedBook(book);
    setBrowseStep('chapter');
  };

  const handleChapterSelect = (chapter: number) => {
    setSelectedChapter(chapter);
    setBrowseStep('verse');
  };

  const handleVerseSelect = (verse: number) => {
    const ref = `${selectedBook.name} ${selectedChapter}:${verse}`;
    setReference(ref);
    handleSearch(ref);
  };

  const getVerseCount = () => {
    if (!selectedBook) return 50;
    if (selectedBook.name === 'Salmos' && selectedChapter === 119) return 176;
    if (selectedBook.name === 'Salmos') return 150;
    return 80; // Generous default for other chapters
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex-1 flex flex-col p-6 h-full max-h-screen"
    >
      <header className="flex items-center gap-4 mb-6 shrink-0">
        <button onClick={() => { playClickSound(); onBack(); }} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
          <ChevronLeft className="w-6 h-6 text-slate-500" />
        </button>
        <h2 className="text-xl font-bold text-slate-800">Elegir Versículo</h2>
      </header>

      <div className="flex bg-slate-100 p-1 rounded-xl mb-6 shrink-0">
        <button 
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === 'topics' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`} 
          onClick={() => { playClickSound(); setTab('topics'); }}
        >
          Temas
        </button>
        <button 
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === 'search' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`} 
          onClick={() => { playClickSound(); setTab('search'); }}
        >
          Buscar
        </button>
        <button 
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === 'browse' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`} 
          onClick={() => { playClickSound(); setTab('browse'); }}
        >
          Explorar
        </button>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 border-4 border-green-200 border-t-green-500 rounded-full animate-spin"></div>
            <p className="text-slate-500 font-medium">Buscando versículo...</p>
          </div>
        ) : tab === 'topics' ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            {!selectedTopic ? (
              <div className="grid grid-cols-2 gap-3 overflow-y-auto pb-6 custom-scrollbar pr-2">
                {BIBLE_TOPICS.map(topic => {
                  const Icon = topic.icon;
                  return (
                    <button
                      key={topic.id}
                      onClick={() => { playClickSound(); setSelectedTopic(topic); }}
                      className={`p-4 rounded-2xl border ${topic.borderColor} ${topic.bgColor} flex flex-col items-center text-center hover:shadow-md transition-all`}
                    >
                      <div className={`w-12 h-12 rounded-full bg-white flex items-center justify-center mb-3 shadow-sm ${topic.color}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className={`font-bold ${topic.color}`}>{topic.title}</span>
                      <span className="text-xs text-slate-500 mt-1 font-medium">{topic.verses.length} versículos</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                <button 
                  onClick={() => { playClickSound(); setSelectedTopic(null); }} 
                  className="flex items-center text-sm font-bold text-slate-500 mb-4 hover:text-slate-800 shrink-0 w-fit"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Volver a Temas
                </button>
                <div className="flex items-center gap-3 mb-6">
                  <div className={`w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm ${selectedTopic.color}`}>
                    <selectedTopic.icon className="w-5 h-5" />
                  </div>
                  <h3 className={`text-xl font-bold ${selectedTopic.color}`}>{selectedTopic.title}</h3>
                </div>
                <div className="space-y-3 overflow-y-auto pb-6 custom-scrollbar pr-2">
                  {selectedTopic.verses.map((verseRef: string) => (
                    <button
                      key={verseRef}
                      onClick={() => { playClickSound(); handleSearch(verseRef); }}
                      className="w-full text-left p-4 bg-white border border-slate-200 rounded-2xl hover:border-green-400 hover:shadow-sm transition-all flex justify-between items-center group"
                    >
                      <span className="font-bold text-slate-700 group-hover:text-green-600 transition-colors">{verseRef}</span>
                      <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-green-50 transition-colors">
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-green-600" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : tab === 'search' ? (
          <div className="space-y-6 overflow-y-auto pb-6 custom-scrollbar">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Referencia Bíblica</label>
              <div className="relative">
                <Input 
                  placeholder="Ej. Juan 3:16, Salmos 23:1" 
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-12"
                />
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              </div>
              <p className="text-sm text-slate-500 mt-2">Se buscará en la versión {settings.bibleVersion}.</p>
            </div>

            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
                {error}
              </div>
            )}

            <Button 
              size="lg" 
              className="w-full" 
              onClick={() => { playClickSound(); handleSearch(); }}
              disabled={!reference.trim()}
            >
              Buscar y Guardar
            </Button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {browseStep !== 'book' && (
              <button 
                onClick={() => { playClickSound(); setBrowseStep(browseStep === 'verse' ? 'chapter' : 'book'); }} 
                className="flex items-center text-sm font-bold text-slate-500 mb-4 hover:text-slate-800 shrink-0 w-fit"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                {browseStep === 'chapter' ? 'Volver a Libros' : `Volver a ${selectedBook?.name}`}
              </button>
            )}
            
            <div className="flex-1 overflow-y-auto pb-6 pr-2 custom-scrollbar">
              {browseStep === 'book' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-bold text-slate-400 uppercase text-xs tracking-wider mb-3">Antiguo Testamento</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {BIBLE_BOOKS.filter(b => b.testament === 'OT').map(b => (
                        <button 
                          key={b.name} 
                          onClick={() => { playClickSound(); handleBookSelect(b); }}
                          className="p-3 text-left bg-white border border-slate-200 rounded-xl hover:border-green-400 hover:bg-green-50 transition-colors text-sm font-medium text-slate-700"
                        >
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-400 uppercase text-xs tracking-wider mb-3">Nuevo Testamento</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {BIBLE_BOOKS.filter(b => b.testament === 'NT').map(b => (
                        <button 
                          key={b.name} 
                          onClick={() => { playClickSound(); handleBookSelect(b); }}
                          className="p-3 text-left bg-white border border-slate-200 rounded-xl hover:border-green-400 hover:bg-green-50 transition-colors text-sm font-medium text-slate-700"
                        >
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {browseStep === 'chapter' && selectedBook && (
                <div>
                  <h3 className="font-bold text-slate-800 mb-4 text-lg">{selectedBook.name} - Capítulo</h3>
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: selectedBook.chapters }).map((_, i) => (
                      <button 
                        key={i} 
                        onClick={() => { playClickSound(); handleChapterSelect(i + 1); }}
                        className="aspect-square flex items-center justify-center bg-white border border-slate-200 rounded-xl hover:border-green-400 hover:bg-green-50 hover:text-green-700 transition-colors font-bold text-slate-700 text-lg"
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {browseStep === 'verse' && selectedBook && selectedChapter && (
                <div>
                  <h3 className="font-bold text-slate-800 mb-4 text-lg">{selectedBook.name} {selectedChapter} - Versículo</h3>
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: getVerseCount() }).map((_, i) => (
                      <button 
                        key={i} 
                        onClick={() => { playClickSound(); handleVerseSelect(i + 1); }}
                        className="aspect-square flex items-center justify-center bg-white border border-slate-200 rounded-xl hover:border-green-400 hover:bg-green-50 hover:text-green-700 transition-colors font-bold text-slate-700 text-lg"
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-6 text-center">
                    Selecciona un número. Si el versículo no existe, se mostrará un error.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function PracticeView({ verse, onComplete, onBack }: any) {
  const [sequence, setSequence] = useState<PracticeStep[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const pool: PracticeStep[] = ['FILL_BLANKS', 'ORDER_WORDS', 'FIRST_LETTERS', 'CHOOSE_NEXT_WORD'];
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 2);
    setSequence(['READ', ...selected, 'TYPE_VERSE', 'SUCCESS']);
  }, []);

  if (sequence.length === 0) return null;

  const step = sequence[currentIndex];
  
  const nextStep = () => {
    if (step === 'TYPE_VERSE') {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
    if (currentIndex < sequence.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onComplete();
    }
  };

  const progressPercent = (currentIndex / (sequence.length - 1)) * 100;

  return (
    <div className="flex-1 flex flex-col bg-white h-full relative">
      <header className="flex items-center gap-4 p-4 border-b border-slate-100">
        <button onClick={() => { playClickSound(); onBack(); }} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
          <ChevronLeft className="w-6 h-6 text-slate-500" />
        </button>
        <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-green-500 transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 pb-32">
        <AnimatePresence mode="wait">
          {step === 'READ' && <ReadStep key="read" verse={verse} onContinue={nextStep} />}
          {step === 'FILL_BLANKS' && <FillBlanksStep key="fill" verse={verse} onContinue={nextStep} />}
          {step === 'ORDER_WORDS' && <OrderWordsStep key="order" verse={verse} onContinue={nextStep} />}
          {step === 'FIRST_LETTERS' && <FirstLettersStep key="first" verse={verse} onContinue={nextStep} />}
          {step === 'CHOOSE_NEXT_WORD' && <ChooseNextWordStep key="choose" verse={verse} onContinue={nextStep} />}
          {step === 'TYPE_VERSE' && <TypeVerseStep key="type" verse={verse} onContinue={nextStep} />}
          {step === 'SUCCESS' && <SuccessStep key="success" onContinue={nextStep} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- Practice Steps ---

function ReadStep({ verse, onContinue }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full"
    >
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Lee atentamente</h2>
      <div className="flex-1 flex flex-col justify-center items-center text-center space-y-6">
        <h3 className="text-xl font-bold text-green-600">{verse.reference}</h3>
        <p className="text-2xl text-slate-700 leading-relaxed font-medium">"{verse.text}"</p>
      </div>
      <div className="fixed bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100">
        <div className="max-w-md mx-auto">
          <Button size="lg" className="w-full" onClick={() => { playClickSound(); onContinue(); }}>Continuar</Button>
        </div>
      </div>
    </motion.div>
  );
}

function FillBlanksStep({ verse, onContinue }: any) {
  const words = verse.text.split(/\s+/).filter(Boolean);
  // Hide ~30% of words
  const [hiddenIndices] = useState(() => {
    const indices = new Set<number>();
    const numToHide = Math.max(1, Math.floor(words.length * 0.3));
    while (indices.size < numToHide) {
      indices.add(Math.floor(Math.random() * words.length));
    }
    return indices;
  });

  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const checkAnswer = () => {
    let allCorrect = true;
    const newResults: Record<number, boolean> = {};
    hiddenIndices.forEach(idx => {
      const cleanWord = normalizeText(words[idx]);
      const inputWord = normalizeText(inputs[idx] || '');
      const isWordCorrect = cleanWord === inputWord;
      newResults[idx] = isWordCorrect;
      if (!isWordCorrect) allCorrect = false;
    });
    setResults(newResults);
    setIsCorrect(allCorrect);
    if (allCorrect) playSuccessSound();
    else playErrorSound();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full"
    >
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Completa los espacios</h2>
      <div className="text-xl leading-loose text-slate-700 font-medium">
        {words.map((word: string, idx: number) => {
          if (hiddenIndices.has(idx)) {
            const match = word.match(/^([¿¡"'(]*)(.*?)([.,;:!?)"']*)$/);
            const prefix = match ? match[1] : '';
            const suffix = match ? match[3] : '';
            
            return (
              <React.Fragment key={idx}>
                {prefix}
                <input 
                  type="text"
                  className={`inline-block w-24 border-b-2 bg-slate-50 text-center focus:outline-none focus:border-green-500 mx-1 ${
                    results[idx] === false 
                      ? 'border-red-500 text-red-600 bg-red-50' 
                      : results[idx] === true 
                        ? 'border-green-500 text-green-600 bg-green-50' 
                        : 'border-slate-300'
                  }`}
                  value={inputs[idx] || ''}
                  onChange={(e) => {
                    setInputs({...inputs, [idx]: e.target.value});
                    const newResults = { ...results };
                    delete newResults[idx];
                    setResults(newResults);
                    setIsCorrect(null);
                  }}
                />
                {suffix}{' '}
              </React.Fragment>
            );
          }
          return <span key={idx}>{word} </span>;
        })}
      </div>

      <div className="fixed bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100">
        <div className="max-w-md mx-auto">
          {isCorrect === true ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-green-600 font-bold bg-green-50 p-4 rounded-xl">
                <Check className="w-6 h-6" /> ¡Excelente!
              </div>
              <Button size="lg" className="w-full" onClick={() => { playClickSound(); onContinue(); }}>Continuar</Button>
            </div>
          ) : (
            <Button 
              size="lg" 
              className="w-full" 
              onClick={() => { playClickSound(); checkAnswer(); }}
              variant={isCorrect === false ? 'destructive' : 'default'}
            >
              {isCorrect === false ? 'Intentar de nuevo' : 'Comprobar'}
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function OrderWordsStep({ verse, onContinue }: any) {
  const originalWords = verse.text.split(/\s+/).filter(Boolean);
  
  const [shuffledWords] = useState(() => {
    return [...originalWords].sort(() => Math.random() - 0.5);
  });
  
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const handleSelect = (idx: number) => {
    playClickSound();
    if (selectedWords.includes(idx)) {
      setSelectedWords(selectedWords.filter(i => i !== idx));
    } else {
      setSelectedWords([...selectedWords, idx]);
    }
    setIsCorrect(null);
  };

  const checkAnswer = () => {
    const currentSentence = selectedWords.map(i => shuffledWords[i]).join(' ');
    const targetSentence = originalWords.join(' ');
    const correct = normalizeText(currentSentence) === normalizeText(targetSentence);
    setIsCorrect(correct);
    if (correct) playSuccessSound();
    else playErrorSound();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full"
    >
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Ordena las palabras</h2>
      
      <div className="min-h-[120px] p-4 border-2 border-slate-200 rounded-2xl mb-8 flex flex-wrap gap-2 content-start bg-slate-50">
        {selectedWords.map((idx, i) => (
          <motion.button
            layout
            key={`sel-${idx}`}
            onClick={() => handleSelect(idx)}
            className="px-4 py-2 bg-white border-2 border-slate-200 rounded-xl font-bold text-slate-700 shadow-sm"
          >
            {shuffledWords[idx]}
          </motion.button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {shuffledWords.map((word: string, idx: number) => (
          <motion.button
            layout
            key={`bank-${idx}`}
            onClick={() => !selectedWords.includes(idx) && handleSelect(idx)}
            disabled={selectedWords.includes(idx)}
            className={`px-4 py-2 rounded-xl font-bold shadow-sm border-2 border-b-4 transition-all ${
              selectedWords.includes(idx) 
                ? 'bg-slate-100 text-slate-300 border-slate-200 border-b-2 translate-y-[2px]' 
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 active:border-b-2 active:translate-y-[2px]'
            }`}
          >
            {word}
          </motion.button>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100">
        <div className="max-w-md mx-auto">
          {isCorrect === true ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-green-600 font-bold bg-green-50 p-4 rounded-xl">
                <Check className="w-6 h-6" /> ¡Perfecto!
              </div>
              <Button size="lg" className="w-full" onClick={() => { playClickSound(); onContinue(); }}>Continuar</Button>
            </div>
          ) : (
            <Button 
              size="lg" 
              className="w-full" 
              onClick={() => { playClickSound(); checkAnswer(); }}
              disabled={selectedWords.length !== shuffledWords.length}
              variant={isCorrect === false ? 'destructive' : 'default'}
            >
              {isCorrect === false ? 'Intentar de nuevo' : 'Comprobar'}
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function TypeVerseStep({ verse, onContinue }: any) {
  const [input, setInput] = useState('');
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [diff, setDiff] = useState<any[] | null>(null);

  const checkAnswer = () => {
    const targetWords = verse.text.split(/\s+/).filter(Boolean);
    const inputWords = input.split(/\s+/).filter(Boolean);
    
    const cleanTarget = normalizeText(verse.text);
    const cleanInput = normalizeText(input);
    
    if (cleanTarget === cleanInput) {
      setIsCorrect(true);
      setDiff(null);
      playSuccessSound();
    } else {
      setIsCorrect(false);
      setDiff(getWordDiff(targetWords, inputWords));
      playErrorSound();
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full"
    >
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Escribe el versículo completo</h2>
      <h3 className="text-lg font-bold text-green-600 mb-4">{verse.reference}</h3>
      
      <textarea
        className={`w-full h-48 p-4 rounded-2xl border-2 resize-none focus:outline-none text-lg ${
          isCorrect === false ? 'border-red-500 bg-red-50' : 'border-slate-200 focus:border-green-500'
        }`}
        placeholder="Escribe el versículo aquí..."
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setIsCorrect(null);
          setDiff(null);
        }}
      />

      {isCorrect === false && diff && (
        <div className="mt-4 p-4 bg-red-50 rounded-xl border border-red-100 text-sm overflow-y-auto max-h-40">
          <p className="font-bold text-red-800 mb-2">Revisa tu texto:</p>
          <div className="flex flex-wrap gap-x-1 gap-y-2 leading-loose">
            {diff.map((item, i) => {
              if (item.type === 'correct') {
                return <span key={i} className="text-slate-700">{item.expected}</span>;
              } else if (item.type === 'wrong') {
                return (
                  <span key={i} className="group relative inline-flex flex-col items-center">
                    <span className="text-red-500 line-through text-xs absolute -top-4 whitespace-nowrap">{item.input}</span>
                    <span className="text-green-700 font-bold bg-green-100 px-1 rounded">{item.expected}</span>
                  </span>
                );
              } else if (item.type === 'missing') {
                return <span key={i} className="text-green-700 font-bold bg-green-100 px-1 rounded border-b-2 border-green-500">{item.expected}</span>;
              } else if (item.type === 'extra') {
                return <span key={i} className="text-red-500 line-through bg-red-100 px-1 rounded">{item.input}</span>;
              }
              return null;
            })}
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100">
        <div className="max-w-md mx-auto">
          {isCorrect === true ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-green-600 font-bold bg-green-50 p-4 rounded-xl">
                <Check className="w-6 h-6" /> ¡Lo lograste!
              </div>
              <Button size="lg" className="w-full" onClick={() => { playClickSound(); onContinue(); }}>Continuar</Button>
            </div>
          ) : (
            <Button 
              size="lg" 
              className="w-full" 
              onClick={checkAnswer}
              disabled={!input.trim()}
              variant={isCorrect === false ? 'destructive' : 'default'}
            >
              {isCorrect === false ? 'Intentar de nuevo' : 'Comprobar'}
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function FirstLettersStep({ verse, onContinue }: any) {
  const words = verse.text.split(/\s+/);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const getFirstLetter = (word: string) => {
    const match = word.match(/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/);
    return match ? match[0].toLowerCase() : '';
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) {
      setInputValue('');
      return;
    }
    const char = val.slice(-1).toLowerCase();
    const expected = getFirstLetter(words[currentIndex]);
    
    if (char === expected) {
      playClickSound();
      setError(false);
      setInputValue('');
      if (currentIndex + 1 === words.length) {
        setCurrentIndex(currentIndex + 1);
        playSuccessSound();
        setTimeout(() => { playClickSound(); onContinue(); }, 500);
      } else {
        setCurrentIndex(currentIndex + 1);
      }
    } else {
      playErrorSound();
      setError(true);
      setInputValue(char);
      setTimeout(() => {
        setError(false);
        setInputValue('');
      }, 400);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full"
    >
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Escribe la primera letra</h2>
      <p className="text-slate-500 mb-6">Escribe solo la primera letra de cada palabra para completar el versículo.</p>
      
      <div className="flex-1 flex flex-col items-center">
        <div className="flex flex-wrap gap-2 justify-center mb-12 text-xl font-medium">
          {words.map((word: string, i: number) => (
            <span key={i} className={i < currentIndex ? "text-slate-800" : "text-slate-300"}>
              {i < currentIndex ? word : word.replace(/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '_')}
            </span>
          ))}
        </div>
        
        {currentIndex < words.length && (
          <div className="w-full max-w-xs mx-auto">
            <Input 
              autoFocus
              value={inputValue}
              onChange={handleInput}
              placeholder="Escribe aquí..."
              className={`text-center text-2xl h-16 ${error ? 'border-red-500 bg-red-50 text-red-500' : 'border-green-200 focus:border-green-500'}`}
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ChooseNextWordStep({ verse, onContinue }: any) {
  const words = verse.text.split(/\s+/);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [errorIndex, setErrorIndex] = useState<number | null>(null);

  useEffect(() => {
    if (currentIndex >= words.length) return;
    
    const correctWord = words[currentIndex];
    const cleanWord = (w: string) => w.replace(/[.,;:!?()¿¡"'-]/g, "").toLowerCase();
    
    const opts = new Set<string>();
    opts.add(correctWord);
    
    let attempts = 0;
    while (opts.size < 3 && attempts < 50) {
      const randomWord = words[Math.floor(Math.random() * words.length)];
      if (cleanWord(randomWord) !== cleanWord(correctWord)) {
        opts.add(randomWord);
      }
      attempts++;
    }
    
    const fallbacks = ["el", "la", "Dios", "amor", "señor", "paz", "luz", "camino", "verdad", "vida"];
    while (opts.size < 3) {
      const fallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];
      if (cleanWord(fallback) !== cleanWord(correctWord)) {
        opts.add(fallback);
      }
    }
    
    setOptions([...opts].sort(() => Math.random() - 0.5));
  }, [currentIndex, verse.text]);

  const handleSelect = (word: string, index: number) => {
    if (word === words[currentIndex]) {
      playClickSound();
      if (currentIndex + 1 === words.length) {
        setCurrentIndex(currentIndex + 1);
        playSuccessSound();
        setTimeout(() => { playClickSound(); onContinue(); }, 500);
      } else {
        setCurrentIndex(currentIndex + 1);
      }
    } else {
      playErrorSound();
      setErrorIndex(index);
      setTimeout(() => setErrorIndex(null), 500);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col h-full"
    >
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Elige la siguiente palabra</h2>
      
      <div className="flex-1 flex flex-col">
        <div className="flex flex-wrap gap-2 justify-center mb-12 text-xl font-medium">
          {words.map((word: string, i: number) => (
            <span key={i} className={i < currentIndex ? "text-slate-800" : i === currentIndex ? "text-green-500 border-b-2 border-green-500" : "text-slate-200"}>
              {i < currentIndex ? word : i === currentIndex ? "___" : word.replace(/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '_')}
            </span>
          ))}
        </div>
        
        {currentIndex < words.length && (
          <div className="grid grid-cols-1 gap-3 mt-auto mb-8">
            {options.map((opt, i) => (
              <Button 
                key={i} 
                size="lg" 
                variant={errorIndex === i ? "destructive" : "outline"}
                className={`h-16 text-lg ${errorIndex === i ? 'animate-shake' : 'hover:border-green-500 hover:bg-green-50'}`}
                onClick={() => handleSelect(opt, i)}
              >
                {opt}
              </Button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SuccessStep({ onContinue }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col h-full items-center justify-center text-center space-y-6"
    >
      <div className="w-32 h-32 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
        <Award className="w-16 h-16 text-yellow-500" />
      </div>
      <h2 className="text-3xl font-bold text-slate-800">¡Lección Completada!</h2>
      <p className="text-lg text-slate-600">Has practicado tu versículo de hoy. ¡Sigue así para mantener tu racha!</p>
      
      <div className="fixed bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100">
        <div className="max-w-md mx-auto">
          <Button size="lg" className="w-full" onClick={() => { playClickSound(); onContinue(); }}>Volver al inicio</Button>
        </div>
      </div>
    </motion.div>
  );
}

function SettingsView({ settings, onSaveSettings }: { key?: string, settings: AppSettings, onSaveSettings: (settings: AppSettings) => void }) {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);

  const handleSave = () => {
    playClickSound();
    onSaveSettings(localSettings);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex-1 flex flex-col p-6 h-full"
    >
      <header className="flex items-center gap-4 mb-8">
        <h2 className="text-2xl font-bold text-slate-800">Ajustes</h2>
      </header>

      <div className="space-y-8">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-green-600" />
            Versión de la Biblia
          </h3>
          <div className="space-y-3">
            {['Reina Valera 1960', 'Nueva Traducción Viviente (NTV)', 'Nueva Versión Internacional (NVI)'].map((version) => (
              <button
                key={version}
                onClick={() => { playClickSound(); setLocalSettings({ ...localSettings, bibleVersion: version }); }}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all font-medium ${
                  localSettings.bibleVersion === version 
                    ? 'border-green-500 bg-green-50 text-green-700' 
                    : 'border-slate-100 hover:border-green-200 text-slate-600'
                }`}
              >
                {version}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            Meta de Memorización
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            ¿Cuántas veces quieres practicar un versículo para considerarlo aprendido?
          </p>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { playClickSound(); setLocalSettings({ ...localSettings, targetRepetitions: Math.max(1, localSettings.targetRepetitions - 1) }); }}
              className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xl hover:bg-slate-200 transition-colors"
            >
              -
            </button>
            <div className="flex-1 text-center text-3xl font-black text-slate-800">
              {localSettings.targetRepetitions}
            </div>
            <button 
              onClick={() => { playClickSound(); setLocalSettings({ ...localSettings, targetRepetitions: localSettings.targetRepetitions + 1 }); }}
              className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xl hover:bg-slate-200 transition-colors"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="mt-auto pt-8">
        <Button size="lg" className="w-full h-14 rounded-2xl text-lg shadow-md shadow-green-500/20" onClick={handleSave}>
          Guardar Ajustes
        </Button>
      </div>
    </motion.div>
  );
}

function ProfileView({ streak, learnedVerses }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex-1 flex flex-col p-6 h-full"
    >
      <header className="flex items-center gap-4 mb-8">
        <h2 className="text-2xl font-bold text-slate-800">Mi Perfil</h2>
      </header>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
          <Flame className="w-10 h-10 text-orange-500 fill-orange-500 mb-3" />
          <span className="text-4xl font-black text-slate-800">{streak}</span>
          <span className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-2">Días de racha</span>
        </div>
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
          <Award className="w-10 h-10 text-yellow-500 fill-yellow-500 mb-3" />
          <span className="text-4xl font-black text-slate-800">{learnedVerses.length}</span>
          <span className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-2">Aprendidos</span>
        </div>
      </div>

      <h3 className="text-lg font-bold text-slate-800 mb-4">Insignias</h3>
      <div className="grid grid-cols-3 gap-3 mb-8">
        {/* Badge 1: 10 Versículos */}
        <div className={`p-4 rounded-3xl border flex flex-col items-center text-center transition-all ${learnedVerses.length >= 10 ? 'bg-amber-50 border-amber-200 shadow-sm' : 'bg-white border-slate-200 opacity-60 grayscale'}`}>
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${learnedVerses.length >= 10 ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'}`}>
            <Medal className="w-7 h-7" />
          </div>
          <span className="text-xs font-bold text-slate-800">Discípulo</span>
          <span className="text-[10px] text-slate-500 font-medium mt-1">10 versículos</span>
        </div>

        {/* Badge 2: 50 Versículos */}
        <div className={`p-4 rounded-3xl border flex flex-col items-center text-center transition-all ${learnedVerses.length >= 50 ? 'bg-slate-100 border-slate-300 shadow-sm' : 'bg-white border-slate-200 opacity-60 grayscale'}`}>
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${learnedVerses.length >= 50 ? 'bg-slate-200 text-slate-600' : 'bg-slate-100 text-slate-400'}`}>
            <ShieldCheck className="w-7 h-7" />
          </div>
          <span className="text-xs font-bold text-slate-800">Erudito</span>
          <span className="text-[10px] text-slate-500 font-medium mt-1">50 versículos</span>
        </div>

        {/* Badge 3: 100 Versículos */}
        <div className={`p-4 rounded-3xl border flex flex-col items-center text-center transition-all ${learnedVerses.length >= 100 ? 'bg-yellow-50 border-yellow-300 shadow-[0_0_20px_rgba(253,224,71,0.4)]' : 'bg-white border-slate-200 opacity-60 grayscale'}`}>
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${learnedVerses.length >= 100 ? 'bg-yellow-100 text-yellow-600' : 'bg-slate-100 text-slate-400'}`}>
            <Crown className="w-7 h-7" />
          </div>
          <span className="text-xs font-bold text-slate-800">Maestro</span>
          <span className="text-[10px] text-slate-500 font-medium mt-1">100 versículos</span>
        </div>
      </div>

      <h3 className="text-lg font-bold text-slate-800 mb-4">Versículos Aprendidos</h3>
      
      <div className="flex-1 space-y-3 pb-8">
        {learnedVerses.length === 0 ? (
          <div className="text-center p-8 bg-white rounded-3xl border border-slate-200 border-dashed">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">Aún no has aprendido ningún versículo al 100%.</p>
            <p className="text-sm text-slate-400 mt-1">¡Sigue practicando!</p>
          </div>
        ) : (
          learnedVerses.map((verse: Verse, idx: number) => (
            <div key={idx} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-bold text-green-600 text-lg">{verse.reference}</h4>
                {verse.learnedAt && (
                  <span className="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-lg">
                    {new Date(verse.learnedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 italic line-clamp-2 leading-relaxed">"{verse.text}"</p>
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}
