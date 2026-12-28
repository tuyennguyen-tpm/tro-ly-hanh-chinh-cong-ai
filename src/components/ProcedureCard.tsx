import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  ExternalLink,
  HelpCircle,
  List,
  MapPin,
  MessageCircleQuestion,
  Mic,
  Navigation,
  Printer,
  RotateCcw,
  Shield,
  Square,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import type { KioskConfig, ProcedureItem } from '../types';
import { CATEGORY_LABELS } from '../data/defaultProcedures';
import { PROCEDURE_INTERVIEWS, type InterviewOption } from '../data/procedureInterviews';
import { speakVietnamese, stopSpeaking } from '../services/simpleSpeech';

interface ProcedureCardProps {
  procedure: ProcedureItem;
  config: KioskConfig;
  stepIndex: number;
  onStepChange: (idx: number) => void;
  liveSubtitle: string;
  isLive: boolean;
  isSpeaking: boolean;
  onClose?: () => void;
  onAskFollowUp: (text: string) => void;
  onSendPhotoQuestion: (base64Jpeg: string, promptText: string) => void;
  onOpenVoiceMic: () => void;
}

export const ProcedureCard: React.FC<ProcedureCardProps> = ({
  procedure,
  config,
  stepIndex,
  onStepChange,
  liveSubtitle,
  isLive,
  isSpeaking,
  onClose,
  onAskFollowUp,
  onSendPhotoQuestion,
  onOpenVoiceMic,
}) => {
  const interviewQuestions = PROCEDURE_INTERVIEWS[procedure.id] || [];
  const hasInterview = interviewQuestions.length > 0;

  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'interview' | 'wizard' | 'overview'>(
    hasInterview ? 'interview' : 'wizard'
  );
  const [answers, setAnswers] = useState<InterviewOption[]>([]);
  const [readingNow, setReadingNow] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoNote, setPhotoNote] = useState<string>('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    stopSpeaking();
    setReadingNow(false);
    setChecked({});
    setAnswers([]);
    setPhotoPreview('');
    setPhotoNote('');
    setViewMode((PROCEDURE_INTERVIEWS[procedure.id] || []).length > 0 ? 'interview' : 'wizard');
  }, [procedure.id]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const cat = CATEGORY_LABELS[procedure.category];
  const isNationalPortal = /^https?:\/\/dichvucong\.gov\.vn\/?/i.test(procedure.onlineUrl);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&data=${encodeURIComponent(procedure.onlineUrl)}`;

  const totalSteps = Math.max(1, procedure.steps.length);
  const safeStep = Math.min(Math.max(0, stepIndex), totalSteps - 1);
  const rawStepText = procedure.steps[safeStep] || '';
  const cleanStepText = rawStepText.replace(/^Bước\s*\d+\s*:\s*/i, '');
  const progressPct = Math.round(((safeStep + 1) / totalSteps) * 100);
  const isFirstStep = safeStep === 0;
  const isLastStep = safeStep >= totalSteps - 1;

  const interviewDone = hasInterview && answers.length >= interviewQuestions.length;
  const currentQuestion = hasInterview && !interviewDone ? interviewQuestions[answers.length] : null;
  const extraDocs = Array.from(new Set(answers.map((a) => a.extraDoc).filter(Boolean) as string[]));
  const extraTips = answers.map((a) => a.tip).filter(Boolean) as string[];
  const mergedDocs = Array.from(new Set([...extraDocs, ...procedure.documents]));

  const toggleReadAloud = (text: string) => {
    if (readingNow) {
      stopSpeaking();
      setReadingNow(false);
      return;
    }
    const ok = speakVietnamese(text, () => setReadingNow(false));
    setReadingNow(ok);
  };

  const handleCopyKeyword = async () => {
    try {
      await navigator.clipboard.writeText(procedure.title);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = procedure.title;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const askCurrentStep = (question: string) => {
    onAskFollowUp(
      `Tôi đang tự khai báo thủ tục "${procedure.title}", đang dừng ở Bước ${safeStep + 1}/${totalSteps}: "${cleanStepText}". ${question} (Hãy trả lời thật ngắn gọn, dễ hiểu từng ý để tôi làm theo ngay.)`
    );
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoNote('Đang nén ảnh để gửi Trợ lý AI xem...');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không đọc được ảnh'));
        reader.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('Ảnh không hợp lệ'));
        im.src = dataUrl;
      });
      const maxDim = 800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(120, Math.round(img.width * scale));
      const h = Math.max(120, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Lỗi xử lý ảnh');
      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL('image/jpeg', 0.72);
      const base64 = compressed.split(',')[1] || '';
      setPhotoPreview(compressed);

      if ((config.aiProvider || 'gemini') === 'openai') {
        setPhotoNote('Để AI đọc trực tiếp ảnh chụp, hãy chuyển sang Gemini Live trong mục Quản trị (⚙️) nhé!');
        return;
      }

      const contextText =
        viewMode === 'wizard'
          ? `Tôi đang làm thủ tục "${procedure.title}" ở Bước ${safeStep + 1}/${totalSteps}: "${cleanStepText}".`
          : `Tôi đang cần hỗ trợ thủ tục "${procedure.title}".`;
      onSendPhotoQuestion(
        base64,
        `${contextText} Hãy nhìn ảnh tôi vừa chụp (tờ giấy hoặc màn hình đang vướng) và nói thật ngắn gọn, dễ hiểu cho người lớn tuổi biết tôi đang thấy gì và cần bấm/điền vào đâu tiếp theo. Không đọc to số CCCD nhạy cảm nếu thấy.`
      );
      setPhotoNote('✅ Đã gửi ảnh cho Trợ lý AI — chờ nghe câu trả lời ngay bên dưới!');
    } catch (err: any) {
      setPhotoNote(`Không gửi được ảnh: ${err?.message || err}`);
    }
  };

  const handlePrint = (useTailored = false) => {
    const win = window.open('', '_blank');
    if (!win) return;
    const docsList = useTailored ? mergedDocs : procedure.documents;
    const docsHtml = docsList.map((d) => `<li>☐ ${d}</li>`).join('');
    const tipsHtml =
      useTailored && extraTips.length > 0
        ? `<h2>Lưu ý riêng theo tình huống của bạn</h2><ul>${extraTips.map((t) => `<li>${t}</li>`).join('')}</ul>`
        : '';
    const stepsHtml = procedure.steps.map((s) => `<li>${s}</li>`).join('');
    win.document.write(`
      <!doctype html><html lang="vi"><head><meta charset="utf-8" />
      <title>${procedure.title}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; line-height: 1.5; }
        h1 { font-size: 20px; color: #0b4ea2; margin: 0 0 6px; }
        .meta { background: #f1f5f9; padding: 10px 14px; border-radius: 8px; margin: 12px 0; font-size: 13px; }
        h2 { font-size: 15px; margin: 16px 0 6px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
        ul, ol { margin: 6px 0; padding-left: 20px; font-size: 13px; }
        .qr { margin-top: 16px; display: flex; align-items: center; gap: 14px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
      </style></head><body>
      <div style="font-size:12px;color:#475569">${config.unitName} — ${config.locality}</div>
      <h1>${procedure.title}</h1>
      <div class="meta">
        <div><strong>Nơi thực hiện:</strong> ${procedure.counter} — ${procedure.location}</div>
        <div><strong>Giờ tiếp dân:</strong> ${config.officeHours}</div>
        <div><strong>Lệ phí:</strong> ${procedure.fee}</div>
        <div><strong>Thời gian giải quyết:</strong> ${procedure.processingTime}</div>
      </div>
      <h2>Giấy tờ cần mang theo</h2>
      <ul style="list-style:none;padding-left:4px">${docsHtml}</ul>
      ${tipsHtml}
      <h2>Các bước thực hiện</h2>
      <ol>${stepsHtml}</ol>
      <div class="qr">
        <img src="${qrUrl}" width="110" height="110" alt="QR" />
        <div style="font-size:12px">
          <strong>Quét mã QR để người nhà/cán bộ mở Cổng Dịch vụ công:</strong><br/>
          ${procedure.onlineUrl}<br/>
          Hỗ trợ: ${config.supportPhone}
        </div>
      </div>
      <script>window.onload=function(){window.print();}</script>
      </body></html>
    `);
    win.document.close();
  };

  const renderPhotoHelper = () => (
    <div className="photo-help-box">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={(e) => void handlePhotoSelected(e)}
      />
      <button
        type="button"
        className="btn-photo-ask"
        onClick={() => photoInputRef.current?.click()}
      >
        <Camera size={18} />
        <span>Chụp ảnh chỗ đang vướng để AI chỉ</span>
      </button>
      <div className="photo-safe-tip">
        🔒 Chỉ chụp tờ hướng dẫn hoặc màn hình đang vướng — tránh chụp lộ mật khẩu VNeID.
      </div>
      {photoPreview && (
        <div className="photo-preview-row">
          <img src={photoPreview} alt="Ảnh vừa chụp" className="photo-thumb" />
          <div className="photo-note-txt">{photoNote}</div>
        </div>
      )}
      {!photoPreview && photoNote && <div className="photo-note-txt">{photoNote}</div>}
    </div>
  );

  const summaryReadText = `Phiếu hướng dẫn thủ tục ${procedure.title}. Nơi làm: ${procedure.counter}, tại ${procedure.location}. Lệ phí: ${procedure.fee}. Thời gian: ${procedure.processingTime}. Giấy tờ cần mang theo gồm: ${mergedDocs.join('. ')}. ${extraTips.length ? 'Lưu ý thêm: ' + extraTips.join('. ') : ''}`;

  return (
    <div className="proc-card">
      {/* Header */}
      <div className="proc-head">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '5px' }}>
            {onClose && (
              <button type="button" className="btn-back-icons" onClick={onClose} title="Quay lại bảng biểu tượng">
                <ArrowLeft size={14} /> Chọn mục khác
              </button>
            )}
            <span className="proc-cat" style={{ background: cat.color, marginBottom: 0 }}>
              {cat.icon} {cat.label}
            </span>
          </div>
          <h3>{procedure.title}</h3>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
          <button type="button" className="icon-btn" onClick={() => handlePrint(interviewDone)} title="In phiếu hướng dẫn">
            <Printer size={16} />
          </button>
          {onClose && (
            <button type="button" className="icon-btn" onClick={onClose} title="Đóng">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switch */}
      <div className={`proc-view-tabs ${hasInterview ? 'three-tabs' : ''}`}>
        {hasInterview && (
          <button
            type="button"
            className={viewMode === 'interview' ? 'active' : ''}
            onClick={() => { stopSpeaking(); setReadingNow(false); setViewMode('interview'); }}
          >
            <MessageCircleQuestion size={14} /> Hỏi nhanh
          </button>
        )}
        <button
          type="button"
          className={viewMode === 'wizard' ? 'active' : ''}
          onClick={() => { stopSpeaking(); setReadingNow(false); setViewMode('wizard'); }}
        >
          <Navigation size={14} /> Từng bước
        </button>
        <button
          type="button"
          className={viewMode === 'overview' ? 'active' : ''}
          onClick={() => { stopSpeaking(); setReadingNow(false); setViewMode('overview'); }}
        >
          <List size={14} /> Toàn bộ &amp; QR
        </button>
      </div>

      {viewMode === 'interview' && hasInterview ? (
        <div className="interview-wrap">
          {!interviewDone && currentQuestion ? (
            <>
              <div className="wizard-progress">
                <div className="wizard-progress-head">
                  <strong>Câu hỏi {answers.length + 1} / {interviewQuestions.length}</strong>
                  <span>Chạm 1 nút to bên dưới</span>
                </div>
                <div className="wizard-track">
                  <div
                    className="wizard-fill"
                    style={{ width: `${Math.round(((answers.length + 1) / interviewQuestions.length) * 100)}%`, background: cat.color }}
                  />
                </div>
              </div>

              <div className="interview-q-box" style={{ borderColor: cat.color }}>
                <div className="interview-q-text">{currentQuestion.question}</div>
                <button
                  type="button"
                  className={`btn-read-aloud ${readingNow ? 'speaking' : ''}`}
                  onClick={() =>
                    toggleReadAloud(
                      `${currentQuestion.question} Có các lựa chọn: ${currentQuestion.options.map((o) => o.label).join(', hoặc ')}`
                    )
                  }
                >
                  {readingNow ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  <span>{readingNow ? 'Dừng đọc' : 'Đọc to câu hỏi này'}</span>
                </button>
              </div>

              <div className="interview-options">
                {currentQuestion.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    className="interview-opt-btn"
                    onClick={() => {
                      stopSpeaking();
                      setReadingNow(false);
                      setAnswers((prev) => [...prev, opt]);
                    }}
                  >
                    <span className="opt-emoji">{opt.emoji}</span>
                    <span className="opt-label">{opt.label}</span>
                    <ArrowRight size={18} color="#64748b" />
                  </button>
                ))}
              </div>

              {answers.length > 0 && (
                <button
                  type="button"
                  className="btn-nav-prev"
                  onClick={() => setAnswers((prev) => prev.slice(0, -1))}
                >
                  <ArrowLeft size={16} /> Quay lại câu trước
                </button>
              )}

              {renderPhotoHelper()}
            </>
          ) : (
            <div className="interview-result">
              <div className="result-banner">
                <CheckCircle2 size={24} color="#059669" />
                <div>
                  <strong>PHIẾU HƯỚNG DẪN DÀNH CHO BÁC</strong>
                  <span>Chỉ cần làm đúng theo danh sách dưới đây là xong!</span>
                </div>
              </div>

              <div className="result-read-row">
                <button
                  type="button"
                  className={`btn-read-aloud ${readingNow ? 'speaking' : ''}`}
                  onClick={() => toggleReadAloud(summaryReadText)}
                >
                  {readingNow ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  <span>{readingNow ? 'Dừng đọc' : 'Đọc to phiếu này'}</span>
                </button>
                <button
                  type="button"
                  className="btn-soft"
                  onClick={() => { setAnswers([]); stopSpeaking(); setReadingNow(false); }}
                >
                  <RotateCcw size={14} /> Hỏi lại
                </button>
              </div>

              <div className="proc-meta-grid">
                <div className="meta-item"><MapPin size={16} /> <span><strong>Đi tới quầy:</strong> {procedure.counter} ({procedure.location})</span></div>
                <div className="meta-item"><Clock size={16} /> <span><strong>Thời gian:</strong> {procedure.processingTime}</span></div>
                <div className="meta-item"><Wallet size={16} /> <span><strong>Lệ phí:</strong> {procedure.fee}</span></div>
              </div>

              {extraTips.length > 0 && (
                <div className="result-tips-box">
                  <h4>💡 Lưu ý riêng cho trường hợp của bác</h4>
                  <ul>
                    {extraTips.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="proc-section">
                <h4>📄 Giấy tờ cần cầm sẵn trên tay (chạm để đánh dấu)</h4>
                <div className="checklist">
                  {mergedDocs.map((doc, idx) => {
                    const done = Boolean(checked[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`check-row ${done ? 'done' : ''}`}
                        onClick={() => setChecked((p) => ({ ...p, [idx]: !p[idx] }))}
                      >
                        {done ? <CheckSquare size={17} color="#059669" /> : <Square size={17} color="#64748b" />}
                        <span>{doc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {renderPhotoHelper()}

              {liveSubtitle && (
                <div className="step-ai-answer">
                  <strong>🤖 {config.assistantName}:</strong> {liveSubtitle}
                </div>
              )}

              <div className="result-actions">
                <button type="button" className="btn-nav-done" onClick={() => handlePrint(true)}>
                  <Printer size={17} /> In phiếu đưa cán bộ
                </button>
                <button
                  type="button"
                  className="btn-nav-next"
                  onClick={() => {
                    onStepChange(0);
                    setViewMode('wizard');
                  }}
                >
                  <Navigation size={16} /> Xem từng bước làm
                </button>
              </div>

              <div className="proc-footer">
                <img src={qrUrl} alt="QR Dịch vụ công" className="proc-qr" />
                <div className="proc-qr-info">
                  <strong>Mã QR cho con cháu / cán bộ quét hộ</strong>
                  <div className="muted-sm">{procedure.onlineUrl}</div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                    <a href={procedure.onlineUrl} target="_blank" rel="noreferrer" className="btn-link">
                      <ExternalLink size={14} /> Mở Cổng DVC
                    </a>
                    <button type="button" className="btn-soft" onClick={() => void handleCopyKeyword()}>
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      {copied ? 'Đã chép!' : 'Chép tên thủ tục'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : viewMode === 'wizard' ? (
        <div className="wizard-wrap">
          {/* Progress Bar + Dots */}
          <div className="wizard-progress">
            <div className="wizard-progress-head">
              <strong>Bước {safeStep + 1} / {totalSteps}</strong>
              <span>{progressPct}% hoàn thành</span>
            </div>
            <div className="wizard-track">
              <div className="wizard-fill" style={{ width: `${progressPct}%`, background: cat.color }} />
            </div>
            <div className="wizard-dots">
              {procedure.steps.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`wizard-dot ${idx === safeStep ? 'active' : ''} ${idx < safeStep ? 'done' : ''}`}
                  style={idx === safeStep ? { background: cat.color, borderColor: cat.color } : undefined}
                  onClick={() => onStepChange(idx)}
                  title={`Chuyển tới Bước ${idx + 1}`}
                >
                  {idx < safeStep ? '✓' : idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Active Step Card */}
          <div className="wizard-step-box" style={{ borderColor: cat.color }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div className="wizard-step-badge" style={{ background: cat.color }}>
                BƯỚC {safeStep + 1}
              </div>
              <button
                type="button"
                className={`btn-read-aloud compact ${readingNow ? 'speaking' : ''}`}
                onClick={() => toggleReadAloud(`Bước ${safeStep + 1}. ${cleanStepText}`)}
              >
                {readingNow ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{readingNow ? 'Dừng đọc' : 'Đọc to bước này'}</span>
              </button>
            </div>
            <p className="wizard-step-text">{cleanStepText}</p>

            {/* Quick actions right inside the step */}
            <div className="wizard-action-row">
              <a href={procedure.onlineUrl} target="_blank" rel="noreferrer" className="btn-link">
                <ExternalLink size={14} /> {isNationalPortal ? 'Mở DVC Quốc gia' : 'Mở cổng khai báo'}
              </a>
              <button type="button" className="btn-soft" onClick={() => void handleCopyKeyword()}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Đã chép tên thủ tục!' : 'Chép tên thủ tục'}
              </button>
            </div>
          </div>

          {/* Show checklist on Step 1 */}
          {isFirstStep && (
            <div className="proc-section">
              <h4>📄 Giấy tờ cần cầm sẵn trên tay (chạm để đánh dấu)</h4>
              <div className="checklist">
                {procedure.documents.map((doc, idx) => {
                  const done = Boolean(checked[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`check-row ${done ? 'done' : ''}`}
                      onClick={() => setChecked((p) => ({ ...p, [idx]: !p[idx] }))}
                    >
                      {done ? <CheckSquare size={16} color="#059669" /> : <Square size={16} color="#64748b" />}
                      <span>{doc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {renderPhotoHelper()}

          {/* Contextual Ask-AI Box */}
          <div className="step-ai-box">
            <div className="step-ai-head">
              <HelpCircle size={16} />
              <strong>Chưa rõ bước {safeStep + 1}? Hỏi {config.assistantName} ngay!</strong>
            </div>

            <div className="step-ai-buttons">
              <button
                type="button"
                className="btn-ask-step"
                onClick={() => askCurrentStep('Tôi không hiểu bước này phải bấm vào đâu và làm thế nào?')}
              >
                ❓ Không hiểu bước này?
              </button>
              <button
                type="button"
                className="btn-mic-step"
                onClick={onOpenVoiceMic}
              >
                <Mic size={15} /> {isLive ? (isSpeaking ? 'AI đang nói...' : 'Nói câu hỏi trực tiếp') : 'Bật Mic hỏi trực tiếp'}
              </button>
            </div>

            <div className="step-quick-chips">
              <button
                type="button"
                className="quick-chip"
                onClick={() => askCurrentStep('Bước này hay bị sai sót gì và cần lưu ý điều gì?')}
              >
                ⚠️ Lưu ý dễ sai
              </button>
              <button
                type="button"
                className="quick-chip"
                onClick={() => askCurrentStep('Nếu tôi thiếu giấy tờ hoặc không có điện thoại/VNeID thì xử lý thế nào?')}
              >
                🪪 Thiếu giấy tờ thì sao?
              </button>
              <button
                type="button"
                className="quick-chip"
                onClick={() => askCurrentStep('Lệ phí và thời gian giải quyết cụ thể của thủ tục này là bao lâu?')}
              >
                💰 Lệ phí &amp; thời gian
              </button>
            </div>

            {liveSubtitle && (
              <div className="step-ai-answer">
                <strong>🤖 {config.assistantName}:</strong> {liveSubtitle}
              </div>
            )}
          </div>

          {/* Big Prev / Next navigation */}
          <div className="wizard-nav">
            <button
              type="button"
              className="btn-nav-prev"
              disabled={isFirstStep}
              onClick={() => onStepChange(safeStep - 1)}
            >
              <ArrowLeft size={16} /> Bước trước
            </button>
            {isLastStep ? (
              <button
                type="button"
                className="btn-nav-done"
                onClick={() => setViewMode('overview')}
              >
                <CheckCircle2 size={16} /> Hoàn tất • Xem QR &amp; Phiếu
              </button>
            ) : (
              <button
                type="button"
                className="btn-nav-next"
                onClick={() => onStepChange(safeStep + 1)}
              >
                Đã xong • Bước tiếp <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="proc-meta-grid">
            <div className="meta-item"><MapPin size={15} /> <span><strong>Nơi làm:</strong> {procedure.counter} ({procedure.location})</span></div>
            <div className="meta-item"><Clock size={15} /> <span><strong>Thời gian:</strong> {procedure.processingTime}</span></div>
            <div className="meta-item"><Wallet size={15} /> <span><strong>Lệ phí:</strong> {procedure.fee}</span></div>
          </div>

          <div className="proc-section">
            <h4>📄 Giấy tờ cần chuẩn bị (chạm để đánh dấu)</h4>
            <div className="checklist">
              {procedure.documents.map((doc, idx) => {
                const done = Boolean(checked[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`check-row ${done ? 'done' : ''}`}
                    onClick={() => setChecked((p) => ({ ...p, [idx]: !p[idx] }))}
                  >
                    {done ? <CheckSquare size={16} color="#059669" /> : <Square size={16} color="#64748b" />}
                    <span>{doc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="proc-section">
            <h4>🧭 Các bước thực hiện (chạm vào bước để mở hướng dẫn chi tiết)</h4>
            <div className="steps-list">
              {procedure.steps.map((st, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="step-row step-row-btn"
                  onClick={() => {
                    onStepChange(idx);
                    setViewMode('wizard');
                  }}
                >
                  <span className="step-num" style={{ background: cat.color }}>{idx + 1}</span>
                  <span>{st.replace(/^Bước\s*\d+\s*:\s*/i, '')}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="proc-footer">
            <img src={qrUrl} alt="QR Dịch vụ công" className="proc-qr" />
            <div className="proc-qr-info">
              <strong>Quét mã QR để làm online trên điện thoại</strong>
              <div className="muted-sm">{procedure.onlineUrl}</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                <a href={procedure.onlineUrl} target="_blank" rel="noreferrer" className="btn-link">
                  <ExternalLink size={14} /> {isNationalPortal ? 'Mở DVC Quốc gia' : 'Mở trang nộp hồ sơ'}
                </a>
                {!isNationalPortal && (
                  <a href="https://dichvucong.gov.vn/" target="_blank" rel="noreferrer" className="btn-soft">
                    <ExternalLink size={14} /> DVC Quốc gia
                  </a>
                )}
                <button type="button" className="btn-soft" onClick={() => void handleCopyKeyword()}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Đã chép tên thủ tục!' : 'Chép từ khóa tìm'}
                </button>
                <button
                  type="button"
                  className="btn-soft"
                  onClick={() => onAskFollowUp(`Hãy hướng dẫn chi tiết từng bước dễ hiểu nhất cho thủ tục "${procedure.title}", đặc biệt lưu ý giấy tờ dễ bị thiếu.`)}
                >
                  🔊 Nghe AI đọc hướng dẫn
                </button>
              </div>
              <div className="dvc-safe-note">
                <Shield size={13} />
                <span>
                  Vào mục <strong>Thủ tục hành chính</strong> trên cổng rồi dán từ khóa vừa chép. Đăng nhập <strong>VNeID</strong> trực tiếp trên trang chính thức <strong>dichvucong.gov.vn</strong> — không nhập mật khẩu tại đây. Tổng đài DVC: <strong>18001096</strong>.
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
