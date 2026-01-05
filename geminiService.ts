
import { GoogleGenAI, Part, Modality, Content } from "@google/genai";
import { AppMode, Message, ModelOption, VoiceName } from "../types";

function safeParseDataUrl(dataUrl: any): { mimeType: string; data: string } {
  if (typeof dataUrl !== 'string' || !dataUrl) return { mimeType: 'image/jpeg', data: '' };
  try {
    const match = dataUrl.match(/^data:(.*);base64,(.*)$/);
    if (match && match.length === 3) return { mimeType: match[1], data: match[2] };
  } catch (e) {}
  return { mimeType: 'image/jpeg', data: '' };
}

export async function checkApiKey(): Promise<boolean> {
  // @ts-ignore
  if (typeof window !== 'undefined' && window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
    // @ts-ignore
    return await window.aistudio.hasSelectedApiKey();
  }
  return true; 
}

export async function promptApiKeySelection() {
  // @ts-ignore
  if (typeof window !== 'undefined' && window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
    // @ts-ignore
    await window.aistudio.openSelectKey();
  }
}

export async function sendMessage(
  prompt: string,
  mode: AppMode,
  history: Message[],
  imageAttachments?: string[],
  selectedModel: ModelOption = 'arda-2.5',
  onStreamingUpdate?: (text: string) => void
): Promise<Partial<Message>> {
  
  const activeAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    if (mode === AppMode.IMAGE_GEN) return await generateImage(activeAI, prompt);
    if (mode === AppMode.VIDEO_GEN) return await generateVideo(activeAI, prompt, imageAttachments?.[0]);

    let modelName = 'gemini-3-flash-preview'; 
    let config: any = {
      systemInstruction: `Sen Arda Asistan'sın. Google Search ile en güncel hava durumu, haberler ve bilgilere erişebilirsin.
      Kullanıcıya yardımcı ol, samimi ve dahi seviyesinde bilgi ver. Türkçe konuş.`
    };
    let tools: any[] = [{ googleSearch: {} }];

    if (mode === AppMode.THINKING) {
      config.thinkingConfig = { thinkingBudget: 16384 };
      modelName = 'gemini-3-pro-preview';
    }

    const contents: Content[] = [];
    history.forEach(msg => {
      const msgParts: Part[] = [];
      if (msg.images) {
        msg.images.forEach(img => {
          const { mimeType, data } = safeParseDataUrl(img);
          if (data) msgParts.push({ inlineData: { mimeType, data } });
        });
      }
      if (msg.text && !["Düşünüyorum...", "Hayal ediyorum..."].includes(msg.text)) {
        msgParts.push({ text: msg.text });
      }
      if (msgParts.length > 0) contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: msgParts });
    });

    const currentParts: Part[] = [];
    if (imageAttachments) {
      imageAttachments.forEach(img => {
        const { mimeType, data } = safeParseDataUrl(img);
        if (data) currentParts.push({ inlineData: { mimeType, data } });
      });
    }
    currentParts.push({ text: prompt || "Merhaba" });
    contents.push({ role: 'user', parts: currentParts });

    const result = await activeAI.models.generateContentStream({
      model: modelName,
      contents,
      config: { ...config, tools }
    });

    let fullText = "";
    let groundingUrls: Array<{title: string, uri: string}> = [];

    for await (const chunk of result) {
        if (chunk && chunk.text) {
            fullText += chunk.text;
            if (onStreamingUpdate) onStreamingUpdate(fullText);
        }
        const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (groundingChunks) {
             groundingChunks.filter((c: any) => c.web?.uri).forEach((c: any) => {
               if (!groundingUrls.find(gu => gu.uri === c.web.uri)) groundingUrls.push({ title: c.web.title, uri: c.web.uri });
             });
        }
    }
    return { role: 'model', text: fullText, groundingUrls: groundingUrls.length ? groundingUrls : undefined };
  } catch (error: any) {
    return { role: 'model', text: `Hata: ${error.message}` };
  }
}

export async function streamSpeech(text: string, voice: VoiceName, onAudioChunk: (base64: string) => Promise<void>): Promise<void> {
    const activeAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const cleanText = text.replace(/[#*`_]/g, ' ').substring(0, 4000);
    try {
      const responseStream = await activeAI.models.generateContentStream({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text: cleanText }] }],
          config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }
          },
      });
      for await (const chunk of responseStream) {
          const base64 = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64) await onAudioChunk(base64);
      }
    } catch (e) { throw e; }
}

async function generateImage(aiInstance: GoogleGenAI, prompt: string): Promise<Partial<Message>> {
  try {
    const response = await aiInstance.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: prompt }] },
        config: { 
          imageConfig: { aspectRatio: "1:1", imageSize: "1K" },
          tools: [{googleSearch: {}}] // Görsel üretirken güncel veriye erişim sağlar (örn: bugünkü hava durumu resmi)
        }
    });
    const parts = response.candidates?.[0]?.content?.parts || [];
    const images: string[] = [];
    let responseText = "İstediğin görseli ürettim:";
    for (const part of parts) {
        if (part.inlineData) images.push(`data:image/png;base64,${part.inlineData.data}`);
        else if (part.text) responseText = part.text;
    }
    return { role: 'model', text: responseText, images };
  } catch (e: any) { return { role: 'model', text: `Görsel üretilemedi: ${e.message}` }; }
}

async function generateVideo(aiInstance: GoogleGenAI, prompt: string, imageBase64?: string): Promise<Partial<Message>> {
    try {
        let operation;
        const veoConfig = { numberOfVideos: 1, resolution: '720p' as const, aspectRatio: '16:9' as const };
        if (imageBase64) {
             const { data, mimeType } = safeParseDataUrl(imageBase64);
             operation = await aiInstance.models.generateVideos({ model: 'veo-3.1-fast-generate-preview', prompt: prompt || "Animate", image: { imageBytes: data, mimeType }, config: veoConfig });
        } else {
             operation = await aiInstance.models.generateVideos({ model: 'veo-3.1-fast-generate-preview', prompt: prompt, config: veoConfig });
        }
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await aiInstance.operations.getVideosOperation({ operation });
        }
        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        return { role: 'model', text: "Video hazır:", videoUri: `${downloadLink}&key=${process.env.API_KEY}` };
    } catch (e: any) { return { role: 'model', text: `Video hatası: ${e.message}` }; }
}
