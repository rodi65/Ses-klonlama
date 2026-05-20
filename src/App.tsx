import { useState, useEffect, useRef } from "react";
import { 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Download, 
  Sparkles, 
  UploadCloud, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  FileAudio, 
  Plus, 
  Sliders, 
  Cpu, 
  Volume2, 
  Trash2, 
  User, 
  Layers, 
  Flame, 
  Award,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { VoiceProfile, SynthesisRequest } from "./types";
import { defaultVoices } from "./data/defaultVoices";
import { AudioVisualizer } from "./components/AudioVisualizer";

export default function App() {
  // State definitions
  const [voices, setVoices] = useState<VoiceProfile[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<VoiceProfile | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  
  // Loading and feedback states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [successCloning, setSuccessCloning] = useState(false);
  
  // Text to Speech states
  const [synthesisInput, setSynthesisInput] = useState(
    "Müthiş bir ses sentezi deneyimine hoş geldiniz! Yapay zeka ile klonladığımız bu özgün ses tonu ve gelişmiş konuşma sentezleyicisi sayesinde, yazdığınız tüm metinleri saniyeler içinde gerçeğinden farksız bir şekilde seslendirebiliriz."
  );
  const [selectedSpeed, setSelectedSpeed] = useState<string>("moderate");
  const [selectedEmotion, setSelectedEmotion] = useState<string>("sıcak ve samimi");
  const [customStylePrompt, setCustomStylePrompt] = useState<string>("");
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);
  const [synthesizedAudioUrl, setSynthesizedAudioUrl] = useState<string | null>(null);
  
  // Audio playback track states
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioVolume, setAudioVolume] = useState(1);
  
  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initial load inside React lifecycle
  useEffect(() => {
    // Check local storage for previously cloned user voices
    const stored = localStorage.getItem("cloned_voices_store");
    let initialVoices = [...defaultVoices];
    if (stored) {
      try {
        const parsedCustom: VoiceProfile[] = JSON.parse(stored);
        initialVoices = [...parsedCustom, ...defaultVoices];
      } catch (e) {
        console.error("Failed to load custom voices", e);
      }
    }
    setVoices(initialVoices);
    if (initialVoices.length > 0) {
      setSelectedVoice(initialVoices[0]);
    }
  }, []);

  // Sync custom player event listeners
  useEffect(() => {
    const audio = audioPlayerRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setAudioCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setAudioDuration(audio.duration || 0);
    const onEnded = () => setIsAudioPlaying(false);

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
    };
  }, [synthesizedAudioUrl]);

  // Audio recording handlers
  const startRecording = async () => {
    setRecordingError(null);
    setRecordingUrl(null);
    setRecordingBlob(null);
    audioChunksRef.current = [];

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Tarayıcınız mikrofon kaydını desteklemiyor.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let recorder: MediaRecorder;
      const mimeTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/ogg",
        "audio/wav",
        "audio/mp4"
      ];

      let selectedMime = "";
      for (const mime of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mime)) {
          selectedMime = mime;
          break;
        }
      }

      if (selectedMime) {
        recorder = new MediaRecorder(stream, { mimeType: selectedMime });
      } else {
        recorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(audioBlob);
        setRecordingBlob(audioBlob);
        setRecordingUrl(url);
        // Turn off physical mic light
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(250); // Get data slices every 250ms
      setIsRecording(true);
    } catch (err: any) {
      console.error(err);
      setRecordingError(
        err.message || "Mikrofona erişilemedi. Lütfen mikrofon izinlerini onaylayın veya bir ses dosyası yükleyin."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Convert binary blob in the browser to clean base64 payload for API transfer
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const pureBase64 = base64String.substring(base64String.indexOf(",") + 1);
        resolve(pureBase64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0]);
    }
  };

  const processUploadedFile = (file: File) => {
    setRecordingError(null);
    if (!file.type.startsWith("audio/")) {
      setRecordingError("Lütfen sadece ses dosyası (.mp3, .wav, .m4a, .ogg) yükleyin.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setRecordingError("Dosya boyutu çok büyük. Lütfen 8 MB'tan daha ufak bir ses kaydı yükleyin.");
      return;
    }
    setRecordingBlob(file);
    setRecordingUrl(URL.createObjectURL(file));
  };

  // Analyze voice action to trigger backend Gemini 3.5 audio processing
  const handleAnalyzeVoice = async () => {
    if (!recordingBlob) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setSuccessCloning(false);

    try {
      const base64Audio = await blobToBase64(recordingBlob);
      const response = await fetch("/api/voice/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio: base64Audio,
          mimeType: recordingBlob.type || "audio/webm"
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Ses dosyası analiz edilemedi.");
      }

      const analyzedProfile = await response.json();
      
      const newCustomProfile: VoiceProfile = {
        ...analyzedProfile,
        id: `custom-voice-${Date.now()}`,
        isCustom: true,
        avatarSeed: Math.floor(Math.random() * 10) + 6
      };

      const revisedVoices = [newCustomProfile, ...voices];
      setVoices(revisedVoices);
      setSelectedVoice(newCustomProfile);

      // Persist to localStorage
      const customs = revisedVoices.filter((v) => v.isCustom);
      localStorage.setItem("cloned_voices_store", JSON.stringify(customs));

      setSuccessCloning(true);
      // Populate text bar with a matching welcome message in Turkish
      setSynthesisInput(
        `Harika bir haber! Ses tonum yapay zeka ile başarıyla klonlandı. Akustik analizime göre sesim %${Math.round(
          newCustomProfile.confidenceScore * 100
        )} eşleşme oranında bir "${newCustomProfile.matchedVoice}" ses dalgasına sahip. Artık benim sesimi kullanarak istediğiniz her şeyi okutabilirsiniz!`
      );
    } catch (err: any) {
      console.error(err);
      setAnalysisError(
        err.message || 
        "Gemini ses analizi başarısız oldu. Lütfen API anahtarınızın girildiğinden emin olun ve mikrofon gürültüsünü azaltmayı deneyin."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Trigger Gemini TTS synthesis via Express API proxy route
  const handleSynthesizeText = async () => {
    if (!selectedVoice) return;
    setIsSynthesizing(true);
    setSynthesisError(null);
    setSynthesizedAudioUrl(null);
    setIsAudioPlaying(false);

    try {
      const payload: SynthesisRequest = {
        text: synthesisInput,
        matchedVoice: selectedVoice.matchedVoice,
        tone: selectedVoice.tone,
        speed: selectedSpeed,
        emotion: selectedEmotion,
        customStylePrompt: customStylePrompt
      };

      const response = await fetch("/api/voice/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Ses sentezleme işlemi tamamlanamadı.");
      }

      const result = await response.json();
      if (result.audio) {
        setSynthesizedAudioUrl(result.audio);
        // Auto play synthesized track on success
        setTimeout(() => {
          if (audioPlayerRef.current) {
            audioPlayerRef.current.play().catch(e => console.log("Auto-play blocked", e));
            setIsAudioPlaying(true);
          }
        }, 300);
      } else {
        throw new Error("Geriye ses dalgası dönmedi.");
      }
    } catch (err: any) {
      console.error(err);
      setSynthesisError(
        err.message || "Ses sentezlenirken hata oluştu. Lütfen bağlantınızı veya API anahtarınızı kontrol edin."
      );
    } finally {
      setIsSynthesizing(false);
    }
  };

  // Delete custom voice profile
  const handleDeleteVoice = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = voices.filter((v) => v.id !== id);
    setVoices(updated);
    const customs = updated.filter((v) => v.isCustom);
    localStorage.setItem("cloned_voices_store", JSON.stringify(customs));

    // Fallback selection
    if (selectedVoice?.id === id) {
      setSelectedVoice(updated.length > 0 ? updated[0] : null);
    }
  };

  // Custom audio player control mechanics
  const togglePlayPlayback = () => {
    if (!audioPlayerRef.current) return;
    if (isAudioPlaying) {
      audioPlayerRef.current.pause();
      setIsAudioPlaying(false);
    } else {
      audioPlayerRef.current.play().catch(e => console.log("Playback failed", e));
      setIsAudioPlaying(true);
    }
  };

  const handleTimelineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioPlayerRef.current) return;
    const value = parseFloat(e.target.value);
    audioPlayerRef.current.currentTime = value;
    setAudioCurrentTime(value);
  };

  // Time conversion helper (00:00 style)
  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // Quick preset sentences to copy into inputs
  const presetPhrases = [
    "Merhaba, ses klonlama laboratuvarımıza hoş geldiniz! Bu ses, bir yapay zeka tarafından saniyeler içinde analiz edilip yeniden canlandırılmıştır.",
    "Bugün 20 Mayıs 2026, Çarşamba. Geleceğin ses sentezleme teknolojisini kullanarak kusursuz bir ses klonlama simülasyonu yürütmekteyiz.",
    "Beni dinlediğiniz için teşekkür ederim. Sesimin bu denli gerçekçi çıkması gerçekten çok heyecan verici!",
    "Lütfen aklınızdaki her türlü makaleyi buraya yapıştırın ve ses kütüphanemin gücünü kendiniz test edin."
  ];

  // Helper to load verification script directly into recorder
  const loadVerificationText = () => {
    setSynthesisInput(
      "Merhaba. Bugün 20 Mayıs 2020, Çarşamba, 14:58. Bu kaydı, sesimin klonlanması için veriyorum. Bu işlemi gerçekleştirin. Teşekkürler."
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-300">
      
      {/* Visual background ambient glow elements */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-sky-500/5 rounded-full blur-[120px] pointer-events-none -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-cyan-700/5 rounded-full blur-[140px] pointer-events-none translate-y-1/3"></div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 flex flex-col min-h-screen relative z-10">
        
        {/* Navigation / Header */}
        <header className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-800/80 pb-6 mb-8 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-600 to-sky-500 text-slate-950 shadow-lg shadow-cyan-500/10">
              <Sparkles className="w-6 h-6 animate-pulse" id="brand-sparkle" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                Ses Klonlama <span className="text-cyan-400">&amp; Metin Okuma Laboratuvarı</span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Gelişmiş Yapay Zeka Ses Sentezleme ve Akustik Analiz Platformu
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-xl text-xs font-mono text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
            <span>GEMINI CORE: ACTIVE</span>
          </div>
        </header>

        {/* Outer Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start flex-1">
          
          {/* LEFT PANEL: Voice Profiles Registry (4 Cols) */}
          <section className="lg:col-span-4 flex flex-col gap-6 h-full">
            <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md flex flex-col flex-1 h-full min-h-[450px]">
              
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800/60">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <h2 className="font-semibold text-sm tracking-wide text-slate-200">SES KÜTÜPHANESİ</h2>
                </div>
                <span className="text-[10px] font-mono bg-cyan-950/40 border border-cyan-800/50 text-cyan-400 px-2 py-0.5 rounded-sm">
                  {voices.length} Profil
                </span>
              </div>

              {/* Profiles scrolling zone */}
              <div className="space-y-2.5 overflow-y-auto pr-1 max-h-[360px] lg:max-h-[500px] flex-1">
                {voices.map((voice) => {
                  const isSelected = selectedVoice?.id === voice.id;
                  return (
                    <div
                      key={voice.id}
                      id={`voice-card-${voice.id}`}
                      onClick={() => {
                        setSelectedVoice(voice);
                        setSynthesisError(null);
                        setSynthesizedAudioUrl(null);
                        setIsAudioPlaying(false);
                      }}
                      className={`group relative p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-300 flex items-center justify-between overflow-hidden ${
                        isSelected
                          ? "bg-slate-800/50 border-cyan-500/80 shadow-md shadow-cyan-500/5"
                          : "bg-slate-950/40 border-slate-900 hover:border-slate-800 hover:bg-slate-900/30"
                      }`}
                    >
                      {/* Left glowing border on selected */}
                      {isSelected && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-400 rounded-l-md" />
                      )}

                      <div className="flex items-center gap-3">
                        {/* Avatar generator */}
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold relative overflow-hidden ${
                          voice.isCustom 
                            ? "bg-gradient-to-tr from-rose-600 to-pink-500 text-white" 
                            : "bg-gradient-to-tr from-slate-900 to-slate-800 text-cyan-400 border border-slate-800"
                        }`}>
                          {voice.isCustom ? (
                            <Mic className="w-4 h-4 animate-pulse text-white" />
                          ) : (
                            <User className="w-4 h-4 text-slate-300" />
                          )}
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-950" />
                        </div>

                        <div>
                          <div className="font-medium text-xs text-white group-hover:text-cyan-400 transition-colors flex items-center gap-1.5">
                            {voice.profileName}
                            {voice.isCustom && (
                              <span className="text-[9px] bg-rose-500/10 text-rose-400 px-1 rounded border border-rose-500/20 font-sans uppercase font-xs scale-90">
                                Klon
                              </span>
                            )}
                          </div>
                          
                          <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                            {voice.tone} • <span className="font-mono">{voice.matchedVoice}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Perfect Match label or percentage */}
                        <span className="text-[10px] font-mono text-slate-500 pr-1 group-hover:text-cyan-400 transition-colors">
                          %{Math.round(voice.confidenceScore * 100)}
                        </span>
                        
                        {/* Delete custom profiles */}
                        {voice.isCustom && (
                          <button
                            onClick={(e) => handleDeleteVoice(voice.id, e)}
                            className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 transition-colors"
                            title="Profilli sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Instructional Note */}
              <div className="mt-5 p-3.5 rounded-xl bg-cyan-950/10 border border-cyan-900/30 text-[11px] text-cyan-200">
                <div className="flex gap-2">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div>
                    <p className="font-medium mb-1">Model Eşleştirme Teknolojisi</p>
                    <p className="text-slate-400 leading-relaxed">
                      Sisteme konuşmanızın kaydını gönderdiğinizde, yapay zeka tonlama modelinizi çıkarır ve sesinizi zengin tını kütüphanesine sahip konuşma motoruyla harmanlar.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* RIGHT PANELS WORKSPACE (8 Cols) */}
          <main className="lg:col-span-8 flex flex-col gap-6">
            
            {/* RECORD & ANALYZE STATION */}
            <section className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-800/60">
                <div className="p-1 rounded bg-rose-500/10 text-rose-400">
                  <Mic className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm tracking-wide text-slate-200">SES KAYIT VE ANALİZ MERKEZİ</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                
                {/* Script card instructions */}
                <div className="md:col-span-7 flex flex-col justify-between bg-slate-950/60 p-4 rounded-xl border border-slate-800/50 min-h-[160px]">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-mono text-rose-400 uppercase tracking-widest">Kayıt Okuma Betiği</span>
                      <button 
                        onClick={loadVerificationText}
                        className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1 font-mono hover:text-cyan-300"
                        title="Metne ata"
                      >
                        Senteze Kopyala
                      </button>
                    </div>
                    <blockquote className="text-xs text-slate-300 italic leading-relaxed border-l-2 border-slate-700 pl-3">
                      "Merhaba. Bugün 20 Mayıs 2020, Çarşamba, 14:58. Bu kaydı, sesimin klonlanması için veriyorum. Bu işlemi gerçekleştirin. Teşekkürler."
                    </blockquote>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500 font-mono mt-3 border-t border-slate-900 pt-2">
                    <span className="flex items-center gap-1">⏱️ Süre: ~10-15sn</span>
                    <span className="flex items-center gap-1">🎙️ Mesafe: 15 cm</span>
                    <span className="flex items-center gap-1">🤫 Arka Plan: Sessiz</span>
                  </div>
                </div>

                {/* Micro record buttons */}
                <div className="md:col-span-5 flex flex-col justify-between bg-slate-950/30 p-4 rounded-xl border border-slate-850/40 h-full">
                  
                  {/* Scope Visualizer */}
                  <AudioVisualizer isRecording={isRecording} isPlaying={false} color="#f43f5e" />

                  <div className="flex gap-2.5 mt-4">
                    {/* Record button toggler */}
                    {!isRecording ? (
                      <button
                        onClick={startRecording}
                        className="flex-1 bg-rose-600 hover:bg-rose-500 active:scale-95 text-xs text-white px-2 py-2.5 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-600/10"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        Kaydet
                      </button>
                    ) : (
                      <button
                        onClick={stopRecording}
                        className="flex-1 bg-slate-100 hover:bg-white text-slate-950 active:scale-95 text-xs px-2 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Square className="w-3.5 h-3.5 text-rose-600 fill-rose-600 animate-pulse" />
                        Durdur
                      </button>
                    )}

                    {/* Hidden manual selector */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />

                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-300 hover:text-white px-3 py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center"
                      title="Ses Dosyası Yükle"
                    >
                      <UploadCloud className="w-4 h-4" />
                    </button>
                  </div>

                </div>

              </div>

              {/* Error inside record component if any */}
              {recordingError && (
                <div className="mt-3 p-3 bg-rose-950/20 border border-rose-900/40 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{recordingError}</span>
                </div>
              )}

              {/* Post Record Player & Submit action */}
              <AnimatePresence>
                {recordingUrl && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    className="mt-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="p-2 bg-rose-500/20 rounded-lg text-rose-400">
                        <FileAudio className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-medium text-slate-200">Ses Klonlamaya Hazır!</div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {recordingBlob ? `${(recordingBlob.size / 1024).toFixed(1)} KB` : ""} • Hazırlandı
                        </div>
                      </div>
                      
                      {/* Playback of user audio */}
                      <audio src={recordingUrl} controls className="h-7 w-44 scale-90 sm:scale-100 opacity-80" />
                    </div>

                    <button
                      onClick={handleAnalyzeVoice}
                      disabled={isAnalyzing}
                      className="w-full sm:w-auto bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 active:scale-95 disabled:opacity-50 text-slate-950 px-5 py-2.5 rounded-lg font-semibold text-xs tracking-wide flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-500/10"
                    >
                      {isAnalyzing ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Ses Analiz Ediliyor...
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />
                          Sesimi Klonla &amp; Ekle
                        </>
                      )}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Status Success Animation for Cloning */}
              <AnimatePresence>
                {successCloning && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="mt-4 p-4 border border-emerald-500/30 bg-emerald-950/20 rounded-xl"
                  >
                    <div className="flex gap-3">
                      <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="text-left flex-1">
                        <h4 className="text-sm font-semibold text-white">Ses Klonlama İşlemi Tamamlandı!</h4>
                        <p className="text-xs text-slate-300 mt-1">
                          Ses dalganız akustik motorda analiz edilerek yeni bir yapay zeka profili olarak tanımlandı. Analiz sonuçları aşağıdaki <strong>Ses Haritası</strong> paneline yansıtılmıştır.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Analysis errors if backend fails */}
              {analysisError && (
                <div className="mt-4 p-4 border border-rose-500/30 bg-rose-950/20 rounded-xl">
                  <div className="flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                    <div className="text-left flex-1">
                      <h4 className="text-sm font-semibold text-rose-300">Akustik Analiz Hatası</h4>
                      <p className="text-xs text-slate-400 mt-1">{analysisError}</p>
                      <div className="text-[10px] bg-slate-950/60 p-2 border border-slate-900 rounded-lg font-mono text-slate-400 mt-2">
                        💡 <strong>Çözüm:</strong> GEMINI_API_KEY anahtarınız eksik veya geçersiz olabilir. Lütfen platform ekranının sağ üst köşesindeki <strong>Secrets</strong> panelinden geçerli bir API anahtarı girin.
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </section>

            {/* SELECTION VOICE DETAIL MAP (Bento details cards) */}
            <AnimatePresence mode="wait">
              {selectedVoice && (
                <motion.section
                  key={selectedVoice.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md text-left"
                >
                  
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800/60 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-cyan-400" />
                      <h3 className="font-semibold text-sm tracking-wide text-slate-300 uppercase">AKUSTİK SES HARİTASI</h3>
                    </div>
                    {/* Confidence rate */}
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-450 border border-slate-850 px-2.5 py-1 rounded bg-slate-950/40">
                      <span>Benzerlik Katsayısı:</span>
                      <span className="text-emerald-400 font-bold">%{Math.round(selectedVoice.confidenceScore * 100)} Match</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-4">
                    
                    {/* Parameter 1: Tone */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Tını ve Karakter</span>
                      <span className="text-xs font-semibold text-slate-200 mt-2 line-clamp-1">{selectedVoice.tone}</span>
                    </div>

                    {/* Parameter 2: Pitch */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Ses Yüksekliği</span>
                      <span className="text-xs font-semibold text-slate-200 mt-2 line-clamp-1">{selectedVoice.pitch}</span>
                    </div>

                    {/* Parameter 3: Speed */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Ortalama Tempo</span>
                      <span className="text-xs font-semibold text-slate-200 mt-2 line-clamp-1">{selectedVoice.speed}</span>
                    </div>

                    {/* Parameter 4: Resonance */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Akustik Rezonans</span>
                      <span className="text-xs font-semibold text-slate-200 mt-2 line-clamp-1">{selectedVoice.resonance}</span>
                    </div>

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    
                    {/* Dynamic matching model */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Sentez Çekirdeği</span>
                        <div className="text-sm font-bold text-cyan-400 mt-2 flex items-center gap-1.5 font-mono">
                          <Cpu className="w-4 h-4 text-cyan-500 animate-spin" style={{ animationDuration: "6s" }} />
                          {selectedVoice.matchedVoice}
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-450 mt-1 italic">Gemini TTS Prebuilt model eşleştirmesi.</p>
                    </div>

                    {/* Sub-features */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Aksan &amp; Yaş İmzası</span>
                        <div className="text-xs font-semibold text-slate-200 mt-2">{selectedVoice.accent}</div>
                      </div>
                      <p className="text-[10px] text-slate-450 mt-1 italic">{selectedVoice.ageGender}</p>
                    </div>

                    {/* Emotional Profile */}
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/50 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Hakim Duygudurumu</span>
                        <div className="text-xs font-semibold text-slate-200 mt-2 flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-amber-500" />
                          {selectedVoice.emotion}
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-450 mt-1 italic">Konuşurken yansıtılan ana mod.</p>
                    </div>

                  </div>

                  {/* Deep insights card */}
                  <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-slate-950 to-slate-900 border border-slate-800">
                    <div className="flex items-start gap-2.5">
                      <Award className="w-4.5 h-4.5 text-cyan-400 mt-0.5 shrink-0" />
                      <div>
                        <h4 className="text-xs font-mono text-cyan-400 uppercase tracking-wide">SES MÜHENDİSLİĞİ RAPORU</h4>
                        <p className="text-xs leading-relaxed text-slate-300 mt-1">{selectedVoice.insights}</p>
                      </div>
                    </div>
                  </div>

                </motion.section>
              )}
            </AnimatePresence>

            {/* SYNTHESIS WORKSHOP FORGE */}
            <section className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl backdrop-blur-md">
              
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-800/60">
                <div className="p-1 rounded bg-cyan-500/10 text-cyan-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm tracking-wide text-slate-200">METİN OKUMA VE SESE DÖNÜŞTÜRÜCÜ (TTS)</h3>
              </div>

              {/* Text Area */}
              <div className="mb-4">
                <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1.5 text-left">SENTEZLENECEK METİN</label>
                <textarea
                  value={synthesisInput}
                  onChange={(e) => setSynthesisInput(e.target.value)}
                  maxLength={1000}
                  rows={4}
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/20 leading-relaxed resize-none"
                  placeholder="Seçilen profilin okumasını istediğiniz Türkçe ya da İngilizce yazıyı buraya girin..."
                />
                
                <div className="flex justify-between items-center mt-1 text-[10px] font-mono text-slate-500 uppercase">
                  <span>1000 karakterlik koruma sınırı</span>
                  <span>{synthesisInput.length} / 1000 Harf</span>
                </div>
              </div>

              {/* Phrase presets */}
              <div className="mb-4 text-left">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mb-1.5">Hızlı Kelime Şablonları</span>
                <div className="flex flex-wrap gap-2">
                  {presetPhrases.map((phrase, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSynthesisInput(phrase)}
                      className="text-[10px] bg-slate-950 hover:bg-slate-900 border border-slate-800/70 hover:border-slate-700 text-slate-400 hover:text-slate-200 px-2.5 py-1.5 rounded-lg transition-colors truncate max-w-[240px]"
                      title={phrase}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced TTS Parameters sliders & selectors */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-left border-t border-slate-900 pt-4 mb-5">
                
                {/* Speed selector */}
                <div className="md:col-span-4">
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1.5">Konuşma Temposu</label>
                  <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800/80">
                    {[
                      { key: "slow", label: "Ağır" },
                      { key: "moderate", label: "Normal" },
                      { key: "fast", label: "Hızlı" }
                    ].map((item) => (
                      <button
                        key={item.key}
                        onClick={() => setSelectedSpeed(item.key)}
                        className={`py-1.5 text-center text-[11px] font-medium rounded transition-all ${
                          selectedSpeed === item.key
                            ? "bg-cyan-500 text-slate-950 shadow"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Emotion prompt preset */}
                <div className="md:col-span-4">
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1.5">Duygu Tonu</label>
                  <select
                    value={selectedEmotion}
                    onChange={(e) => setSelectedEmotion(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="sıcak ve samimi">Sıcak &amp; Samimi (Default)</option>
                    <option value="ciddi ve net haber spikeri">Haber Spikeri (Ciddi)</option>
                    <option value="heyecanlı, enerjik ve mutlu">Dinamik &amp; Heyecanlı</option>
                    <option value="fısıltılı, çok sakin ve derin">Fısıltılı (Yarı Fısıltı)</option>
                    <option value="tarihi, teatral ve epik bir tonda">Destansı (Vatansever)</option>
                    <option value="duygusal ve dramatik">Dramatik (Derin Şiirsel)</option>
                  </select>
                </div>

                {/* Extra prompt for style shaping */}
                <div className="md:col-span-4">
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1.5">Ekstra Stil Tarifi (Opsiyonel)</label>
                  <input
                    type="text"
                    value={customStylePrompt}
                    onChange={(e) => setCustomStylePrompt(e.target.value)}
                    placeholder="Örn: 'kelime aralarında durakla' ya da 'biraz neşeli'"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                  />
                </div>

              </div>

              {/* Execute / Sentezle Button triggers action */}
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <button
                  onClick={handleSynthesizeText}
                  disabled={isSynthesizing || !selectedVoice}
                  className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed text-slate-950 px-6 py-3 rounded-xl font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-emerald-500/10 active:scale-98"
                >
                  {isSynthesizing ? (
                    <>
                      <Cpu className="w-4 h-4 animate-spin text-slate-950" />
                      Sentez Motoru Çalışıyor...
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-slate-950" />
                      Yazıyı Sese Sentezle
                    </>
                  )}
                </button>

                {selectedVoice && (
                  <p className="text-[10px] font-mono text-slate-450 text-left sm:text-right flex-1 select-none">
                    İmza: <span className="text-slate-300">{selectedVoice.profileName}</span> matrisine eklemlenen sentez yönergeleri ile konuşma taslağı oluşturulur.
                  </p>
                )}
              </div>

              {/* Synthesis errors block if any */}
              {synthesisError && (
                <div className="mt-4 p-4 border border-rose-500/30 bg-rose-950/20 rounded-xl">
                  <div className="flex gap-3 text-left">
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-rose-300">Ses Sentezleme Hatası</h4>
                      <p className="text-xs text-slate-400 mt-1">{synthesisError}</p>
                      <div className="text-[10px] bg-slate-950/60 p-2 border border-slate-900 rounded-lg font-mono text-slate-400 mt-2">
                        💡 <strong>İpucu:</strong> API anahtarının (GEMINI_API_KEY) geçerli olduğundan ve TTS modülünün aktif olduğundan emin olun. Bu anahtarı <strong>Settings &rarr; Secrets</strong> üzerinden giriniz.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* CUSTOM HQ PLAYBACK PLAYER CONTAINER */}
              <AnimatePresence>
                {synthesizedAudioUrl && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98, y: -15 }}
                    className="mt-6 p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 backdrop-blur-md flex flex-col gap-3"
                  >
                    
                    {/* Visualizer active during play */}
                    <AudioVisualizer isRecording={false} isPlaying={isAudioPlaying} color="#22c55e" speedMultiplier={1.2} />

                    <div className="flex items-center justify-between gap-4 mt-1">
                      
                      {/* Left Side: Buttons and times */}
                      <div className="flex items-center gap-3">
                        
                        {/* Play/Pause Button */}
                        <button
                          onClick={togglePlayPlayback}
                          className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center transition-colors active:scale-90"
                        >
                          {isAudioPlaying ? (
                            <Pause className="w-5 h-5 fill-slate-950" />
                          ) : (
                            <Play className="w-5 h-5 fill-slate-950 ml-0.5" />
                          )}
                        </button>

                        <div className="text-left">
                          <span className="text-xs font-semibold text-slate-200">Sentezlenen Ses Çıktısı</span>
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            {formatTime(audioCurrentTime)} / {formatTime(audioDuration)} • 24.0 kHz WAV
                          </div>
                        </div>

                      </div>

                      {/* Right side: volume control + download button */}
                      <div className="flex items-center gap-3">
                        
                        {/* Download button */}
                        <a
                          href={synthesizedAudioUrl}
                          download={`cloned_speech_${selectedVoice?.id || 'tts'}.wav`}
                          className="p-2 bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-300 hover:text-white rounded-lg text-xs transition-colors flex items-center gap-1.5 font-mono"
                          title="WAV Ses Dosyasını İndir"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">İNDİR</span>
                        </a>

                      </div>

                    </div>

                    {/* Timeline progress bar */}
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="range"
                        min={0}
                        max={isNaN(audioDuration) ? 100 : audioDuration}
                        step={0.1}
                        value={audioCurrentTime}
                        onChange={handleTimelineChange}
                        className="w-full accent-emerald-500 h-1.5 rounded bg-slate-800/80 cursor-pointer"
                      />
                    </div>

                    {/* Hidden Native Audio Block */}
                    <audio
                      ref={audioPlayerRef}
                      src={synthesizedAudioUrl}
                      className="hidden"
                    />

                  </motion.div>
                )}
              </AnimatePresence>

            </section>

          </main>

        </div>

        {/* Dynamic footer */}
        <footer className="mt-12 text-center text-[11px] font-mono text-slate-600 border-t border-slate-900/80 pt-6">
          <p>© 2026 Ses Klonlama Laboratuvarı. Powered by Google Gemini 3.5 &amp; 3.1 Flash Neural Engines.</p>
        </footer>

      </div>
    </div>
  );
}

