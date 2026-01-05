
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { pcmToAudioBuffer, b64ToUint8Array, arrayBufferToBase64, float32ToPCM16 } from "../utils/audioUtils";

interface LiveClientCallbacks {
  onOpen: () => void;
  onClose: () => void;
  onAudioData: (visualizerData: number) => void;
  onError: (error: Error) => void;
}

export class LiveClient {
  private ai: GoogleGenAI | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private sessionPromise: Promise<any> | null = null;
  private sources = new Set<AudioBufferSourceNode>();
  private active = false;
  private callbacks: LiveClientCallbacks;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private inputSource: MediaStreamAudioSourceNode | null = null;

  constructor(callbacks: LiveClientCallbacks) {
    this.callbacks = callbacks;
  }

  async connect() {
    this.active = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Cihaz desteği yok.");
      
      // OPTIMIZATION: Request audio with specific constraints to help browser prioritize processing
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000
        } 
      });

      // OPTIMIZATION: Use 'interactive' latency hint for the fastest possible audio processing
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ 
        sampleRate: 16000,
        latencyHint: 'interactive'
      });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ 
        sampleRate: 24000,
        latencyHint: 'interactive'
      });
      
      this.nextStartTime = 0;

      this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      this.sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => { 
            this.callbacks.onOpen(); 
            this.startAudioInput(); 
          },
          onmessage: (msg) => this.handleMessage(msg),
          onclose: () => { 
            this.active = false; 
            this.callbacks.onClose(); 
          },
          onerror: (err) => { 
            console.error("Live API Error:", err);
            this.callbacks.onError(new Error("Bağlantı kesildi.")); 
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { 
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } 
          },
          thinkingConfig: { thinkingBudget: 0 },
          systemInstruction: "Sen Arda Asistan'sın. DÜNYANIN EN HIZLI YAPAY ZEKASISIN. Sesli sohbette olduğun için cevapların çok kısa, net ve dahi seviyesinde olsun. Kullanıcıyı bekletme, hemen konuya gir. Türkçe konuş.",
        },
      });
    } catch (e) { 
      this.active = false; 
      this.callbacks.onError(e as Error); 
    }
  }

  private startAudioInput() {
    if (!this.inputAudioContext || !this.stream) return;
    try {
        this.inputSource = this.inputAudioContext.createMediaStreamSource(this.stream);
        
        // OPTIMIZATION: Reduced buffer size to 1024 for lower input latency. 
        // 512 is even faster but might cause crackling on some devices.
        this.processor = this.inputAudioContext.createScriptProcessor(1024, 1, 1);
        
        this.processor.onaudioprocess = (e) => {
          if (!this.active) return;
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = float32ToPCM16(inputData);
          const base64Data = arrayBufferToBase64(pcm16.buffer);
          
          this.sessionPromise?.then(session => {
            session.sendRealtimeInput({ 
              media: { mimeType: 'audio/pcm;rate=16000', data: base64Data } 
            });
          });
        };
        
        this.inputSource.connect(this.processor);
        this.processor.connect(this.inputAudioContext.destination);
    } catch (e) { 
      this.disconnect(); 
    }
  }

  private async handleMessage(message: LiveServerMessage) {
    if (!this.active || !this.outputAudioContext) return;
    
    const serverContent = message.serverContent;
    if (serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
      const base64Audio = serverContent.modelTurn.parts[0].inlineData.data;
      
      // Decode audio data immediately
      const audioBuffer = await pcmToAudioBuffer(
        b64ToUint8Array(base64Audio), 
        this.outputAudioContext,
        24000,
        1
      );
      
      // ULTRA-LOW LATENCY SCHEDULING
      // If we fall behind the current time, jump to current time + small buffer
      const currentTime = this.outputAudioContext.currentTime;
      if (this.nextStartTime < currentTime) {
        this.nextStartTime = currentTime + 0.01; // 10ms safety buffer
      }

      const source = this.outputAudioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.outputAudioContext.destination);
      
      source.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;
      this.sources.add(source);
      
      source.onended = () => this.sources.delete(source);
    }
    
    if (serverContent?.interrupted) {
      this.sources.forEach(s => { 
        try { s.stop(); } catch(e){} 
      });
      this.sources.clear();
      this.nextStartTime = 0;
    }
  }

  async disconnect() {
    this.active = false;
    if (this.stream) { 
      this.stream.getTracks().forEach(t => t.stop()); 
      this.stream = null; 
    }
    if (this.processor) this.processor.disconnect();
    if (this.inputSource) this.inputSource.disconnect();
    if (this.inputAudioContext) await this.inputAudioContext.close();
    if (this.outputAudioContext) await this.outputAudioContext.close();
    
    this.sources.forEach(s => { 
      try { s.stop(); } catch (e) {} 
    });
    this.sources.clear();
    this.ai = null;
    this.sessionPromise = null;
  }
}
