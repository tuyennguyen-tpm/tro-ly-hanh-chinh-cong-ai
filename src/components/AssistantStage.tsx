import React, { useEffect, useRef, useState } from 'react';
import { Camera, Eye, Languages, Mic, ShieldCheck, UserCheck } from 'lucide-react';
import type { KioskConfig } from '../types';
import { getVietnamTimeInfo } from '../services/geminiLive';
import type { PresenceResult } from '../services/facePresence';

interface AssistantStageProps {
  config: KioskConfig;
  isLive: boolean;
  isSpeaking: boolean;
  micLevel: number;
  liveSubtitle: string;
  userSubtitle: string;
  simliConnected: boolean;
  simliStatus: string;
  cameraStream: MediaStream | null;
  presence: PresenceResult;
  citizenVideoRef: React.RefObject<HTMLVideoElement | null>;
  webrtcVideoRef: React.RefObject<HTMLVideoElement | null>;
  webrtcAudioRef: React.RefObject<HTMLAudioElement | null>;
}

const ClockBadge: React.FC = React.memo(() => {
  const [info, setInfo] = useState(() => getVietnamTimeInfo());
  useEffect(() => {
    const id = window.setInterval(() => setInfo(getVietnamTimeInfo()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="clock-badge" title="Giờ Việt Nam (GMT+7)">
      🕒 {info.time} • {info.date}
    </span>
  );
});

export const AssistantStage: React.FC<AssistantStageProps> = React.memo(({
  config,
  isLive,
  isSpeaking,
  micLevel,
  liveSubtitle,
  userSubtitle,
  simliConnected,
  simliStatus,
  cameraStream,
  presence,
  citizenVideoRef,
  webrtcVideoRef,
  webrtcAudioRef,
}) => {
  const idleVideoRef = useRef<HTMLVideoElement | null>(null);
  const speakVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!citizenVideoRef.current) return;
    citizenVideoRef.current.srcObject = cameraStream;
    if (cameraStream) citizenVideoRef.current.play().catch(() => {});
  }, [cameraStream]);

  useEffect(() => {
    if (isSpeaking) {
      speakVideoRef.current?.play().catch(() => {});
      if (idleVideoRef.current && config.speakingVideoUrl) {
        try { idleVideoRef.current.pause(); } catch {}
      }
    } else {
      if (speakVideoRef.current) {
        try { speakVideoRef.current.pause(); } catch {}
      }
      idleVideoRef.current?.play().catch(() => {});
    }
  }, [isSpeaking, config.idleVideoUrl, config.speakingVideoUrl]);

  const showMcVisual = config.mcMode !== 'off';
  const hasDualVideos = Boolean(config.idleVideoUrl.trim() || config.speakingVideoUrl.trim());
  const isInterpreter = config.appMode === 'interpreter';
  const orbScale = 1 + Math.min(0.18, micLevel * 0.22);

  return (
    <div className={`stage-card ${isInterpreter ? 'interpreter-theme' : ''}`}>
      <audio ref={webrtcAudioRef} autoPlay playsInline style={{ display: 'none' }} />

      {/* Top status bar */}
      <div className="stage-topbar">
        <div className="stage-status-group">
          <span className={`live-pill ${isLive ? 'on' : ''}`}>
            <span className="dot" />
            {isLive ? 'ĐANG PHỤC VỤ' : 'SẴN SÀNG'}
          </span>
          <span className="mode-badge">
            {isInterpreter ? <><Languages size={13} /> PHIÊN DỊCH 2 CHIỀU</> : <><ShieldCheck size={13} /> HƯỚNG DẪN THỦ TỤC</>}
          </span>
          <span className="mode-badge">
            {(config.aiProvider || 'gemini') === 'openai' ? '🟢 ChatGPT' : '🔵 Gemini'}
          </span>
        </div>
        <ClockBadge />
      </div>

      {/* Main Avatar / Orb Area */}
      <div className="stage-visual">
        {/* Simli HD Video */}
        <video
          ref={webrtcVideoRef}
          autoPlay
          playsInline
          muted
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center top',
            opacity: showMcVisual && simliConnected ? 1 : 0,
            transition: 'opacity 220ms ease',
            zIndex: 3,
          }}
        />

        {/* Dual-Video 0đ */}
        {showMcVisual && !simliConnected && config.mcMode === 'dual_video' && hasDualVideos && (
          <>
            {config.idleVideoUrl && (
              <video
                ref={idleVideoRef}
                src={config.idleVideoUrl}
                autoPlay={!isSpeaking}
                loop
                muted
                playsInline
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center top',
                  opacity: isSpeaking && config.speakingVideoUrl ? 0 : 1,
                  transition: 'opacity 180ms ease',
                  zIndex: 2,
                }}
              />
            )}
            {config.speakingVideoUrl && (
              <video
                ref={speakVideoRef}
                src={config.speakingVideoUrl}
                autoPlay={isSpeaking}
                loop
                muted
                playsInline
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center top',
                  opacity: isSpeaking || !config.idleVideoUrl ? 1 : 0,
                  transition: 'opacity 180ms ease',
                  zIndex: 2,
                }}
              />
            )}
          </>
        )}

        {/* Portrait Image */}
        {showMcVisual && !simliConnected && config.mcPortraitUrl && (config.mcMode === 'image' || !hasDualVideos) && (
          <img
            src={config.mcPortraitUrl}
            alt={config.assistantName}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top',
              zIndex: 2,
            }}
          />
        )}

        {/* Voice Orb (mặc định khi tắt MC hoặc dự phòng siêu nhanh 0đ) */}
        {(!showMcVisual || (!simliConnected && !hasDualVideos && !config.mcPortraitUrl)) && (
          <div className="voice-orb-wrap">
            <div
              className={`voice-orb ${isSpeaking ? 'speaking' : ''} ${isInterpreter ? 'interpreter' : ''}`}
              style={{ transform: isLive && !isSpeaking ? `scale(${orbScale})` : undefined }}
            >
              {isInterpreter ? <Languages size={54} color="#fff" /> : <Mic size={54} color="#fff" />}
            </div>
            <div className="orb-caption">
              {isLive
                ? isSpeaking
                  ? `${config.assistantName} đang trả lời...`
                  : config.noiseMode === 'push_to_talk'
                    ? 'Hãy bấm giữ nút "Nói" để đặt câu hỏi'
                    : presence.personInFront || !cameraStream || !config.cameraFocusGateEnabled
                      ? 'Đang lắng nghe bạn...'
                      : 'Chờ người đứng gần trước màn hình...'
                : 'Bấm "Bắt đầu trò chuyện" để hỏi bằng giọng nói'}
            </div>
          </div>
        )}

        {/* Camera công dân thu nhỏ góc phải */}
        {cameraStream && (
          <div className="citizen-cam-pip">
            <video ref={citizenVideoRef} autoPlay muted playsInline />
            <div className={`presence-tag ${presence.personInFront ? 'active' : ''}`}>
              {presence.personInFront ? (
                <><UserCheck size={11} /> Đang nghe bạn</>
              ) : (
                <><Camera size={11} /> Chờ đối diện</>
              )}
            </div>
            {config.cameraVisionEnabled && isLive && (
              <div className="vision-tag">
                <Eye size={10} />{' '}
                {(config.aiProvider || 'gemini') === 'openai'
                  ? 'Đổi sang Gemini để nhìn'
                  : 'AI đang nhìn bạn'}
              </div>
            )}
          </div>
        )}

        {/* MC name badge */}
        <div className="stage-mc-label">
          <span>{config.assistantName}</span>
          {showMcVisual && simliConnected && <span className="tag-ok">• SIMLI HD</span>}
          {showMcVisual && !simliConnected && simliStatus && isLive && (
            <span className="tag-warn">• {simliStatus.slice(0, 28)}</span>
          )}
        </div>
      </div>

      {/* Live Bilingual / Dialogue Subtitle Bar */}
      <div className="stage-subtitles">
        {isLive && (
          <div className="mic-meter-row">
            <span className="mic-meter-label">
              {micLevel > 0.06 ? '🟢 Đang thu giọng bạn' : '🎙️ Tín hiệu Micro'}
            </span>
            <div className="mic-meter-track">
              <div
                className="mic-meter-fill"
                style={{ width: `${Math.min(100, Math.round(micLevel * 100))}%` }}
              />
            </div>
          </div>
        )}
        {userSubtitle && (
          <div className="sub-line user">
            <strong>Bạn nói:</strong> {userSubtitle}
          </div>
        )}
        <div className="sub-line ai">
          {liveSubtitle ||
            (isInterpreter
              ? 'Chế độ Phiên dịch 2 chiều đã sẵn sàng — Người nước ngoài nói ngoại ngữ sẽ tự dịch sang tiếng Việt và ngược lại.'
              : `Xin chào quý công dân! Hãy hỏi bất kỳ thủ tục hành chính nào, ${config.assistantName} sẽ hướng dẫn từng bước rõ ràng.`)}
        </div>
      </div>
    </div>
  );
});
