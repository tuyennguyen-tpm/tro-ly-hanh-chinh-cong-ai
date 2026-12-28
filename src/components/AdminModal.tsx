import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { KioskConfig, ProcedureItem, ServerConfigStatus } from '../types';
import { CATEGORY_LABELS } from '../data/defaultProcedures';

interface AdminModalProps {
  config: KioskConfig;
  serverStatus: ServerConfigStatus;
  onChange: (patch: Partial<KioskConfig>) => void;
  onClose: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  config,
  serverStatus,
  onChange,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(!config.adminPin);
  const [pinInput, setPinInput] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [tab, setTab] = useState<'general' | 'mc' | 'procedures'>('general');

  // Form thêm thủ tục mới
  const [pTitle, setPTitle] = useState('');
  const [pCat, setPCat] = useState<ProcedureItem['category']>('hotich');
  const [pCounter, setPCounter] = useState('');
  const [pFee, setPFee] = useState('Miễn lệ phí / Theo quy định');
  const [pTime, setPTime] = useState('Trong ngày làm việc');
  const [pDocs, setPDocs] = useState('');
  const [pSteps, setPSteps] = useState('');
  const [pUrl, setPUrl] = useState('https://dichvucong.gov.vn/');

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === (config.adminPin || '1234').trim()) {
      setUnlocked(true);
      setPinErr('');
    } else {
      setPinErr('Sai mã PIN quản trị (mặc định: 1234).');
    }
  };

  const addProcedure = () => {
    if (!pTitle.trim()) return;
    const item: ProcedureItem = {
      id: `proc_${Date.now()}`,
      code: `TT${config.procedures.length + 1}`,
      title: pTitle.trim(),
      category: pCat,
      shortDesc: pTitle.trim(),
      counter: pCounter.trim() || 'Bộ phận Một cửa',
      location: config.address,
      fee: pFee.trim(),
      processingTime: pTime.trim(),
      documents: pDocs.split('\n').map((x) => x.trim()).filter(Boolean),
      steps: pSteps.split('\n').map((x) => x.trim()).filter(Boolean),
      onlineUrl: pUrl.trim() || 'https://dichvucong.gov.vn/',
      keywords: pTitle.toLowerCase().split(/\s+/).filter((w) => w.length > 1),
    };
    onChange({ procedures: [item, ...config.procedures] });
    setPTitle('');
    setPCounter('');
    setPDocs('');
    setPSteps('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>⚙️ Quản trị Trợ lý Hành chính công AI</h3>
          <button type="button" className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        {!unlocked ? (
          <form onSubmit={handleUnlock} className="pin-gate">
            <p>Nhập mã PIN quản trị để chỉnh sửa đơn vị, API Key, MC Ảo và kho thủ tục địa phương:</p>
            <input
              type="password"
              className="ctrl-input"
              placeholder="Mã PIN (mặc định 1234)"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              autoFocus
            />
            {pinErr && <div className="err-text">{pinErr}</div>}
            <button type="submit" className="btn-primary">Mở khóa cài đặt</button>
          </form>
        ) : (
          <>
            <div className="modal-tabs">
              <button type="button" className={tab === 'general' ? 'active' : ''} onClick={() => setTab('general')}>Đơn vị &amp; Key</button>
              <button type="button" className={tab === 'mc' ? 'active' : ''} onClick={() => setTab('mc')}>MC Ảo &amp; Giọng</button>
              <button type="button" className={tab === 'procedures' ? 'active' : ''} onClick={() => setTab('procedures')}>Kho thủ tục ({config.procedures.length})</button>
            </div>

            <div className="modal-body">
              {tab === 'general' && (
                <div className="form-grid">
                  <label>Tên ứng dụng hiển thị
                    <input className="ctrl-input" value={config.unitName} onChange={(e) => onChange({ unitName: e.target.value })} />
                  </label>
                  <label>Địa phương / Đơn vị
                    <input className="ctrl-input" value={config.locality} onChange={(e) => onChange({ locality: e.target.value })} />
                  </label>
                  <label>Địa chỉ Bộ phận Một cửa / Nhà văn hóa
                    <input className="ctrl-input" value={config.address} onChange={(e) => onChange({ address: e.target.value })} />
                  </label>
                  <label>Giờ tiếp dân
                    <input className="ctrl-input" value={config.officeHours} onChange={(e) => onChange({ officeHours: e.target.value })} />
                  </label>
                  <label>Số điện thoại hỗ trợ
                    <input className="ctrl-input" value={config.supportPhone} onChange={(e) => onChange({ supportPhone: e.target.value })} />
                  </label>
                  <label>Mã PIN quản trị (để khóa cài đặt khi đặt Kiosk)
                    <input className="ctrl-input" value={config.adminPin} onChange={(e) => onChange({ adminPin: e.target.value })} />
                  </label>
                  <label>Chọn bộ não AI đàm thoại
                    <select
                      className="ctrl-input"
                      value={config.aiProvider || 'gemini'}
                      onChange={(e) => onChange({ aiProvider: e.target.value as KioskConfig['aiProvider'] })}
                    >
                      <option value="gemini">🔵 Gemini Live (Google) — Có nhìn Camera trực tiếp</option>
                      <option value="openai">🟢 ChatGPT Realtime (OpenAI) — Siêu mượt như người thật</option>
                    </select>
                  </label>
                  <div className="hint-box">
                    Khóa ẩn máy chủ Vercel — OpenAI: {serverStatus.hasOpenAi ? '✅ Đã gắn' : '⚪ Chưa gắn'} • Simli: {serverStatus.hasSimli ? '✅ Đã gắn' : '⚪ Chưa gắn'}
                  </div>
                  {(config.aiProvider || 'gemini') === 'gemini' ? (
                    <label>Gemini API Key (Google AI Studio — lưu riêng trình duyệt máy này)
                      <input
                        type="password"
                        className="ctrl-input"
                        placeholder="AIza..."
                        value={config.geminiApiKey}
                        onChange={(e) => onChange({ geminiApiKey: e.target.value })}
                      />
                    </label>
                  ) : (
                    <>
                      <label>OpenAI / ChatGPT API Key (bỏ trống nếu đã gắn trên Vercel)
                        <input
                          type="password"
                          className="ctrl-input"
                          placeholder="sk-..."
                          value={config.openaiApiKey || ''}
                          onChange={(e) => onChange({ openaiApiKey: e.target.value })}
                        />
                      </label>
                      <div className="two-col">
                        <label>Model ChatGPT Realtime
                          <select
                            className="ctrl-input"
                            value={config.openaiModel || 'gpt-4o-realtime-preview'}
                            onChange={(e) => onChange({ openaiModel: e.target.value })}
                          >
                            <option value="gpt-4o-realtime-preview">GPT-4o Realtime (Tốt nhất)</option>
                            <option value="gpt-4o-mini-realtime-preview">GPT-4o Mini Realtime (Tiết kiệm)</option>
                          </select>
                        </label>
                        <label>Giọng ChatGPT
                          <select
                            className="ctrl-input"
                            value={config.openaiVoice || 'coral'}
                            onChange={(e) => onChange({ openaiVoice: e.target.value as KioskConfig['openaiVoice'] })}
                          >
                            <option value="coral">Nữ — Coral (ấm, tự nhiên)</option>
                            <option value="shimmer">Nữ — Shimmer (nhẹ nhàng)</option>
                            <option value="sage">Nữ — Sage (trầm tĩnh)</option>
                            <option value="alloy">Trung tính — Alloy</option>
                            <option value="ash">Nam — Ash (ấm, rõ)</option>
                            <option value="echo">Nam — Echo</option>
                          </select>
                        </label>
                      </div>
                      <div className="hint-box">
                        💡 Mẹo: Khi dùng <strong>ChatGPT Realtime</strong>, tiếng trả lời siêu mượt (~0.3–0.6s). Để AI nhìn thấy giấy tờ trực tiếp qua Camera, chuyển sang <strong>Gemini Live</strong>.
                      </div>
                    </>
                  )}
                  <label>Ghi chú / Kiến thức bổ sung của địa phương
                    <textarea className="ctrl-input" rows={3} value={config.extraKnowledge} onChange={(e) => onChange({ extraKnowledge: e.target.value })} />
                  </label>
                </div>
              )}

              {tab === 'mc' && (
                <div className="form-grid">
                  <label>Tên trợ lý / MC
                    <input className="ctrl-input" value={config.assistantName} onChange={(e) => onChange({ assistantName: e.target.value })} />
                  </label>
                  <label>Giọng nói
                    <select className="ctrl-input" value={config.voiceName} onChange={(e) => onChange({ voiceName: e.target.value as KioskConfig['voiceName'] })}>
                      <option value="Aoede">Nữ — Aoede (ấm áp, truyền cảm)</option>
                      <option value="Kore">Nữ — Kore (rõ ràng, chuyên nghiệp)</option>
                      <option value="Puck">Nam — Puck (trẻ trung, năng động)</option>
                      <option value="Charon">Nam — Charon (trầm ấm, trang trọng)</option>
                    </select>
                  </label>
                  <label>Chế độ hiển thị hình ảnh MC
                    <select className="ctrl-input" value={config.mcMode} onChange={(e) => onChange({ mcMode: e.target.value as KioskConfig['mcMode'] })}>
                      <option value="off">Chỉ giọng nói (Siêu nhanh, 0đ, mượt nhất)</option>
                      <option value="simli_hd">MC Ảo Simli HD WebRTC (nhép môi thật)</option>
                      <option value="dual_video">2 Video Nghe &amp; Nói (.mp4 — miễn phí 0đ)</option>
                      <option value="image">Ảnh chân dung tĩnh</option>
                    </select>
                  </label>
                  <div className="hint-box">
                    Khóa ẩn Simli trên Vercel: {serverStatus.hasSimli ? '✅ Đã cấu hình' : '⚪ Chưa cài (có thể nhập trực tiếp bên dưới)'}
                  </div>
                  {config.mcMode === 'simli_hd' && (
                    <>
                      <label>Simli API Key (bỏ trống nếu đã gắn trên Vercel)
                        <input type="password" className="ctrl-input" value={config.simliApiKey} onChange={(e) => onChange({ simliApiKey: e.target.value })} />
                      </label>
                      <label>Simli Face ID
                        <input className="ctrl-input" value={config.simliFaceId} onChange={(e) => onChange({ simliFaceId: e.target.value })} />
                      </label>
                    </>
                  )}
                  {config.mcMode === 'dual_video' && (
                    <>
                      <label>Link Video Đang Nghe (.mp4)
                        <input className="ctrl-input" placeholder="https://.../nghe.mp4" value={config.idleVideoUrl} onChange={(e) => onChange({ idleVideoUrl: e.target.value })} />
                      </label>
                      <label>Link Video Đang Nói (.mp4)
                        <input className="ctrl-input" placeholder="https://.../noi.mp4" value={config.speakingVideoUrl} onChange={(e) => onChange({ speakingVideoUrl: e.target.value })} />
                      </label>
                    </>
                  )}
                  <label>Link ảnh chân dung MC dự phòng (.jpg/.png)
                    <input className="ctrl-input" placeholder="https://.../mc.jpg" value={config.mcPortraitUrl} onChange={(e) => onChange({ mcPortraitUrl: e.target.value })} />
                  </label>
                </div>
              )}

              {tab === 'procedures' && (
                <div className="form-grid">
                  <div className="hint-box">Thêm thủ tục riêng của địa phương — AI sẽ ưu tiên trả lời &amp; hiện thẻ hướng dẫn đúng theo danh sách này.</div>
                  <label>Tên thủ tục mới
                    <input className="ctrl-input" placeholder="VD: Xác nhận tình trạng hôn nhân" value={pTitle} onChange={(e) => setPTitle(e.target.value)} />
                  </label>
                  <div className="two-col">
                    <label>Nhóm
                      <select className="ctrl-input" value={pCat} onChange={(e) => setPCat(e.target.value as ProcedureItem['category'])}>
                        {(Object.keys(CATEGORY_LABELS) as ProcedureItem['category'][]).map((k) => (
                          <option key={k} value={k}>{CATEGORY_LABELS[k].label}</option>
                        ))}
                      </select>
                    </label>
                    <label>Quầy tiếp nhận
                      <input className="ctrl-input" placeholder="VD: Quầy số 2 - Hộ tịch" value={pCounter} onChange={(e) => setPCounter(e.target.value)} />
                    </label>
                  </div>
                  <div className="two-col">
                    <label>Lệ phí
                      <input className="ctrl-input" value={pFee} onChange={(e) => setPFee(e.target.value)} />
                    </label>
                    <label>Thời gian giải quyết
                      <input className="ctrl-input" value={pTime} onChange={(e) => setPTime(e.target.value)} />
                    </label>
                  </div>
                  <label>Giấy tờ cần mang (mỗi dòng 1 giấy tờ)
                    <textarea className="ctrl-input" rows={2} value={pDocs} onChange={(e) => setPDocs(e.target.value)} />
                  </label>
                  <label>Các bước thực hiện (mỗi dòng 1 bước)
                    <textarea className="ctrl-input" rows={3} value={pSteps} onChange={(e) => setPSteps(e.target.value)} />
                  </label>
                  <label>Link Dịch vụ công / biểu mẫu
                    <input className="ctrl-input" value={pUrl} onChange={(e) => setPUrl(e.target.value)} />
                  </label>
                  <button type="button" className="btn-primary" onClick={addProcedure} disabled={!pTitle.trim()}>
                    <Plus size={15} /> Thêm thủ tục vào kho
                  </button>

                  <div className="proc-admin-list">
                    {config.procedures.map((p) => (
                      <div key={p.id} className="proc-admin-row">
                        <div>
                          <strong>{p.title}</strong>
                          <div className="muted-sm">{p.counter} • {p.processingTime}</div>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => onChange({ procedures: config.procedures.filter((x) => x.id !== p.id) })}
                        >
                          <Trash2 size={15} color="#dc2626" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
