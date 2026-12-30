export type AppMode = 'assistant' | 'interpreter';
export type AiProvider = 'gemini' | 'openai';
export type OpenAiVoiceName = 'coral' | 'alloy' | 'ash' | 'ballad' | 'echo' | 'sage' | 'shimmer' | 'verse';
export type McDisplayMode = 'off' | 'simli_hd' | 'dual_video' | 'image';
export type NoiseFilterMode = 'smart_focus' | 'push_to_talk' | 'open_mic';

export type SupportedLanguageCode = 'auto' | 'vi' | 'en' | 'zh' | 'ko' | 'ja' | 'fr' | 'th' | 'ru';

export interface LanguageOption {
  code: SupportedLanguageCode;
  label: string;
  nativeName: string;
  flag: string;
}

export interface ProcedureItem {
  id: string;
  code: string;
  title: string;
  category: 'cccd' | 'hotich' | 'cutru' | 'chungthuc' | 'datdai' | 'baohiem' | 'khac';
  shortDesc: string;
  counter: string;
  location: string;
  fee: string;
  processingTime: string;
  documents: string[];
  steps: string[];
  onlineUrl: string;
  keywords: string[];
}

export interface KioskConfig {
  unitName: string;
  locality: string;
  address: string;
  officeHours: string;
  supportPhone: string;
  assistantName: string;
  voiceName: 'Aoede' | 'Puck' | 'Charon' | 'Kore';
  appMode: AppMode;
  foreignLang: Exclude<SupportedLanguageCode, 'vi'>;

  // MC Ảo tùy chọn (off = dùng quả cầu giọng nói siêu nhanh 0đ)
  mcMode: McDisplayMode;
  mcPortraitUrl: string;
  idleVideoUrl: string;
  speakingVideoUrl: string;
  simliApiKey: string;
  simliFaceId: string;

  // Camera & lọc tạp âm
  noiseMode: NoiseFilterMode;
  cameraVisionEnabled: boolean;
  cameraFocusGateEnabled: boolean;
  micDeviceId?: string;

  // Khóa AI & quản trị (hỗ trợ cả Gemini Live lẫn ChatGPT Realtime OpenAI!)
  aiProvider: AiProvider;
  geminiApiKey: string;
  openaiApiKey: string;
  openaiModel: string;
  openaiVoice: OpenAiVoiceName;
  adminPin: string;

  // Kho thủ tục địa phương (có thể thêm/sửa/xóa)
  procedures: ProcedureItem[];
  extraKnowledge: string;
}

export interface ServerConfigStatus {
  hasSimli: boolean;
  hasDefaultFaceId: boolean;
  hasOpenAi?: boolean;
  requiresPin: boolean;
}

export interface TranscriptTurn {
  id: string;
  role: 'citizen' | 'assistant';
  text: string;
  timestamp: number;
}
