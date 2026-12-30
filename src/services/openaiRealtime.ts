import type { NoiseFilterMode, OpenAiVoiceName } from '../types';
import { formatMicErrorMessage, getVietnamTimeInfo, type KioskLiveCallbacks } from './geminiLive';

export interface OpenAiRealtimeOptions {
  useServerProxy: boolean;
  apiKey?: string;
  model: string;
  voice: OpenAiVoiceName;
  systemInstruction: string;
  noiseMode: NoiseFilterMode;
  procedureIds: string[];
  micDeviceId?: string;
  audioEl?: HTMLAudioElement | null;
  muted?: boolean;
  shouldForwardMicAudio?: () => boolean;
  callbacks?: KioskLiveCallbacks;
}

/**
 * Client OpenAI ChatGPT Realtime API (WebRTC):
 * - Độ trễ cực thấp (~0.3–0.6 giây, y hệt chế độ giọng nói của ChatGPT!)
 * - Tự động hỗ trợ ẩn API Key qua Vercel `/api/openai-session`
 * - Hỗ trợ gọi công cụ `show_procedure_card` & `get_current_vietnam_time` thời gian thực
 */
export class KioskOpenAiRealtimeClient {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private micStream: MediaStream | null = null;
  private micTrack: MediaStreamTrack | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private meterCtx: AudioContext | null = null;
  private meterTimer: number | null = null;
  private isConnected = false;
  private isDisconnecting = false;
  private isMicMuted = false;
  private isPttActive = false;
  private noiseMode: NoiseFilterMode = 'smart_focus';
  private shouldForwardMicAudio?: () => boolean;
  private currentModelText = '';
  private callbacks: KioskLiveCallbacks = {};

  public get connected(): boolean { return this.isConnected; }

  public setMuted(muted: boolean): void {
    if (this.audioEl) this.audioEl.muted = muted;
  }

  public setMicMuted(muted: boolean): void {
    this.isMicMuted = muted;
    this.syncMicTrackEnabled();
    if (muted) this.callbacks.onMicVolume?.(0);
  }

  public setPushToTalkActive(active: boolean): void {
    this.isPttActive = active;
    this.syncMicTrackEnabled();
    if (!active && this.dc?.readyState === 'open' && this.noiseMode === 'push_to_talk') {
      try {
        this.dc.send(JSON.stringify({ type: 'input_audio_buffer.commit' }));
        this.dc.send(JSON.stringify({ type: 'response.create' }));
      } catch {}
    }
  }

  private syncMicTrackEnabled(): void {
    if (!this.micTrack) return;
    if (this.isMicMuted) { this.micTrack.enabled = false; return; }
    if (this.noiseMode === 'push_to_talk') { this.micTrack.enabled = this.isPttActive; return; }
    if (this.noiseMode === 'smart_focus' && this.shouldForwardMicAudio) {
      this.micTrack.enabled = this.shouldForwardMicAudio();
      return;
    }
    this.micTrack.enabled = true;
  }

