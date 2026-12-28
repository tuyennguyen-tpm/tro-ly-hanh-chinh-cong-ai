const DEFAULT_APP_URL = 'http://localhost:5173';
const STORAGE_KEY = 'hcc_ai_app_url';

const PROCEDURES = [
  {
    id: 'cccd-vneid',
    icon: '🪪',
    title: 'Cấp / Cấp lại Căn cước & Kích hoạt VNeID',
    counter: 'Quầy Công an / Quản lý hành chính',
    fee: 'Theo quy định (online được giảm/miễn tùy trường hợp)',
    time: 'Khoảng 07 ngày làm việc',
    docs: [
      'Thẻ CCCD/CMND cũ (nếu còn, khi cấp đổi)',
      'Giấy khai sinh / thông tin dân cư (trường hợp trẻ em hoặc thiếu thông tin)',
      'Điện thoại chính chủ đã cài ứng dụng VNeID',
    ],
    steps: [
      'Đăng nhập Cổng DVC Bộ Công an hoặc VNeID để đặt lịch hẹn (hoặc đến trực tiếp quầy).',
      'Xuất trình giấy tờ, để cán bộ thu nhận vân tay, ảnh chân dung, mống mắt.',
      'Nhận giấy hẹn trả kết quả (hoặc đăng ký nhận qua bưu điện).',
      'Kích hoạt định danh điện tử VNeID mức 2 khi nhận thông báo.',
    ],
    url: 'https://dichvucong.bocongan.gov.vn/',
    kw: 'cccd căn cước cmnd vneid định danh làm lại thẻ mất căn cước',
  },
  {
    id: 'khai-sinh',
    icon: '📜',
    title: 'Đăng ký Khai sinh cho trẻ em',
    counter: 'Quầy Hộ tịch (Một cửa)',
    fee: 'Miễn lệ phí (đúng hạn 60 ngày)',
    time: 'Trong ngày (1–3 ngày nếu liên thông)',
    docs: [
      'Bản chính Giấy chứng sinh',
      'CCCD/Hộ chiếu của cha và mẹ',
      'Giấy chứng nhận kết hôn của cha mẹ (nếu có)',
      'Tờ khai đăng ký khai sinh theo mẫu',
    ],
    steps: [
      'Trên dichvucong.gov.vn chọn nhóm "Liên thông khai sinh – thường trú – BHYT cho trẻ dưới 6 tuổi".',
      'Điền thông tin bé, cha mẹ và đính kèm ảnh Giấy chứng sinh.',
      'Nộp hồ sơ online và theo dõi SMS/VNeID lịch trả kết quả.',
      'Nhận Giấy khai sinh, mã định danh & thẻ BHYT cho bé.',
    ],
    url: 'https://dichvucong.gov.vn/',
    kw: 'khai sinh trẻ em em bé mới sinh giấy chứng sinh',
  },
  {
    id: 'tam-tru-thuong-tru',
    icon: '🏠',
    title: 'Đăng ký Tạm trú / Thường trú / Tách hộ',
    counter: 'Quầy Cư trú (Công an phường/xã)',
    fee: 'Theo quy định (online ưu đãi hơn)',
    time: '03–07 ngày làm việc',
    docs: [
      'Tờ khai thay đổi thông tin cư trú (mẫu CT01)',
      'Giấy tờ chứng minh chỗ ở hợp pháp (Sổ đỏ, hợp đồng thuê nhà...)',
      'Xác nhận đồng ý của chủ hộ / chủ nhà (qua VNeID)',
    ],
    steps: [
      'Mở VNeID → "Thủ tục hành chính" → chọn Tạm trú / Thường trú / Lưu trú.',
      'Nhập địa chỉ nơi ở mới, đính kèm ảnh giấy tờ chỗ ở.',
      'Gửi yêu cầu để chủ hộ/chủ nhà bấm "Đồng ý" trên VNeID.',
      'Theo dõi tiến độ trên VNeID / Cổng DVC đến khi có kết quả.',
    ],
    url: 'https://dichvucong.bocongan.gov.vn/',
    kw: 'tạm trú thường trú hộ khẩu chuyển khẩu tách hộ lưu trú ct01',
  },
  {
    id: 'chung-thuc',
    icon: '✍️',
    title: 'Chứng thực bản sao & Chứng thực chữ ký',
    counter: 'Quầy Chứng thực (Một cửa)',
    fee: '2.000đ/trang (từ trang 3: 1.000đ/trang)',
    time: 'Trong ngày làm việc',
    docs: [
      'Bản chính giấy tờ cần sao y (không rách nát, tẩy xóa)',
      'Bản photo cần chứng thực',
      'CCCD/Hộ chiếu còn hạn (bắt buộc khi chứng thực chữ ký)',
    ],
    steps: [
      'Lấy số tại Quầy Chứng thực (hoặc nộp bản điện tử trên DVC Quốc gia).',
      'Xuất trình bản chính + bản sao (ký trực tiếp trước mặt cán bộ nếu chứng thực chữ ký).',
      'Nộp lệ phí và nhận biên lai.',
      'Kiểm tra dấu, chữ ký và nhận lại bản chính.',
    ],
    url: 'https://dichvucong.gov.vn/',
    kw: 'chứng thực công chứng sao y bản sao chữ ký ủy quyền',
  },
  {
    id: 'ket-hon',
    icon: '💍',
    title: 'Đăng ký Kết hôn',
    counter: 'Quầy Hộ tịch (Một cửa)',
    fee: 'Miễn lệ phí (công dân VN trong nước)',
    time: 'Trong ngày (hai bên cùng ký sổ)',
    docs: [
      'CCCD / Hộ chiếu còn hạn của cả hai bên nam, nữ',
      'Giấy xác nhận tình trạng hôn nhân (nếu cần)',
      'Quyết định ly hôn (nếu từng kết hôn)',
      'Tờ khai đăng ký kết hôn',
    ],
    steps: [
      'Kê khai trực tuyến trên Cổng DVC Quốc gia hoặc tại Quầy Hộ tịch.',
      'Nộp hồ sơ, kiểm tra thông tin hai bên và lịch ký sổ.',
      'Cả hai bên cùng có mặt ký vào Giấy chứng nhận kết hôn.',
      'Nhận Giấy chứng nhận kết hôn (mỗi bên 1 bản chính).',
    ],
    url: 'https://dichvucong.gov.vn/',
    kw: 'kết hôn cưới độc thân tình trạng hôn nhân',
  },
  {
    id: 'khai-tu',
    icon: '🕯️',
    title: 'Đăng ký Khai tử & Liên thông xóa thường trú',
    counter: 'Quầy Hộ tịch (Một cửa)',
    fee: 'Miễn lệ phí (đúng hạn 15 ngày)',
    time: 'Trong ngày làm việc',
    docs: [
      'Giấy báo tử (bệnh viện / cơ sở y tế hoặc xác nhận địa phương)',
      'CCCD của người đi khai tử',
      'Thông tin cá nhân / CCCD của người đã mất',
    ],
    steps: [
      'Nộp tờ khai online trên DVC Quốc gia hoặc trực tiếp tại Quầy Hộ tịch.',
      'Đính kèm / xuất trình Giấy báo tử và CCCD người đi khai.',
      'Chọn liên thông xóa thường trú và mai táng phí (nếu có).',
      'Nhận Trích lục khai tử bản chính.',
    ],
    url: 'https://dichvucong.gov.vn/',
    kw: 'khai tử qua đời người mất giấy báo tử mai táng',
  },
  {
    id: 'dat-dai',
    icon: '🗺️',
    title: 'Thủ tục Đất đai / Sang tên / Cấp đổi Sổ đỏ',
    counter: 'Quầy Tài nguyên – Đất đai / VPĐKĐĐ',
    fee: 'Theo thông báo thuế & phí thẩm định',
    time: '10–30 ngày làm việc (tùy thủ tục)',
    docs: [
      'Bản gốc Giấy chứng nhận QSDĐ (Sổ đỏ / Sổ hồng)',
      'Hợp đồng chuyển nhượng / tặng cho / thừa kế đã công chứng',
      'CCCD các bên & tờ khai thuế TNCN, lệ phí trước bạ',
    ],
    steps: [
      'Kiểm tra quy hoạch và công chứng hợp đồng tại Văn phòng công chứng.',
      'Nộp hồ sơ tại Bộ phận Một cửa hoặc trực tuyến trên Cổng DVC Quốc gia.',
      'Thực hiện nghĩa vụ tài chính theo Thông báo của cơ quan Thuế.',
      'Mang biên lai nộp thuế đến quầy nhận Giấy chứng nhận mới.',
    ],
    url: 'https://dichvucong.gov.vn/',
    kw: 'đất đai sổ đỏ sổ hồng sang tên chuyển nhượng tặng cho thừa kế',
  },
  {
    id: 'bhyt-chinh-sach',
    icon: '🏥',
    title: 'Bảo hiểm y tế, Hộ nghèo & Chính sách',
    counter: 'Quầy Lao động – Xã hội / Tổ dân phố',
    fee: 'Theo mức đóng BHYT hộ gia đình hiện hành',
    time: 'Gia hạn online cập nhật nhanh',
    docs: [
      'CCCD / Mã số BHXH / Thẻ BHYT cũ',
      'Thông tin hộ gia đình (giảm trừ từ người thứ 2)',
      'Giấy tờ ưu tiên (nếu là người có công, hộ nghèo, khuyết tật...)',
    ],
    steps: [
      'Kiểm tra hạn thẻ trên ứng dụng VssID hoặc VNeID.',
      'Gia hạn online trên Cổng DVC BHXH / app ngân hàng hoặc tại đại lý thu.',
      'Hồ sơ bảo trợ xã hội / chính sách: liên hệ Tổ dân phố và Quầy Văn hóa – Xã hội.',
      'Kiểm tra lại thẻ BHYT mới trên VNeID/VssID sau khi đóng tiền.',
    ],
    url: 'https://dichvucong.baohiemxahoi.gov.vn/',
    kw: 'bảo hiểm bhyt vssid hộ nghèo cận nghèo chính sách người có công trợ cấp',
  },
];

