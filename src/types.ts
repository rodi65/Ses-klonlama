export interface VoiceProfile {
  id: string;
  profileName: string;
  tone: string;
  pitch: string;
  speed: string;
  resonance: string;
  emotion: string;
  ageGender: string;
  accent: string;
  matchedVoice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  insights: string;
  confidenceScore: number;
  isCustom?: boolean;
  avatarSeed?: number;
}

export interface SynthesisRequest {
  text: string;
  matchedVoice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  tone?: string;
  speed?: string;
  emotion?: string;
  customStylePrompt?: string;
}

export interface SynthesisResponse {
  audio: string;
  matchedVoice: string;
  sampleRate: number;
}
