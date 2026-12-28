import React from 'react';
import { Languages, Trash2 } from 'lucide-react';
import type { KioskConfig, TranscriptTurn } from '../types';
import { SUPPORTED_LANGUAGES } from '../data/defaultProcedures';

interface InterpreterPanelProps {
  config: KioskConfig;
  turns: TranscriptTurn[];
  onChangeLang: (lang: KioskConfig['foreignLang']) => void;
  onClear: () => void;
}

export const InterpreterPanel: React.FC<InterpreterPanelProps> = ({
  config,
  turns,
  onChangeLang,
  onClear,
}) => {
  const activeLang = SUPPORTED_LANGUAGES.find((l) => l.code === config.foreignLang) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="interp-panel">
      <div className="interp-head">
        <div>
          <h3><Languages size={18} /> Phiên dịch trực tiếp 2 chiều</h3>
          <p className="muted-sm">
            Nói <strong>{activeLang.flag} {activeLang.label}</strong> → AI tự dịch &amp; đọc <strong>🇻🇳 Tiếng Việt</strong>, và ngược lại!
          </p>
        </div>
        {turns.length > 0 && (
          <button type="button" className="icon-btn" onClick={onClear} title="Xóa lịch sử phiên dịch">
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <div className="lang-grid">
        {SUPPORTED_LANGUAGES.map((l) => {
          const active = config.foreignLang === l.code;
          return (
            <button
              key={l.code}
              type="button"
              className={`lang-chip ${active ? 'active' : ''}`}
              onClick={() => onChangeLang(l.code as KioskConfig['foreignLang'])}
            >
              <span>{l.flag}</span>
              <span>{l.nativeName}</span>
            </button>
          );
        })}
      </div>

      <div className="interp-log">
        {turns.length === 0 ? (
          <div className="interp-empty">
            Khi bật <strong>Bắt đầu trò chuyện</strong>, hai bên chỉ cần nói tự nhiên:<br />
            • Khách nước ngoài nói → AI dịch ngay sang <strong>Tiếng Việt</strong>.<br />
            • Cán bộ nói Tiếng Việt → AI dịch ngay sang <strong>{activeLang.flag} {activeLang.nativeName}</strong>.
          </div>
        ) : (
          turns.map((t) => (
            <div key={t.id} className={`turn-bubble ${t.role}`}>
              <div className="turn-label">{t.role === 'citizen' ? '🗣️ Lời gốc' : '🔁 Bản dịch AI'}</div>
              <div>{t.text}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
