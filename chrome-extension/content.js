// CHỈ chèn 1 nút nổi gọn gàng để mở Bảng Trợ lý AI (Side Panel).
// TUYỆT ĐỐI KHÔNG đọc ô nhập liệu, mật khẩu VNeID, CCCD hay nội dung cá nhân trên trang.
(function () {
  if (document.getElementById('hcc-ai-launcher-wrap')) return;

  const wrap = document.createElement('div');
  wrap.id = 'hcc-ai-launcher-wrap';

  const toast = document.createElement('div');
  toast.id = 'hcc-ai-toast';

  const btn = document.createElement('button');
  btn.id = 'hcc-ai-launcher-btn';
  btn.type = 'button';
  btn.title = 'Mở Bảng hướng dẫn Trợ lý Hành chính công AI bên cạnh trang này';
  btn.textContent = '🏛️ Trợ lý AI';

  let toastTimer = null;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4500);
  }

  btn.addEventListener('click', () => {
    try {
      chrome.runtime.sendMessage({ type: 'OPEN_SIDE_PANEL' }, (res) => {
        if (chrome.runtime.lastError || !res || !res.ok) {
          showToast('Hãy bấm biểu tượng 🏛️ Trợ lý AI trên thanh tiện ích góc trên phải của Chrome để mở bảng hướng dẫn bên cạnh.');
        }
      });
    } catch {
      showToast('Hãy bấm biểu tượng 🏛️ Trợ lý AI trên thanh tiện ích góc trên phải của Chrome.');
    }
  });

  wrap.appendChild(toast);
  wrap.appendChild(btn);
  document.body.appendChild(wrap);
})();
