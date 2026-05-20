import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Modality, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable large body handling for audio uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

let aiInstance: GoogleGenAI | null = null;

// Lazy initialization of Gemini SDK
function getGemini(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined in environment secrets. Please configure it in Settings > Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Helper to wrap raw 16-bit 24000Hz mono PCM into a playable 44-byte WAV container
function wrapPcmInWav(pcmBuffer: Buffer, sampleRate: number = 24000): Buffer {
  const byteLength = pcmBuffer.length;
  const buffer = Buffer.alloc(44 + byteLength);

  // RIFF identifier
  buffer.write("RIFF", 0);
  // File length
  buffer.writeUInt32LE(36 + byteLength, 4);
  // WAVE identifier
  buffer.write("WAVE", 8);
  // Format chunk identifier
  buffer.write("fmt ", 12);
  // Format chunk length
  buffer.writeUInt32LE(16, 16);
  // Sample format (1 = Raw PCM)
  buffer.writeUInt16LE(1, 20);
  // Channel count (1 = Mono)
  buffer.writeUInt16LE(1, 22);
  // Sample rate
  buffer.writeUInt32LE(sampleRate, 24);
  // Byte rate (sampleRate * blockAlign)
  buffer.writeUInt32LE(sampleRate * 2, 28);
  // Block align (channels * bytes per sample = 1 * 2)
  buffer.writeUInt16LE(2, 32);
  // Bits per sample
  buffer.writeUInt16LE(16, 34);
  // Data chunk identifier
  buffer.write("data", 36);
  // Data chunk length
  buffer.writeUInt32LE(byteLength, 40);

  // Copy PCM data
  pcmBuffer.copy(buffer, 44);

  return buffer;
}

// Endpoint to analyze audio and generate voice profile
app.post("/api/voice/analyze", async (req, res): Promise<any> => {
  try {
    const { audio, mimeType } = req.body;
    if (!audio) {
      return res.status(400).json({ error: "Ses verisi bulunamadı (Audio data is required)." });
    }

    const ai = getGemini();

    const promptMessage = `Analyze this vocal audio recording. Evaluate the speaker's acoustic profile, specifically:
- Tone (e.g., bright, husky, gravelly, velvety, deep, melodic, flat)
- Pitch Category (high, medium-high, medium, medium-low, low)
- Speech Rate / Speed (slow, moderate, fast, dynamic)
- Resonance (nasal, chest, throat, balanced)
- Emotional Quality (warm, energetic, calm, formal, narrative)
- Estimated age and gender signature
- Accent / Region (Turkish standard, regional Turkish, non-native Turkish, English, etc.)
- A matchmaking score for the closest prebuilt voice name among: 'Puck' (bright, energetic), 'Charon' (deep, resonant, calm), 'Kore' (melodic, warm, professional female), 'Fenrir' (gravelly, bold male), 'Zephyr' (smooth, modern whisper/soft). Choose the best matching prebuilt voice.

Return a valid JSON object matching the requested schema. Provide Turkish descriptions for human output where possible.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            data: audio,
            mimeType: mimeType || "audio/webm"
          }
        },
        promptMessage
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "profileName",
            "tone",
            "pitch",
            "speed",
            "resonance",
            "emotion",
            "ageGender",
            "accent",
            "matchedVoice",
            "insights",
            "confidenceScore"
          ],
          properties: {
            profileName: {
              type: Type.STRING,
              description: "A short elegant visual title for this cloned voice profile (e.g. Klonlanmış Kadife Erkek Sesi)"
            },
            tone: {
              type: Type.STRING,
              description: "Descriptive tone profile in Turkish"
            },
            pitch: {
              type: Type.STRING,
              description: "Pitch category in Turkish (e.g. Tiz, Orta, Pes)"
            },
            speed: {
              type: Type.STRING,
              description: "Speech tempo profile in Turkish"
            },
            resonance: {
              type: Type.STRING,
              description: "Resonant chamber definition in Turkish"
            },
            emotion: {
              type: Type.STRING,
              description: "Acoustic emotional mood in Turkish"
            },
            ageGender: {
              type: Type.STRING,
              description: "Inferred age/gender signature in Turkish"
            },
            accent: {
              type: Type.STRING,
              description: "Vocal accent qualities inside Turkish"
            },
            matchedVoice: {
              type: Type.STRING,
              description: "Must be exactly one of: Puck, Charon, Kore, Fenrir, Zephyr"
            },
            insights: {
              type: Type.STRING,
              description: "In-depth acoustic analysis report and cloning details in Turkish (2-3 sentences)"
            },
            confidenceScore: {
              type: Type.NUMBER,
              description: "Cloning success rate confidence (0.0 to 1.0)"
            }
          }
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Gemini produced empty analysis response.");
    }

    const data = JSON.parse(resultText.trim());
    res.json(data);
  } catch (error: any) {
    console.error("Analysis Error:", error);
    res.status(500).json({ error: error.message || "Ses analiz edilirken bir hata oluştu." });
  }
});

// Endpoint to synthesize speech using the cloned profile
app.post("/api/voice/synthesize", async (req, res): Promise<any> => {
  try {
    const { text, matchedVoice, tone, speed, emotion, customStylePrompt } = req.body;
    
    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Yazı alanı boş bırakılamaz (Text is required)." });
    }

    const ai = getGemini();

    const voice = matchedVoice || "Kore";
    
    // Construct a rich phonetic direction description to reshape the voice response
    const emotionalDirection = emotion ? `with a very ${emotion} tone` : "naturally";
    const speedDirection = speed ? `at a ${speed} speaking speed` : "at a normal pace";
    const toneDetail = tone ? `vocalized with a ${tone} characteristic` : "";
    const styleDetail = customStylePrompt ? `${customStylePrompt}.` : "";
    
    // Build instruction prompt for Gemini Flash TTS
    const promptMessage = `Speech direction: Speak clearly in Turkish. ${styleDetail} Speak ${emotionalDirection}, ${speedDirection}. Ensure correct pronunciation and pauses.
    Text to speak is: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: promptMessage }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice }
          }
        }
      }
    });

    const base64Pcm = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Pcm) {
      throw new Error("Model did not return speech audio. Ensure the text input is safe and appropriate.");
    }

    // Convert raw PCM to WAV
    const pcmBuffer = Buffer.from(base64Pcm, "base64");
    
    // Default Gemini TTS is 24000 Hz, Mono, 16bit
    const wavBuffer = wrapPcmInWav(pcmBuffer, 24000);
    const base64Wav = wavBuffer.toString("base64");

    res.json({
      audio: `data:audio/wav;base64,${base64Wav}`,
      matchedVoice: voice,
      sampleRate: 24000
    });
  } catch (error: any) {
    console.error("Synthesis Error:", error);
    res.status(500).json({ error: error.message || "Ses sentezlenirken hata oluştu." });
  }
});

// Bootstrapping Vite dev server or serving static production bundle
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started in ${process.env.NODE_ENV || "development"} mode on http://localhost:${PORT}`);
  });
}

startServer();
