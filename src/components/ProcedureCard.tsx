import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  ExternalLink,
  HelpCircle,
  List,
  MapPin,
  Mic,
  Navigation,
  Printer,
  Shield,
  Square,
  Wallet,
  X,
} from 'lucide-react';
import type { KioskConfig, ProcedureItem } from '../types';
import { CATEGORY_LABELS } from '../data/defaultProcedures';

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
  onOpenVoiceMic,
}) => {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'wizard' | 'overview'>('wizard');

  useEffect(() => {
    setChecked({});
    setViewMode('wizard');
  }, [procedure.id]);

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

  const handlePrint = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    const docsHtml = procedure.documents.map((d) => `<li>☐ ${d}</li>`).join('');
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
      <h2>Các bước thực hiện</h2>
      <ol>${stepsHtml}</ol>
      <div class="qr">
        <img src="${qrUrl}" width="110" height="110" alt="QR" />
        <div style="font-size:12px">
          <strong>Quét mã QR để mở Cổng Dịch vụ công:</strong><br/>
          ${procedure.onlineUrl}<br/>
          Hỗ trợ: ${config.supportPhone}
        </div>
      </div>
      <script>window.onload=function(){window.print();}</script>
      </body></html>
    `);
    win.document.close();
  };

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
          <button type="button" className="icon-btn" onClick={handlePrint} title="In phiếu hướng dẫn">
            <Printer size={16} />
          </button>
          {onClose && (
            <button type="button" className="icon-btn" onClick={onClose} title="Đóng">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switch: Step-by-Step Wizard vs Overview */}
      <div className="proc-view-tabs">
        <button
          type="button"
          className={viewMode === 'wizard' ? 'active' : ''}
          onClick={() => setViewMode('wizard')}
        >
          <Navigation size={14} /> Khai báo từng bước
        </button>
        <button
          type="button"
          className={viewMode === 'overview' ? 'active' : ''}
          onClick={() => setViewMode('overview')}
        >
          <List size={14} /> Xem toàn bộ &amp; QR
        </button>
      </div>

      {viewMode === 'wizard' ? (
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
            <div className="wizard-step-badge" style={{ background: cat.color }}>
              BƯỚC {safeStep + 1}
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

          {/* Show checklist on Step 1 so citizen prepares documents immediately */}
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

          {/* Contextual Ask-AI Box ("Khai báo đến đâu không hiểu hỏi đến đó") */}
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

          {/* Big Prev / Next navigation for phone/tablet thumbs */}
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
