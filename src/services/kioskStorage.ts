import { DEFAULT_PROCEDURES } from '../data/defaultProcedures';
import type { KioskConfig } from '../types';

const STORAGE_KEY = 'hcc_ai_kiosk_config_v1';

export const DEFAULT_KIOSK_CONFIG: KioskConfig = {
  unitName: 'TRỢ LÝ HÀNH CHÍNH CÔNG AI',
  locality: 'Tổ dân phố Quảng Giao — Phường Sầm Sơn',
  address: 'Bộ phận Tiếp nhận & Trả kết quả / Nhà văn hóa Tổ dân phố',
  officeHours: 'Thứ 2 – Thứ 6: Sáng 7h30–11h30 | Chiều 13h30–17h00',
  supportPhone: '0899661982 - 0912083018',
  assistantName: 'Trợ lý Hành chính công AI',
  voiceName: 'Aoede',
  appMode: 'assistant',
  foreignLang: 'auto',

  mcMode: 'off',
  mcPortraitUrl: '',
  idleVideoUrl: '',
  speakingVideoUrl: '',
  simliApiKey: '',
  simliFaceId: '',

  noiseMode: 'smart_focus',
  cameraVisionEnabled: false,
  cameraFocusGateEnabled: true,

  aiProvider: 'gemini',
  geminiApiKey: '',
  openaiApiKey: '',
  openaiModel: 'gpt-4o-realtime-preview',
  openaiVoice: 'coral',
  adminPin: '1234',

  procedures: DEFAULT_PROCEDURES,
  extraKnowledge: 'Liên hệ hỗ trợ trực tiếp: Kim Tuyến — 0899661982 / 0912083018.',
};

export function loadKioskConfig(): KioskConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KIOSK_CONFIG };
    const parsed = JSON.parse(raw) as Partial<KioskConfig>;
    return {
      ...DEFAULT_KIOSK_CONFIG,
      ...parsed,
      procedures: Array.isArray(parsed.procedures) && parsed.procedures.length > 0
        ? parsed.procedures
        : DEFAULT_PROCEDURES,
    };
  } catch {
    return { ...DEFAULT_KIOSK_CONFIG };
  }
}

export function saveKioskConfig(cfg: KioskConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore quota error
  }
}
