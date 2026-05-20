import { VoiceProfile } from "../types";

export const defaultVoices: VoiceProfile[] = [
  {
    id: "ataturk-sim",
    profileName: "Mustafa Kemal Atatürk (Simüle)",
    tone: "Vakur, gür, anlatıcı ve asil",
    pitch: "Pes / Tok (Low)",
    speed: "Ölçülü ve Temkinli",
    resonance: "Göğüs Rezonansı (Chest)",
    emotion: "Kararlı ve Cesaret Verici",
    ageGender: "Orta Yaş Erkek Signature",
    accent: "Klasik Cumhuriyet İstanbul Türkçesi",
    matchedVoice: "Charon",
    insights: "Tarihi radyo ses kayıtları ve meclis hitabetlerinden esinlenilerek modellenmiş vakur ses profili. Tane tane konuşan yapısı, kelime aralarındaki vurgulu nefes payları ve asil tonlamasıyla yüksek inandırıcılık sağlar.",
    confidenceScore: 0.94,
    avatarSeed: 1
  },
  {
    id: "ai-assistant",
    profileName: "Yapay Zeka Ses Asistanı",
    tone: "Berrak, pürüzsüz ve melodik",
    pitch: "Orta-Tiz (Medium-High)",
    speed: "Anlaşılır, Akıcı ve Net",
    resonance: "Dengeli Kafatası (Cranial)",
    emotion: "Güleryüzlü, Kibar ve Bilgilendirici",
    ageGender: "Genç Kadın Signature",
    accent: "Standart Canlı TRT Telaffuzu",
    matchedVoice: "Kore",
    insights: "Robotiklikten uzak, son derece pürüzsüz ve melodik dijital rehber tonu. Günlük asistan komutları, navigasyon yönlendirmeleri ve bilgi aktarımları için ideal kelime geçişlerine sahiptir.",
    confidenceScore: 0.98,
    avatarSeed: 2
  },
  {
    id: "podcast-guy",
    profileName: "Genç Podcast Yayıncısı",
    tone: "Samimi, dinamik ve parlak",
    pitch: "Orta (Medium)",
    speed: "Hızlı, Akıcı ve Dinamik",
    resonance: "Ağız-Boğaz Boşluğu (Oral)",
    emotion: "Heyecanlı, Meraklı ve Keyifli",
    ageGender: "Genç Erkek Signature",
    accent: "Doğal Günlük Konuşma Türkçesi",
    matchedVoice: "Puck",
    insights: "Sıcak bir arkadaş sohbeti hissi veren, dinamik, nefes vurguları yüksek ve heyecanlı podcast sunucu profili. Dinleyicilerle hızlı bağ kuran enerjik ve modern bir konuşma akışı vardır.",
    confidenceScore: 0.91,
    avatarSeed: 3
  },
  {
    id: "storyteller-granny",
    profileName: "Masalcı Nine (Hikaye Anlatıcı)",
    tone: "Şefkatli, yumuşak, buğulu ve sakin",
    pitch: "Pes-Orta (Low-Medium)",
    speed: "Sakin, Yavaş ve Melodik",
    resonance: "Göğüs-Gırtlak (Throat)",
    emotion: "Huzurlu, Koruyucu ve Nostaljik",
    ageGender: "Yaşlı Kadın Signature",
    accent: "Sıcak Anadolu Esintili İstanbul Türkçesi",
    matchedVoice: "Zephyr",
    insights: "Kitap okuma, çocuk masalları ve uyku seansları için mükemmel yumuşaklıkta, fısıltıya yakın sakin ve pürüzsüz anlatıcı tonu. Dinleyen kişide derin bir huzur ve sükunet algısı yaratır.",
    confidenceScore: 0.89,
    avatarSeed: 4
  },
  {
    id: "visionary-ceo",
    profileName: "Karizmatik Yönetici (CEO)",
    tone: "Karizmatik, gövdeli ve kendinden emin",
    pitch: "Pes / Tok (Low)",
    speed: "Profesyonel ve İkna Edici",
    resonance: "Göğüs Rezonansı (Chest)",
    emotion: "Vizyoner, Lider ve Profesyonel",
    ageGender: "Yetişkin Erkek Signature",
    accent: "Kurumsal İstanbul Türkçesi",
    matchedVoice: "Fenrir",
    insights: "Karar alıcı liderliği yansıtan, gövdeli ve gür bir erkek sesi. Kurumsal sunumlar, motivasyonel seslendirmeler, lansmanlar ve kurumsal belgelerin sesli okunmasında yüksek inandırıcılık sağlar.",
    confidenceScore: 0.95,
    avatarSeed: 5
  }
];