const appUrlInput = document.getElementById('app-url-input');
const saveUrlBtn = document.getElementById('save-url-btn');
const urlStatus = document.getElementById('url-status');
const openVoiceBtn = document.getElementById('open-voice-btn');
const searchInput = document.getElementById('proc-search');
const procList = document.getElementById('proc-list');

let currentAppUrl = DEFAULT_APP_URL;

function normalizeUrl(val) {
  const trimmed = String(val || '').trim();
  if (!trimmed) return DEFAULT_APP_URL;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function loadSavedUrl() {
  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.get([STORAGE_KEY], (res) => {
      currentAppUrl = normalizeUrl(res && res[STORAGE_KEY]);
      appUrlInput.value = currentAppUrl;
    });
  } else {
    appUrlInput.value = currentAppUrl;
  }
}

saveUrlBtn.addEventListener('click', () => {
  currentAppUrl = normalizeUrl(appUrlInput.value);
  appUrlInput.value = currentAppUrl;
  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.set({ [STORAGE_KEY]: currentAppUrl }, () => {
      urlStatus.textContent = '✅ Đã lưu địa chỉ Trợ lý AI!';
      setTimeout(() => (urlStatus.textContent = ''), 2500);
    });
  }
});

openVoiceBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'OPEN_APP_WINDOW', url: currentAppUrl }, (res) => {
    if (chrome.runtime.lastError || !res || !res.ok) {
      window.open(currentAppUrl, '_blank', 'noopener,noreferrer');
    }
  });
});

