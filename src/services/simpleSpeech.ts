// Đọc to tiếng Việt bằng giọng có sẵn của trình duyệt / điện thoại (0đ, chạy được cả khi chưa kết nối AI!)

let currentSpeaking = false;

export function speakVietnamese(text: string, onEnd?: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const clean = String(text || '').trim();
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'vi-VN';
    utter.rate = 0.92; // Hơi chậm một chút cho người lớn tuổi dễ nghe
    utter.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => /vi[-_]?VN/i.test(v.lang)) || voices.find((v) => /vietnamese|tiếng việt/i.test(v.name));
    if (viVoice) utter.voice = viVoice;

    currentSpeaking = true;
    utter.onend = () => {
      currentSpeaking = false;
      onEnd?.();
    };
    utter.onerror = () => {
      currentSpeaking = false;
      onEnd?.();
    };
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    currentSpeaking = false;
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
  currentSpeaking = false;
}

export function isBrowserSpeaking(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return currentSpeaking || window.speechSynthesis.speaking;
}
