# Hướng dẫn chạy & đưa **Trợ lý Hành chính công AI** lên mạng

Ứng dụng hoàn toàn **độc lập** trong thư mục `tro-ly-hanh-chinh-cong-ai/` — **không ảnh hưởng** tới 5 ứng dụng cũ.

## 1. Chạy thử ngay trên máy tính
1. Nháy đúp `CHAY_THU_HANH_CHINH_CONG.bat`.
2. Mở trình duyệt địa chỉ hiện trên cửa sổ đen (thường là `http://localhost:5173`).
3. Bấm nút **`⚙️ Quản trị`** góc phải trên → nhập PIN mặc định **`1234`** → dán **Gemini API Key** (và tùy chọn **Simli API Key / Face ID** nếu muốn bật hình MC Ảo nhép môi).

## 2. Đưa lên mạng toàn cầu miễn phí (Vercel)
1. Tạo 1 repository mới trên GitHub (ví dụ `tro-ly-hanh-chinh-cong-ai`, để **Private**).
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo vừa tạo → bấm **Deploy**.
3. *(Khuyên dùng để ẩn kín khóa API)*: Trong Vercel → **Settings → Environment Variables**, thêm:
   - `OPENAI_API_KEY` *(nếu dùng **ChatGPT Realtime**)*
   - `SIMLI_API_KEY` & `SIMLI_FACE_ID` *(nếu bật **MC Ảo Simli HD**)*
4. Sau mỗi lần sửa code, nháy đúp `push-hcc.bat` để cập nhật.

## 3. Cài ra màn hình điện thoại / Kiosk Một cửa
- **Android (Chrome):** mở link web → dấu **⋮** → **`Cài đặt ứng dụng`**.
- **iPhone / iPad (Safari):** mở link web → nút **Chia sẻ (↑)** → **`Thêm vào MH chính`**.
- In **mã QR** link web dán tại nhà văn hóa Tổ dân phố / quầy Một cửa để người dân quét hỏi ngay!