function renderProcedures(query = '') {
  const q = query.trim().toLowerCase();
  const filtered = PROCEDURES.filter((p) => {
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.kw.toLowerCase().includes(q) ||
      p.counter.toLowerCase().includes(q)
    );
  });

  procList.innerHTML = '';
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sp-hint';
    empty.textContent = 'Không thấy thủ tục khớp từ khóa — hãy bấm nút mở Trợ lý Giọng nói ở trên để hỏi trực tiếp!';
    procList.appendChild(empty);
    return;
  }

  for (const p of filtered) {
    const details = document.createElement('details');
    details.className = 'proc-item';

    const summary = document.createElement('summary');
    const title = document.createElement('span');
    title.className = 'proc-item-title';
    title.textContent = `${p.icon} ${p.title}`;
    const sub = document.createElement('span');
    sub.className = 'proc-item-sub';
    sub.textContent = `${p.counter} • ${p.time}`;
    summary.appendChild(title);
    summary.appendChild(sub);

    const body = document.createElement('div');
    body.className = 'proc-body';

    const meta = document.createElement('div');
    meta.style.marginTop = '6px';
    const feeStrong = document.createElement('strong');
    feeStrong.textContent = 'Lệ phí: ';
    meta.appendChild(feeStrong);
    meta.appendChild(document.createTextNode(p.fee));

    const docsTitle = document.createElement('h4');
    docsTitle.textContent = '📄 Giấy tờ cần chuẩn bị';
    const docsUl = document.createElement('ul');
    for (const d of p.docs) {
      const li = document.createElement('li');
      li.textContent = d;
      docsUl.appendChild(li);
    }

    const stepsTitle = document.createElement('h4');
    stepsTitle.textContent = '🧭 Các bước thực hiện';
    const stepsOl = document.createElement('ol');
    for (const s of p.steps) {
      const li = document.createElement('li');
      li.textContent = s;
      stepsOl.appendChild(li);
    }

    const actions = document.createElement('div');
    actions.className = 'proc-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-soft';
    copyBtn.textContent = '📋 Chép tên thủ tục';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(p.title);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = p.title;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      copyBtn.textContent = '✅ Đã chép!';
      setTimeout(() => (copyBtn.textContent = '📋 Chép tên thủ tục'), 2000);
    });

    actions.appendChild(copyBtn);

    if (!/^https?:\/\/dichvucong\.gov\.vn\/?$/i.test(p.url)) {
      const link = document.createElement('a');
      link.className = 'proc-link';
      link.href = p.url;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = '↗ Mở cổng chuyên ngành';
      actions.appendChild(link);
    }

    body.appendChild(meta);
    body.appendChild(docsTitle);
    body.appendChild(docsUl);
    body.appendChild(stepsTitle);
    body.appendChild(stepsOl);
    body.appendChild(actions);

    details.appendChild(summary);
    details.appendChild(body);
    procList.appendChild(details);
  }
}

searchInput.addEventListener('input', () => renderProcedures(searchInput.value));

loadSavedUrl();
renderProcedures('');
