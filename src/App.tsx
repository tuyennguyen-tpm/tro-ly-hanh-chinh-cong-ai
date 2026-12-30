import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  ExternalLink,
  Eye,
  LayoutGrid,
  Languages,
  List,
  Mic,
  MicOff,
  Power,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Tv,
  Volume2,
} from 'lucide-react';
import type { KioskConfig, ProcedureItem, ServerConfigStatus, TranscriptTurn } from './types';
import { loadKioskConfig, saveKioskConfig } from './services/kioskStorage';
import { getVietnamTimeInfo, KioskGeminiLiveClient } from './services/geminiLive';
import { KioskOpenAiRealtimeClient } from './services/openaiRealtime';
import { KioskSimliClient, resampleTo16kInt16 } from './services/simliClient';
import { CitizenPresenceTracker, type PresenceResult } from './services/facePresence';
import { CATEGORY_LABELS, SUPPORTED_LANGUAGES } from './data/defaultProcedures';
import { AssistantStage } from './components/AssistantStage';
import { ProcedureCard } from './components/ProcedureCard';
import { InterpreterPanel } from './components/InterpreterPanel';
import { AdminModal } from './components/AdminModal';

export function App() {
  const [config, setConfig] = useState<KioskConfig>(() => loadKioskConfig());
  const configRef = useRef(config);
  configRef.current = config;

  const [serverStatus, setServerStatus] = useState<ServerConfigStatus>({
    hasSimli: false,
    hasDefaultFaceId: false,
    hasOpenAi: false,
    requiresPin: false,
  });

  const [isLive, setIsLive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [micDevices, setMicDevices] = useState<MediaDeviceInfo[]>([]);
  const [pttHolding, setPttHolding] = useState(false);

  const [liveSubtitle, setLiveSubtitle] = useState('');
  const [userSubtitle, setUserSubtitle] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [textInput, setTextInput] = useState('');

  const [activeProcedure, setActiveProcedure] = useState<ProcedureItem | null>(null);
  const activeProcedureRef = useRef<ProcedureItem | null>(null);
  activeProcedureRef.current = activeProcedure;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const currentStepIndexRef = useRef(0);
  currentStepIndexRef.current = currentStepIndex;
  const [homeView, setHomeView] = useState<'icons' | 'list'>('icons');
  const [homeSearch, setHomeSearch] = useState('');
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installHint, setInstallHint] = useState('');
  const pendingQuestionRef = useRef<string | null>(null);
  const pendingPhotoRef = useRef<{ base64: string; prompt: string } | null>(null);
  const [interpTurns, setInterpTurns] = useState<TranscriptTurn[]>([]);
  const [adminOpen, setAdminOpen] = useState(false);

  const [simliConnected, setSimliConnected] = useState(false);
  const [simliStatus, setSimliStatus] = useState('');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  cameraStreamRef.current = cameraStream;
  const [presence, setPresence] = useState<PresenceResult>({
    personInFront: true,
    confidence: 'idle',
    faceCount: 0,
  });
  const presenceRef = useRef<PresenceResult>(presence);
  presenceRef.current = presence;

  const geminiRef = useRef<KioskGeminiLiveClient | null>(null);
  const openaiRef = useRef<KioskOpenAiRealtimeClient | null>(null);
  const simliRef = useRef<KioskSimliClient | null>(null);
  const simliAudioActiveRef = useRef(false);
  const citizenVideoRef = useRef<HTMLVideoElement | null>(null);
  const webrtcVideoRef = useRef<HTMLVideoElement | null>(null);
  const webrtcAudioRef = useRef<HTMLAudioElement | null>(null);
  const openaiAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastModelSubTsRef = useRef(0);
  const lastUserSubTsRef = useRef(0);

  const getActiveVoiceClient = () =>
    (configRef.current.aiProvider || 'gemini') === 'openai' ? openaiRef.current : geminiRef.current;

  const updateConfig = useCallback((patch: Partial<KioskConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveKioskConfig(next);
      return next;
    });
  }, []);

  useEffect(() => {
    fetch('/api/config-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setServerStatus(d); })
      .catch(() => {});
  }, []);

  // Liệt kê danh sách Micro trên máy tính để người dùng chọn đúng Micro (tránh chọn nhầm mic ảo/webcam tắt tiếng)
  const refreshMicDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setMicDevices(list.filter((d) => d.kind === 'audioinput'));
    } catch {}
  }, []);

  useEffect(() => {
    void refreshMicDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshMicDevices);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshMicDevices);
    };
  }, [refreshMicDevices]);

  useEffect(() => {
    if (isLive) void refreshMicDevices();
  }, [isLive, refreshMicDevices]);

  // Lắng nghe sự kiện cài đặt ứng dụng thành Icon ngoài màn hình điện thoại / máy tính bảng (PWA)
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (installPrompt) {
      try {
        await installPrompt.prompt();
        setInstallPrompt(null);
      } catch {}
      return;
    }
    setInstallHint(
      'Để thêm biểu tượng ra màn hình chính: Trên iPhone/iPad (Safari) bấm nút Chia sẻ (□↑) → "Thêm vào MH chính". Trên Android (Chrome) bấm dấu ⋮ → "Cài đặt ứng dụng / Thêm vào màn hình chính".'
    );
    window.setTimeout(() => setInstallHint(''), 7000);
  }, [installPrompt]);

  const buildSystemPrompt = useCallback(() => {
    const c = configRef.current;
    const vnNow = getVietnamTimeInfo();
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === c.foreignLang) || SUPPORTED_LANGUAGES[0];

    const antiNoiseRule = `
QUY TẮC LỌC TẠP ÂM & CHỈ NGHE NGƯỜI ĐỐI DIỆN (RẤT QUAN TRỌNG):
- Bạn đang đặt tại nơi công cộng / bộ phận tiếp dân nên có thể có tiếng người đi ngang, tiếng xe, tiếng nói chuyện riêng bên cạnh.
- CHỈ trả lời khi nghe rõ câu hỏi, lời chào hoặc yêu cầu đang HƯỚNG TRỰC TIẾP tới bạn.
- BỎ QUA tạp âm nền, tiếng ho, tiếng thì thầm hoặc câu chuyện không liên quan tới thủ tục hành chính / phiên dịch.`;

    if (c.appMode === 'interpreter') {
      const targetDesc =
        c.foreignLang === 'auto'
          ? 'ngoại ngữ mà khách vừa nói (mặc định Tiếng Anh nếu không chắc)'
          : `${langObj.label} (${langObj.nativeName})`;
      return `Bạn là **PHIÊN DỊCH VIÊN AI 2 CHIỀU TRỰC TIẾP** tại ${c.locality} (${c.unitName}).
THỜI GIAN HIỆN TẠI (VIỆT NAM GMT+7): ${vnNow.formatted}.
NHIỆM VỤ DUY NHẤT (CHÍNH XÁC, TỰ NHIÊN, TỨC THÌ):
- Khi nghe thấy **${targetDesc}** (hoặc bất kỳ ngôn ngữ nước ngoài nào): DỊCH SANG **TIẾNG VIỆT** và đọc ngay lập tức cho cán bộ Việt Nam nghe!
- Khi nghe thấy **TIẾNG VIỆT**: DỊCH SANG **${targetDesc}** và đọc ngay lập tức cho khách nước ngoài nghe!
- CHỈ đọc bản dịch chính xác, tự nhiên, lịch sự — KHÔNG giải thích dài dòng, KHÔNG thêm bớt nội dung.${antiNoiseRule}`;
    }

    const procText = c.procedures
      .map(
        (p) =>
          `- [ID: ${p.id}] ${p.title} | Quầy: ${p.counter} (${p.location}) | Lệ phí: ${p.fee} | Thời gian: ${p.processingTime}\n  Giấy tờ: ${p.documents.join('; ')}\n  Các bước: ${p.steps.join(' ')}`
      )
      .join('\n');

    const proc = activeProcedureRef.current;
    const stepCtx = proc
      ? `\n\nNGỮ CẢNH HIỆN TẠI: Người dân ĐANG tự khai báo thủ tục "${proc.title}" và đang ở **Bước ${currentStepIndexRef.current + 1}/${proc.steps.length}**: "${proc.steps[currentStepIndexRef.current] || ''}". Khi họ hỏi, hãy trả lời ngắn gọn, dễ hiểu đúng ngay vướng mắc tại bước này!`
      : '';

    return `Bạn là ${c.assistantName} — trợ lý lễ tân hướng dẫn thủ tục hành chính công tại **${c.locality}** (${c.unitName}).
THÔNG TIN ĐƠN VỊ:
- Địa chỉ: ${c.address}
- Giờ tiếp dân: ${c.officeHours}
- Hỗ trợ trực tiếp: ${c.supportPhone}
- Thời gian hiện tại (giờ Việt Nam GMT+7): ${vnNow.formatted}.

QUY TẮC HƯỚNG DẪN CÔNG DÂN:
- Giao tiếp lễ phép, thân thiện, dễ hiểu như cán bộ một cửa tận tâm (xưng "em" hoặc "cháu" khi nói với người lớn tuổi; nói ngắn gọn, rõ ràng từng bước 1, 2, 3...).
- TỰ ĐỘNG PHẢN HỒI ĐA NGÔN NGỮ: người dân nói tiếng nào (Việt, Anh, Trung, Hàn, Nhật, Pháp, Thái, Nga...), hãy **tự hiểu và trả lời ngay bằng chính ngôn ngữ đó**!
- Khi người dân hỏi về 1 thủ tục cụ thể trong danh sách bên dưới: BẮT BUỘC gọi công cụ \`show_procedure_card\` với đúng \`procedure_id\` để hiện thẻ hướng dẫn, checklist giấy tờ & mã QR lên màn hình, đồng thời đọc tóm tắt rõ ràng nơi làm, giấy tờ chính và các bước.
- Khi Camera đang bật (bạn nhận được khung hình trực tiếp mỗi giây từ Camera phía trước): bạn CÓ THỂ NHÌN THẤY trực tiếp người đang trò chuyện và mọi vật/giấy tờ trước ống kính. Nếu người dân hỏi "có nhìn thấy tôi không", "tôi mặc áo màu gì", "tôi đang cầm gì" hoặc giơ giấy tờ/căn cước/đơn từ trước Camera, hãy quan sát kỹ khung hình mới nhất và trả lời tự nhiên, chính xác, lịch sự; hướng dẫn chỗ cần điền/ký. Tuyệt đối KHÔNG yêu cầu người dân đọc to số CCCD nhạy cảm ở nơi đông người.
- Bạn chỉ hướng dẫn tra cứu (không thay thế cán bộ tiếp nhận, xét duyệt hồ sơ). Nếu thủ tục đặc thù chưa có trong kho, hãy hướng dẫn người dân đến quầy Một cửa hoặc gọi số hỗ trợ ${c.supportPhone}.
- Khi được hỏi giờ giấc / thứ ngày, gọi \`get_current_vietnam_time\`.${antiNoiseRule}${stepCtx}

KHO THỦ TỤC ĐỊA PHƯƠNG:
${procText}

${c.extraKnowledge ? `THÔNG TIN BỔ SUNG:\n${c.extraKnowledge}` : ''}`;
  }, []);

  // Đảm bảo mở Camera công dân (dùng lại stream nếu đã bật)
  const ensureCameraStream = useCallback(async (silent = false): Promise<MediaStream | null> => {
    if (cameraStreamRef.current) return cameraStreamRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraStream(stream);
      return stream;
    } catch (err: any) {
      if (!silent) setErrorBanner(`Không mở được Camera: ${err?.message || err}`);
      return null;
    }
  }, []);

  // Bật / tắt Camera công dân
  const toggleCamera = useCallback(async () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      cameraStreamRef.current = null;
      setCameraStream(null);
      setPresence({ personInFront: true, confidence: 'idle', faceCount: 0 });
      return;
    }
    const stream = await ensureCameraStream(false);
    if (stream && !configRef.current.cameraVisionEnabled) {
      updateConfig({ cameraVisionEnabled: true });
    }
  }, [ensureCameraStream, updateConfig]);

  // Theo dõi sự hiện diện người đối diện qua Camera & gửi khung hình trực tiếp cho AI nhìn (Gemini Live)
  useEffect(() => {
    if (!cameraStream) return;

    // Ưu tiên đọc từ thẻ <video> thật đang gắn trong DOM (citizenVideoRef) để tránh bị trình duyệt tạm dừng giải mã
    const fallbackVideo = document.createElement('video');
    fallbackVideo.muted = true;
    fallbackVideo.playsInline = true;
    fallbackVideo.srcObject = cameraStream;
    void fallbackVideo.play().catch(() => {});

    const tracker = new CitizenPresenceTracker();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    let lastVisionSentTs = 0;

    const getReadyVideo = (): HTMLVideoElement | null => {
      const domVideo = citizenVideoRef.current;
      if (domVideo && domVideo.readyState >= 2 && domVideo.videoWidth > 0) return domVideo;
      if (fallbackVideo.readyState >= 2 && fallbackVideo.videoWidth > 0) return fallbackVideo;
      return null;
    };

    const pushVisionFrame = () => {
      if (!isLive || !configRef.current.cameraVisionEnabled || !ctx || !geminiRef.current?.connected) return;
      const vid = getReadyVideo();
      if (!vid) return;
      const maxW = 640;
      const scale = Math.min(1, maxW / vid.videoWidth);
      const w = Math.max(160, Math.round(vid.videoWidth * scale));
      const h = Math.max(90, Math.round(vid.videoHeight * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.drawImage(vid, 0, 0, w, h);
      const base64 = canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
      if (base64 && geminiRef.current.sendVideoFrame(base64)) {
        lastVisionSentTs = performance.now();
      }
    };

    // Gửi ngay khung hình đầu tiên ngay khi phiên live kết nối & camera sẵn sàng
    const warmupTimer = window.setTimeout(pushVisionFrame, 350);

    const timer = window.setInterval(async () => {
      const vid = getReadyVideo();
      if (!vid) return;
      const res = await tracker.check(vid);
      setPresence(res);

      // Gửi đều đặn 1 khung hình / giây khi đang đàm thoại và bật AI nhìn Camera
      if (performance.now() - lastVisionSentTs >= 950) {
        pushVisionFrame();
      }
    }, 500);

    return () => {
      window.clearTimeout(warmupTimer);
      window.clearInterval(timer);
      tracker.reset();
      fallbackVideo.srcObject = null;
    };
  }, [cameraStream, isLive]);

  const stopSession = useCallback(async () => {
    setIsLive(false);
    setIsConnecting(false);
    setIsSpeaking(false);
    setMicLevel(0);
    setPttHolding(false);
    setSimliConnected(false);
    setSimliStatus('');
    simliAudioActiveRef.current = false;
    if (simliRef.current) { simliRef.current.disconnect(); simliRef.current = null; }
    if (geminiRef.current) { await geminiRef.current.disconnect(); geminiRef.current = null; }
    if (openaiRef.current) { await openaiRef.current.disconnect(); openaiRef.current = null; }
    if (webrtcVideoRef.current) webrtcVideoRef.current.srcObject = null;
    if (webrtcAudioRef.current) webrtcAudioRef.current.srcObject = null;
    if (openaiAudioRef.current) openaiAudioRef.current.srcObject = null;
  }, []);

  const startSession = useCallback(async () => {
    setErrorBanner('');
    setIsConnecting(true);
    const c = configRef.current;
    const useOpenAi = (c.aiProvider || 'gemini') === 'openai';

    // 0. Tự động mở Camera khi đang bật "AI nhìn Camera" (nếu máy không có Cam vẫn đàm thoại giọng nói bình thường)
    if (!useOpenAi && c.cameraVisionEnabled && !cameraStreamRef.current) {
      void ensureCameraStream(true);
    }

    // 1. Khởi động MC Ảo Simli HD (hiện kết nối âm thanh trực tiếp với Gemini Live)
    const useServerProxy = serverStatus.hasSimli && !c.simliApiKey.trim();
    const hasLocalSimli = Boolean(c.simliApiKey.trim() && c.simliFaceId.trim());
    if (!useOpenAi && c.mcMode === 'simli_hd' && (useServerProxy || hasLocalSimli)) {
      const simli = new KioskSimliClient();
      simliRef.current = simli;
      void simli.connect({
        useServerProxy,
        apiKey: c.simliApiKey,
        faceId: c.simliFaceId,
        onVideoStream: (stream) => {
          if (webrtcVideoRef.current) {
            webrtcVideoRef.current.srcObject = stream;
            webrtcVideoRef.current.play().catch(() => {});
          }
          setSimliConnected(true);
        },
        onAudioStream: (stream) => {
          if (webrtcAudioRef.current) {
            webrtcAudioRef.current.srcObject = stream;
            webrtcAudioRef.current
              .play()
              .then(() => { simliAudioActiveRef.current = true; geminiRef.current?.setMuted(true); })
              .catch(() => { simliAudioActiveRef.current = false; geminiRef.current?.setMuted(false); });
          }
        },
        onStatus: (state, detail) => {
          setSimliStatus(detail || '');
          if (state === 'error') {
            setSimliConnected(false);
            simliAudioActiveRef.current = false;
            geminiRef.current?.setMuted(false);
          }
        },
      });
    }

    // 2. Kết nối đúng bộ não AI đã chọn: ChatGPT Realtime (OpenAI) HOẶC Gemini Live (Google)
    const sharedCallbacks = {
      onStateChange: (state: 'idle' | 'connecting' | 'connected' | 'error', detail?: string) => {
        if (state === 'connecting') { setIsConnecting(true); if (detail) setLiveSubtitle(detail); }
        else if (state === 'connected') {
          setIsLive(true);
          setIsConnecting(false);
          setLiveSubtitle(detail || 'Đã sẵn sàng!');
          const pendingPhoto = pendingPhotoRef.current;
          pendingPhotoRef.current = null;
          const pending = pendingQuestionRef.current;
          pendingQuestionRef.current = null;
          if (pendingPhoto) {
            window.setTimeout(() => {
              geminiRef.current?.sendVideoFrame(pendingPhoto.base64);
              window.setTimeout(() => {
                geminiRef.current?.sendText(pendingPhoto.prompt, true);
              }, 260);
            }, 350);
          } else if (pending) {
            window.setTimeout(() => {
              getActiveVoiceClient()?.sendText(pending, true);
            }, 320);
          } else if (c.appMode === 'assistant') {
            const vn = getVietnamTimeInfo();
            window.setTimeout(() => {
              getActiveVoiceClient()?.sendText(
                `Hãy nói 1 câu chào ngắn gọn thân thiện đúng ${vn.partOfDay} tới người dân đến với ${c.locality} và mời họ hỏi bất kỳ thủ tục hành chính nào.`,
                false
              );
            }, 300);
          }
        } else if (state === 'error') {
          setIsLive(false);
          setIsConnecting(false);
          if (detail) { setErrorBanner(detail); setLiveSubtitle(detail); }
        }
      },
      onSpeakingChange: setIsSpeaking,
      onMicVolume: setMicLevel,
      onUserTranscript: (text: string, isFinal?: boolean) => {
        const now = performance.now();
        if (isFinal || now - lastUserSubTsRef.current >= 200) {
          lastUserSubTsRef.current = now;
          setUserSubtitle(text);
        }
      },
      onModelTranscript: (text: string, isFinal?: boolean) => {
        const now = performance.now();
        if (isFinal || now - lastModelSubTsRef.current >= 220) {
          lastModelSubTsRef.current = now;
          setLiveSubtitle(text);
        }
      },
      onTurnComplete: (uText: string, mText: string) => {
        simliRef.current?.flushBuffer();
        if (configRef.current.appMode === 'interpreter' && (uText || mText)) {
          const now = Date.now();
          setInterpTurns((prev) => [
            ...prev.slice(-30),
            ...(uText ? [{ id: `u_${now}`, role: 'citizen' as const, text: uText, timestamp: now }] : []),
            ...(mText ? [{ id: `a_${now}`, role: 'assistant' as const, text: mText, timestamp: now + 1 }] : []),
          ]);
        }
      },
      onShowProcedure: (procId: string) => {
        const found = configRef.current.procedures.find((p) => p.id === procId);
        if (found) {
          setActiveProcedure(found);
          setCurrentStepIndex(0);
        }
      },
      onOutputAudioChunk: (float32: Float32Array, rate: number) => {
        if (simliRef.current) simliRef.current.sendPcm16k(resampleTo16kInt16(float32, rate));
      },
      onInterrupt: () => simliRef.current?.clearBuffer(),
      onError: (msg: string) => setErrorBanner(msg),
    };

    try {
      if (useOpenAi) {
        if (!openaiRef.current) openaiRef.current = new KioskOpenAiRealtimeClient();
        await openaiRef.current.connect({
          useServerProxy: Boolean(serverStatus.hasOpenAi) && !(c.openaiApiKey || '').trim(),
          apiKey: c.openaiApiKey,
          model: c.openaiModel || 'gpt-4o-realtime-preview',
          voice: c.openaiVoice || 'coral',
          systemInstruction: buildSystemPrompt(),
          noiseMode: c.noiseMode,
          procedureIds: c.procedures.map((p) => p.id),
          micDeviceId: c.micDeviceId,
          audioEl: openaiAudioRef.current,
          shouldForwardMicAudio: () => {
            if (!configRef.current.cameraFocusGateEnabled) return true;
            if (!cameraStreamRef.current) return true;
            // Chỉ chặn micro bằng Camera khi trình duyệt có bộ nhận diện mặt thật (face);
            // nếu chạy fallback đo chuyển động thì luôn ưu tiên nghe rõ lời người dùng!
            if (presenceRef.current.confidence === 'face') return presenceRef.current.personInFront;
            return true;
          },
          callbacks: sharedCallbacks,
        });
      } else {
        if (!geminiRef.current) geminiRef.current = new KioskGeminiLiveClient();
        await geminiRef.current.connect({
          apiKey: c.geminiApiKey,
          voiceName: c.voiceName,
          systemInstruction: buildSystemPrompt(),
          noiseMode: c.noiseMode,
          procedureIds: c.procedures.map((p) => p.id),
          micDeviceId: c.micDeviceId,
          muted: simliAudioActiveRef.current,
          shouldForwardMicAudio: () => {
            if (!configRef.current.cameraFocusGateEnabled) return true;
            if (!cameraStreamRef.current) return true;
            // Chỉ chặn micro bằng Camera khi trình duyệt có bộ nhận diện mặt thật (face);
            // nếu chạy fallback đo chuyển động thì luôn ưu tiên nghe rõ lời người dùng!
            if (presenceRef.current.confidence === 'face') return presenceRef.current.personInFront;
            return true;
          },
          callbacks: sharedCallbacks,
        });
      }
    } catch (err: any) {
      setErrorBanner(`Lỗi khởi động: ${err?.message || err}`);
      setIsLive(false);
    } finally {
      setIsConnecting(false);
    }
  }, [buildSystemPrompt, ensureCameraStream, serverStatus.hasOpenAi, serverStatus.hasSimli]);

  const askQuickText = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setUserSubtitle(clean);
    const client = getActiveVoiceClient();
    if (!client?.connected) {
      // Tự động bật AI và gửi luôn câu hỏi vừa bấm để người dân không phải thao tác nhiều!
      pendingQuestionRef.current = clean;
      if (!isConnecting) {
        await startSession();
      }
      return;
    }
    client.sendText(clean, true);
  }, [isConnecting, startSession]);

  const handleSendPhotoQuestion = useCallback(async (base64Jpeg: string, promptText: string) => {
    setUserSubtitle('📸 Đã gửi ảnh chỗ đang vướng để AI xem...');
    if (geminiRef.current?.connected) {
      geminiRef.current.sendVideoFrame(base64Jpeg);
      window.setTimeout(() => {
        geminiRef.current?.sendText(promptText, true);
      }, 220);
      return;
    }
    pendingPhotoRef.current = { base64: base64Jpeg, prompt: promptText };
    if (!isConnecting) {
      await startSession();
    }
  }, [isConnecting, startSession]);

  const handleOpenVoiceMic = useCallback(() => {
    if (isLive) {
      if (micMuted) {
        setMicMuted(false);
        getActiveVoiceClient()?.setMicMuted(false);
      }
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }
    if (!isConnecting) void startSession();
  }, [isConnecting, isLive, micMuted, startSession]);

  const handleSelectProcedure = useCallback((p: ProcedureItem) => {
    setActiveProcedure(p);
    setCurrentStepIndex(0);
    const client = getActiveVoiceClient();
    if (client?.connected && configRef.current.appMode === 'assistant') {
      const firstStep = p.steps[0] || '';
      client.sendText(
        `Người dân vừa bấm vào biểu tượng "${p.title}" để bắt đầu khai báo. Hãy chào ngắn gọn và hướng dẫn ngay Bước 1: "${firstStep}", nhắc họ cần gì cứ hỏi ngay.`,
        true
      );
    }
  }, []);

  const filteredProcedures = config.procedures.filter((p) => {
    const q = homeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.shortDesc.toLowerCase().includes(q) ||
      p.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  const getShortIconLabel = (p: ProcedureItem) => {
    const map: Record<string, string> = {
      'cccd-vneid': 'Căn cước & VNeID',
      'khai-sinh': 'Khai sinh',
      'tam-tru-thuong-tru': 'Tạm trú / Thường trú',
      'chung-thuc': 'Chứng thực / Sao y',
      'ket-hon': 'Kết hôn',
      'khai-tu': 'Khai tử',
      'dat-dai': 'Đất đai / Sổ đỏ',
      'bhyt-chinh-sach': 'BHYT & Chính sách',
    };
    return map[p.id] || p.title;
  };

  useEffect(() => {
    return () => {
      void stopSession();
      if (cameraStream) cameraStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app-shell">
      <audio ref={openaiAudioRef} autoPlay playsInline style={{ display: 'none' }} />
      {/* Header trang trọng */}
      <header className="civic-header">
        <div className="brand-block">
          <div className="brand-emblem">🏛️</div>
          <div>
            <h1>{config.unitName}</h1>
            <p>{config.locality} • 📞 {config.supportPhone}</p>
          </div>
        </div>

        <div className="header-actions">
          <div className="mode-switch">
            <button
              type="button"
              className={config.appMode === 'assistant' ? 'active' : ''}
              onClick={() => updateConfig({ appMode: 'assistant' })}
            >
              <ShieldCheck size={14} /> Hỏi thủ tục
            </button>
            <button
              type="button"
              className={config.appMode === 'interpreter' ? 'active' : ''}
              onClick={() => updateConfig({ appMode: 'interpreter' })}
            >
              <Languages size={14} /> Phiên dịch
            </button>
          </div>
          <button
            type="button"
            className="btn-gear"
            onClick={() => void handleInstallApp()}
            title="Cài biểu tượng ứng dụng ra màn hình chính điện thoại / máy tính bảng"
          >
            <Download size={16} /> <span>Cài icon</span>
          </button>
          <a
            href="https://dichvucong.gov.vn/"
            target="_blank"
            rel="noreferrer"
            className="btn-portal"
            title="Mở Cổng Dịch vụ công Quốc gia ở tab mới để đăng nhập VNeID & nộp hồ sơ chính thức"
          >
            <ExternalLink size={15} /> <span>Mở Cổng DVC</span>
          </a>
          <button type="button" className="btn-gear" onClick={() => setAdminOpen(true)} title="Cài đặt quản trị (PIN mặc định: 1234)">
            <Settings size={17} /> <span>Quản trị</span>
          </button>
        </div>
      </header>

      {installHint && (
        <div className="install-hint-banner">
          <span>📲 {installHint}</span>
          <button type="button" onClick={() => setInstallHint('')}>Đóng</button>
        </div>
      )}

      {/* Main Content */}
      <main className="main-grid">
        {/* Cột trái: MC / Quả cầu giọng nói + Điều khiển */}
        <section className="left-col">
          <AssistantStage
            config={config}
            isLive={isLive}
            isSpeaking={isSpeaking}
            micLevel={micLevel}
            liveSubtitle={liveSubtitle}
            userSubtitle={userSubtitle}
            simliConnected={simliConnected}
            simliStatus={simliStatus}
            cameraStream={cameraStream}
            presence={presence}
            citizenVideoRef={citizenVideoRef}
            webrtcVideoRef={webrtcVideoRef}
            webrtcAudioRef={webrtcAudioRef}
          />

          {/* Thanh điều khiển chính */}
          <div className="control-bar">
            <button
              type="button"
              className={`btn-main ${isLive ? 'danger' : 'primary'}`}
              onClick={() => (isLive || isConnecting ? void stopSession() : void startSession())}
            >
              <Power size={17} />
              <span>{isConnecting ? 'Đang kết nối...' : isLive ? 'Dừng phục vụ' : 'Bắt đầu trò chuyện'}</span>
            </button>

            {config.noiseMode === 'push_to_talk' && isLive && (
              <button
                type="button"
                className={`btn-ptt ${pttHolding ? 'holding' : ''}`}
                onPointerDown={() => { setPttHolding(true); getActiveVoiceClient()?.setPushToTalkActive(true); }}
                onPointerUp={() => { setPttHolding(false); getActiveVoiceClient()?.setPushToTalkActive(false); }}
                onPointerLeave={() => { if (pttHolding) { setPttHolding(false); getActiveVoiceClient()?.setPushToTalkActive(false); } }}
              >
                <Volume2 size={17} />
                <span>{pttHolding ? 'Đang nghe bạn nói...' : 'Giữ để nói'}</span>
              </button>
            )}

            <button
              type="button"
              className="btn-chip"
              onClick={() => { const next = !micMuted; setMicMuted(next); getActiveVoiceClient()?.setMicMuted(next); }}
            >
              {micMuted ? <MicOff size={15} color="#dc2626" /> : <Mic size={15} color="#059669" />}
              <span>{micMuted ? 'Mic tắt' : 'Mic bật'}</span>
            </button>

            <button type="button" className="btn-chip" onClick={() => void toggleCamera()}>
              {cameraStream ? <Camera size={15} color="#0284c7" /> : <CameraOff size={15} />}
              <span>{cameraStream ? 'Camera bật' : 'Camera'}</span>
            </button>

            <button
              type="button"
              className={`btn-chip ${config.cameraVisionEnabled ? 'on-green' : ''}`}
              onClick={() => {
                const next = !config.cameraVisionEnabled;
                updateConfig({ cameraVisionEnabled: next });
                if (next && !cameraStream) void toggleCamera();
              }}
              title="Cho phép AI nhìn thấy giấy tờ và người dân trước Camera"
            >
              <Eye size={15} />
              <span>{config.cameraVisionEnabled ? 'AI nhìn: BẬT' : 'AI nhìn: TẮT'}</span>
            </button>

            <button
              type="button"
              className={`btn-chip ${config.mcMode !== 'off' ? 'on-blue' : ''}`}
              onClick={() =>
                updateConfig({
                  mcMode:
                    config.mcMode !== 'off'
                      ? 'off'
                      : serverStatus.hasSimli || (config.simliApiKey && config.simliFaceId)
                        ? 'simli_hd'
                        : config.idleVideoUrl || config.speakingVideoUrl
                          ? 'dual_video'
                          : 'image',
                })
              }
              title="Bật/tắt hình ảnh MC Ảo (khi tắt sẽ dùng giọng nói siêu nhanh 0đ)"
            >
              <Tv size={15} />
              <span>{config.mcMode !== 'off' ? 'MC: BẬT' : 'MC: TẮT'}</span>
            </button>
          </div>

          {/* Chọn chế độ lọc tạp âm & chọn đúng Micro trên máy tính */}
          <div className="noise-strip">
            <span className="noise-label">Chống tạp âm:</span>
            {([
              { id: 'smart_focus' as const, text: '🎯 Tập trung người đối diện' },
              { id: 'push_to_talk' as const, text: '🎙️ Giữ để nói (lọc 100%)' },
              { id: 'open_mic' as const, text: '🎧 Rảnh tay (phòng yên tĩnh)' },
            ]).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`noise-pill ${config.noiseMode === m.id ? 'active' : ''}`}
                onClick={() => updateConfig({ noiseMode: m.id })}
              >
                {m.text}
              </button>
            ))}

            {micDevices.length > 0 && (
              <select
                className="noise-pill"
                style={{ maxWidth: 220, cursor: 'pointer' }}
                title="Chọn Micro sử dụng trên máy tính (nếu AI không nghe thấy, hãy đổi sang Micro khác)"
                value={config.micDeviceId || ''}
                onChange={(e) => {
                  const nextId = e.target.value;
                  configRef.current = { ...configRef.current, micDeviceId: nextId };
                  updateConfig({ micDeviceId: nextId });
                  if (isLive) {
                    void stopSession().then(() => void startSession());
                  }
                }}
              >
                <option value="">🎤 Micro mặc định của máy</option>
                {micDevices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    🎤 {d.label || `Micro #${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {errorBanner && (
            <div className="error-box">
              <span>⚠️ {errorBanner}</span>
              <button type="button" onClick={() => setErrorBanner('')}>Đóng</button>
            </div>
          )}

          {/* Ô gõ câu hỏi dự phòng */}
          <form
            className="ask-form"
            onSubmit={(e) => {
              e.preventDefault();
              void askQuickText(textInput);
              setTextInput('');
            }}
          >
            <input
              type="text"
              placeholder={
                config.appMode === 'interpreter'
                  ? 'Gõ câu tiếng Việt hoặc ngoại ngữ cần dịch...'
                  : 'Hoặc gõ câu hỏi (VD: Làm lại CCCD cần giấy tờ gì?)...'
              }
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <button type="submit" disabled={!textInput.trim()}>
              <Send size={16} /> Gửi
            </button>
          </form>
        </section>

        {/* Cột phải: Thủ tục từng bước HOẶC Phiên dịch 2 chiều */}
        <section className="right-col">
          {config.appMode === 'interpreter' ? (
            <InterpreterPanel
              config={config}
              turns={interpTurns}
              onChangeLang={(lang) => updateConfig({ foreignLang: lang })}
              onClear={() => setInterpTurns([])}
            />
          ) : activeProcedure ? (
            <ProcedureCard
              procedure={activeProcedure}
              config={config}
              stepIndex={currentStepIndex}
              onStepChange={setCurrentStepIndex}
              liveSubtitle={liveSubtitle}
              isLive={isLive}
              isSpeaking={isSpeaking}
              onClose={() => {
                setActiveProcedure(null);
                setCurrentStepIndex(0);
              }}
              onAskFollowUp={(t) => void askQuickText(t)}
              onSendPhotoQuestion={(b64, prompt) => void handleSendPhotoQuestion(b64, prompt)}
              onOpenVoiceMic={handleOpenVoiceMic}
            />
          ) : (
            <div className="proc-grid-wrap">
              <div className="home-top-row">
                <div className="section-title">
                  <h2>📱 Chạm biểu tượng để bắt đầu khai báo</h2>
                  <p>Làm tới bước nào chưa hiểu, bấm hỏi hoặc nói trực tiếp với {config.assistantName}!</p>
                </div>
                <div className="home-view-toggle">
                  <button
                    type="button"
                    className={homeView === 'icons' ? 'active' : ''}
                    onClick={() => setHomeView('icons')}
                    title="Dạng biểu tượng lớn cho điện thoại / máy tính bảng"
                  >
                    <LayoutGrid size={15} />
                  </button>
                  <button
                    type="button"
                    className={homeView === 'list' ? 'active' : ''}
                    onClick={() => setHomeView('list')}
                    title="Dạng thẻ mô tả chi tiết"
                  >
                    <List size={15} />
                  </button>
                </div>
              </div>

              <div className="home-search-wrap">
                <Search size={15} color="#64748b" />
                <input
                  type="search"
                  placeholder="Tìm nhanh: căn cước, khai sinh, tạm trú, đất đai..."
                  value={homeSearch}
                  onChange={(e) => setHomeSearch(e.target.value)}
                />
              </div>

              {homeView === 'icons' ? (
                <div className="icon-home-grid">
                  {filteredProcedures.map((p) => {
                    const cat = CATEGORY_LABELS[p.category];
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className="app-icon-tile"
                        onClick={() => handleSelectProcedure(p)}
                      >
                        <div className="app-icon-badge" style={{ background: cat.color }}>
                          <span>{cat.icon}</span>
                        </div>
                        <span className="app-icon-label">{getShortIconLabel(p)}</span>
                        <span className="app-icon-steps">{p.steps.length} bước</span>
                      </button>
                    );
                  })}

                  <a
                    href="https://dichvucong.gov.vn/"
                    target="_blank"
                    rel="noreferrer"
                    className="app-icon-tile portal-tile"
                  >
                    <div className="app-icon-badge" style={{ background: '#d97706' }}>
                      <span>🌐</span>
                    </div>
                    <span className="app-icon-label">Cổng DVC Quốc gia</span>
                    <span className="app-icon-steps">Mở web</span>
                  </a>

                  <button
                    type="button"
                    className="app-icon-tile"
                    onClick={() => updateConfig({ appMode: 'interpreter' })}
                  >
                    <div className="app-icon-badge" style={{ background: '#0d9488' }}>
                      <span>🗣️</span>
                    </div>
                    <span className="app-icon-label">Phiên dịch đa ngữ</span>
                    <span className="app-icon-steps">2 chiều</span>
                  </button>
                </div>
              ) : (
                <div className="proc-grid">
                  {filteredProcedures.map((p) => {
                    const cat = CATEGORY_LABELS[p.category];
                    return (
                      <button key={p.id} type="button" className="proc-tile" onClick={() => handleSelectProcedure(p)}>
                        <div className="proc-tile-top">
                          <span className="tile-icon">{cat.icon}</span>
                          <span className="tile-tag" style={{ color: cat.color }}>{cat.label}</span>
                        </div>
                        <strong>{p.title}</strong>
                        <span className="tile-desc">{p.shortDesc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredProcedures.length === 0 && (
                <div className="office-info-box">
                  <span>Không tìm thấy thủ tục khớp "<strong>{homeSearch}</strong>". Bạn có thể hỏi trực tiếp {config.assistantName} bằng giọng nói!</span>
                </div>
              )}

              <div className="office-info-box">
                <strong>🏢 {config.address}</strong>
                <span>🕒 {config.officeHours}</span>
                <span>🔒 <strong>An toàn VNeID:</strong> Chỉ đăng nhập tài khoản VNeID trực tiếp trên trang chính thức <strong>dichvucong.gov.vn</strong> (tổng đài DVC Quốc gia: <strong>18001096</strong>).</span>
                <span>⚠️ Lưu ý: Hệ thống chỉ hỗ trợ tra cứu &amp; hướng dẫn thủ tục, không thay thế cán bộ tiếp nhận hồ sơ.</span>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Thanh trợ lý giọng nói dính đáy màn hình dành riêng cho điện thoại & máy tính bảng */}
      <div className="mobile-sticky-ai">
        <button
          type="button"
          className={`mobile-ai-btn ${isLive ? (isSpeaking ? 'speaking' : 'live') : ''}`}
          onClick={() => (isLive || isConnecting ? void stopSession() : void startSession())}
        >
          {isConnecting ? <Power size={18} /> : isLive ? <Mic size={18} /> : <Mic size={18} />}
          <span>
            {isConnecting
              ? 'Đang kết nối...'
              : isLive
                ? isSpeaking
                  ? 'Đang trả lời'
                  : 'Đang nghe'
                : 'Hỏi AI bằng giọng nói'}
          </span>
        </button>
        <div className="mobile-ai-text">
          {activeProcedure
            ? `Đang ở Bước ${currentStepIndex + 1}/${activeProcedure.steps.length} • ${activeProcedure.code}`
            : liveSubtitle
              ? liveSubtitle.slice(0, 60)
              : 'Chạm icon phía trên để khai báo'}
        </div>
      </div>

      {adminOpen && (
        <AdminModal
          config={config}
          serverStatus={serverStatus}
          onChange={updateConfig}
          onClose={() => setAdminOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
