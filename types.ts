
export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
  isAiGenerated?: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  images?: string[];
  videoUri?: string;
  isThinking?: boolean;
  groundingUrls?: Array<{ title: string; uri: string }>;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: Date;
}

export enum AppMode {
  CHAT = 'chat',
  THINKING = 'thinking',
  IMAGE_GEN = 'image_gen',
  VIDEO_GEN = 'video_gen',
}

export type ModelOption = 'arda-2.5';

export type VoiceName = 'Fenrir' | 'Puck' | 'Charon' | 'Kore' | 'Zephyr';

export interface Theme {
  id: string;
  name: string;
  appBg: string;
  chatBg: string;
  textColor: string;
  botBubbleBg: string;
  botBubbleText: string;
  userBubbleBg: string;
  userBubbleText: string;
  borderColor: string;
}