  public async connect(opts: OpenAiRealtimeOptions): Promise<boolean> {
    await this.disconnect();
    this.isDisconnecting = false;
    this.callbacks = opts.callbacks || {};
    this.noiseMode = opts.noiseMode;
    this.shouldForwardMicAudio = opts.shouldForwardMicAudio;
    this.currentModelText = '';
    this.callbacks.onStateChange?.('connecting', 'Đang kết nối ChatGPT Realtime...');

    try {
      // 1. Lấy ephemeral token (ưu tiên proxy ẩn key trên Vercel nếu có)
      let ephemeralKey = '';
      const model = (opts.model || 'gpt-4o-realtime-preview').trim();
      const voice = opts.voice || 'coral';

      if (opts.useServerProxy) {
        const res = await fetch('/api/openai-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, voice }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.client_secret) {
          throw new Error(data?.error || `Máy chủ OpenAI lỗi (${res.status})`);
        }
        ephemeralKey = data.client_secret;
      } else {
        const apiKey = (opts.apiKey || '').trim();
        if (!apiKey) {
          throw new Error('Chưa nhập OpenAI API Key (sk-...). Hãy vào nút Quản trị (⚙️) để nhập Key.');
        }
        const res = await fetch('https://api.openai.com/v1/realtime/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ model, voice }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.client_secret?.value) {
          throw new Error(data?.error?.message || `OpenAI từ chối (${res.status})`);
        }
        ephemeralKey = data.client_secret.value;
      }

      if (this.isDisconnecting) return false;

      // 2. Tạo RTCPeerConnection + audio track micro có chống vọng/khử ồn
      const pc = new RTCPeerConnection();
      this.pc = pc;

      this.audioEl = opts.audioEl || document.createElement('audio');
      this.audioEl.autoplay = true;
      this.audioEl.muted = Boolean(opts.muted);
      pc.ontrack = (e) => {
        if (this.audioEl && e.streams?.[0]) {
          this.audioEl.srcObject = e.streams[0];
          this.audioEl.play().catch(() => {});
        }
      };

      try {
        const baseAudio: MediaTrackConstraints = {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        };
        const preferredId = (opts.micDeviceId || '').trim();
        try {
          this.micStream = await navigator.mediaDevices.getUserMedia({
            audio: preferredId ? { ...baseAudio, deviceId: { exact: preferredId } } : baseAudio,
            video: false,
          });
        } catch (firstErr: any) {
          if (preferredId && /OverconstrainedError|NotFoundError/i.test(String(firstErr?.name || ''))) {
            this.micStream = await navigator.mediaDevices.getUserMedia({ audio: baseAudio, video: false });
          } else {
            throw firstErr;
          }
        }
      } catch (micErr: any) {
        throw new Error(formatMicErrorMessage(micErr));
      }
      this.micTrack = this.micStream.getTracks()[0] || null;
      if (this.micTrack) {
        pc.addTrack(this.micTrack, this.micStream);
        this.syncMicTrackEnabled();
      }

      // Đo âm lượng micro & đồng bộ presence gate mỗi 120ms
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        this.meterCtx = new AudioCtx();
        const src = this.meterCtx.createMediaStreamSource(this.micStream);
        const analyser = this.meterCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        this.meterTimer = window.setInterval(() => {
          this.syncMicTrackEnabled();
          if (!this.micTrack?.enabled) { this.callbacks.onMicVolume?.(0); return; }
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          this.callbacks.onMicVolume?.(Math.min(1, Math.sqrt(sum / buf.length) * 6));
        }, 120);
      } catch {}

      // 3. Tạo DataChannel trao đổi sự kiện + công cụ + phụ đề
      const dc = pc.createDataChannel('oai-events');
      this.dc = dc;

      dc.onopen = () => {
        if (this.isDisconnecting) return;
        const turnDetection =
          opts.noiseMode === 'push_to_talk'
            ? null
            : {
                type: 'server_vad',
                threshold: opts.noiseMode === 'open_mic' ? 0.45 : 0.62,
                prefix_padding_ms: opts.noiseMode === 'open_mic' ? 220 : 300,
                silence_duration_ms: opts.noiseMode === 'open_mic' ? 480 : 720,
              };

        dc.send(
          JSON.stringify({
            type: 'session.update',
            session: {
              instructions: opts.systemInstruction,
              voice,
              input_audio_transcription: { model: 'whisper-1' },
              turn_detection: turnDetection,
              tools: [
                {
                  type: 'function',
                  name: 'show_procedure_card',
                  description: 'Hiển thị thẻ hướng dẫn thủ tục từng bước, giấy tờ & mã QR lên màn hình.',
                  parameters: {
                    type: 'object',
                    properties: {
                      procedure_id: {
                        type: 'string',
                        description: `Mã ID thủ tục hợp lệ: ${opts.procedureIds.join(', ')}`,
                      },
                    },
                    required: ['procedure_id'],
                  },
                },
                {
                  type: 'function',
                  name: 'get_current_vietnam_time',
                  description: 'Lấy giờ, phút, thứ, ngày hiện tại tại Việt Nam (GMT+7).',
                  parameters: { type: 'object', properties: {} },
                },
              ],
              tool_choice: 'auto',
            },
          })
        );

        this.isConnected = true;
        this.callbacks.onStateChange?.('connected', 'ChatGPT Realtime đã sẵn sàng!');
      };

      dc.onmessage = (ev) => this.handleEvent(ev.data);
      dc.onclose = () => {
        if (!this.isDisconnecting && this.isConnected) {
          this.isConnected = false;
          this.callbacks.onStateChange?.('error', 'Phiên ChatGPT Realtime đã ngắt');
        }
      };

      // 4. SDP Exchange với OpenAI
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpResp = await fetch(`https://api.openai.com/v1/realtime?model=${encodeURIComponent(model)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ephemeralKey}`,
          'Content-Type': 'application/sdp',
        },
        body: offer.sdp,
      });
      if (!sdpResp.ok) {
        const errTxt = await sdpResp.text().catch(() => '');
        throw new Error(`Không bắt tay được WebRTC OpenAI (${sdpResp.status}): ${errTxt.slice(0, 120)}`);
      }
      const answerSdp = await sdpResp.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
      return true;
    } catch (err: any) {
      await this.disconnect();
      const msg = err?.message || 'Lỗi kết nối OpenAI ChatGPT Realtime.';
      this.callbacks.onStateChange?.('error', msg);
      this.callbacks.onError?.(msg);
      return false;
    }
  }

  private handleEvent(raw: string): void {
    let ev: any;
    try { ev = JSON.parse(raw); } catch { return; }
    const type = ev?.type || '';

    if (type === 'input_audio_buffer.speech_started') {
      this.callbacks.onInterrupt?.();
      this.callbacks.onSpeakingChange?.(false);
    } else if (type === 'conversation.item.input_audio_transcription.completed') {
      const txt = String(ev?.transcript || '').trim();
      if (txt) this.callbacks.onUserTranscript?.(txt, true);
    } else if (type === 'response.audio_transcript.delta') {
      this.callbacks.onSpeakingChange?.(true);
      this.currentModelText += String(ev?.delta || '');
      this.callbacks.onModelTranscript?.(this.currentModelText.trim(), false);
    } else if (type === 'response.audio_transcript.done') {
      const txt = String(ev?.transcript || this.currentModelText || '').trim();
      if (txt) {
        this.callbacks.onModelTranscript?.(txt, true);
        this.callbacks.onTurnComplete?.('', txt);
      }
      this.currentModelText = '';
    } else if (type === 'response.done') {
      this.callbacks.onSpeakingChange?.(false);
    } else if (type === 'response.function_call_arguments.done') {
      const callId = ev?.call_id;
      const name = ev?.name;
      let args: any = {};
      try { args = JSON.parse(ev?.arguments || '{}'); } catch {}

      let resultObj: any = { ok: false };
      if (name === 'get_current_vietnam_time') {
        resultObj = getVietnamTimeInfo();
      } else if (name === 'show_procedure_card') {
        const pid = String(args?.procedure_id || '').trim();
        if (pid) this.callbacks.onShowProcedure?.(pid);
        resultObj = { ok: true, displayed_id: pid };
      }

      if (callId && this.dc?.readyState === 'open') {
        this.dc.send(
          JSON.stringify({
            type: 'conversation.item.create',
            item: {
              type: 'function_call_output',
              call_id: callId,
              output: JSON.stringify(resultObj),
            },
          })
        );
        this.dc.send(JSON.stringify({ type: 'response.create' }));
      }
    } else if (type === 'error') {
      const msg = ev?.error?.message || 'Lỗi OpenAI Realtime';
      this.callbacks.onError?.(msg);
    }
  }

  public sendText(text: string, interruptCurrent = true): boolean {
    if (!this.dc || this.dc.readyState !== 'open' || !text.trim()) return false;
    try {
      if (interruptCurrent) {
        this.dc.send(JSON.stringify({ type: 'response.cancel' }));
        this.currentModelText = '';
      }
      this.dc.send(
        JSON.stringify({
          type: 'conversation.item.create',
          item: {
            type: 'message',
            role: 'user',
            content: [{ type: 'input_text', text: text.trim() }],
          },
        })
      );
      this.dc.send(JSON.stringify({ type: 'response.create' }));
      return true;
    } catch { return false; }
  }

  public sendVideoFrame(_base64Jpeg: string): boolean {
    // OpenAI Realtime WebRTC tập trung vào giọng nói độ trễ siêu thấp;
    // để nhìn Camera thời gian thực liên tục, khuyên dùng nhà cung cấp Gemini Live.
    return false;
  }

  public async disconnect(): Promise<void> {
    this.isDisconnecting = true;
    this.isConnected = false;
    this.callbacks.onSpeakingChange?.(false);
    if (this.meterTimer !== null) { window.clearInterval(this.meterTimer); this.meterTimer = null; }
    if (this.meterCtx) { try { await this.meterCtx.close(); } catch {} this.meterCtx = null; }
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.dc = null;
    this.pc = null;
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      this.micStream = null;
    }
    this.micTrack = null;
    if (this.audioEl) { this.audioEl.srcObject = null; }
    this.isDisconnecting = false;
    this.callbacks.onStateChange?.('idle');
  }
}
