export interface InterviewOption {
  label: string;
  emoji: string;
  tip?: string;
  extraDoc?: string;
}

export interface InterviewQuestion {
  question: string;
  options: InterviewOption[];
}

export const PROCEDURE_INTERVIEWS: Record<string, InterviewQuestion[]> = {
  'cccd-vneid': [
    {
      question: 'Bác/anh/chị cần làm việc gì với thẻ Căn cước (CCCD)?',
      options: [
        { label: 'Làm mới lần đầu', emoji: '🆕', tip: 'Trường hợp trẻ em hoặc công dân chưa từng có thẻ Căn cước.' },
        { label: 'Cấp đổi (hết hạn / đổi thông tin)', emoji: '🔄', extraDoc: 'Thẻ CCCD/CMND cũ bản gốc (để cán bộ thu hồi/đối chiếu)' },
        { label: 'Bị mất, cần cấp lại', emoji: '⚠️', tip: 'Nên báo mất và đặt lịch sớm trên VNeID hoặc ra trực tiếp Công an phường/xã.' },
      ],
    },
    {
      question: 'Nhà mình đã có điện thoại thông minh cài ứng dụng VNeID chưa?',
      options: [
        { label: 'Có rồi', emoji: '📱', tip: 'Mở ứng dụng VNeID để đặt lịch hẹn trước, ra quầy sẽ làm rất nhanh.' },
        { label: 'Chưa có / không rành dùng', emoji: '🤝', tip: 'Không sao! Bác chỉ cần mang giấy tờ bản gốc ra trực tiếp Quầy Công an, cán bộ sẽ hỗ trợ từ đầu.' },
      ],
    },
    {
      question: 'Mình có muốn nhận thẻ mới qua bưu điện gửi về tận nhà không?',
      options: [
        { label: 'Có, gửi về nhà cho tiện', emoji: '🏠', tip: 'Khi lấy vân tay xong, nhớ dặn cán bộ đăng ký gửi bưu điện (trả phí ship khi nhận).' },
        { label: 'Tự ra lấy tại quầy', emoji: '🏢', tip: 'Giữ kỹ Giấy hẹn, đúng ngày ghi trên giấy mang ra quầy nhận thẻ.' },
      ],
    },
  ],
  'khai-sinh': [
    {
      question: 'Bé được đăng ký khai sinh lần đầu hay xin cấp lại bản sao?',
      options: [
        { label: 'Khai sinh lần đầu cho bé mới sinh', emoji: '👶', tip: 'Nên làm trong vòng 60 ngày kể từ ngày sinh để được MIỄN lệ phí.' },
        { label: 'Làm lại / xin trích lục bản sao', emoji: '📄', tip: 'Vào mục Cấp bản sao trích lục hộ tịch trên DVC Quốc gia hoặc ra Quầy Hộ tịch.' },
      ],
    },
    {
      question: 'Gia đình đã có bản chính Giấy chứng sinh của bệnh viện chưa?',
      options: [
        { label: 'Có rồi', emoji: '✅', extraDoc: 'Bản chính Giấy chứng sinh (giữ phẳng, không rách)' },
        { label: 'Chưa có / sinh ở nhà', emoji: '❓', tip: 'Cần xin giấy xác nhận sinh hoặc người làm chứng theo hướng dẫn của Quầy Hộ tịch.' },
      ],
    },
    {
      question: 'Bố mẹ bé đã đăng ký kết hôn chưa?',
      options: [
        { label: 'Đã kết hôn', emoji: '💍', extraDoc: 'Giấy chứng nhận kết hôn của bố mẹ' },
        { label: 'Chưa đăng ký kết hôn', emoji: '📝', tip: 'Vẫn làm khai sinh cho bé bình thường; cán bộ sẽ hướng dẫn thêm phần ghi thông tin cha/mẹ.' },
      ],
    },
  ],
  'tam-tru-thuong-tru': [
    {
      question: 'Gia đình mình đang cần làm thủ tục cư trú nào?',
      options: [
        { label: 'Đăng ký tạm trú (thuê/ở nhờ)', emoji: '🏘️', extraDoc: 'Hợp đồng thuê nhà hoặc giấy mượn nhà hợp lệ' },
        { label: 'Đăng ký thường trú (nhập khẩu)', emoji: '🏠', extraDoc: 'Giấy chứng nhận nhà đất (Sổ đỏ) hoặc giấy tờ chỗ ở hợp pháp' },
        { label: 'Tách hộ riêng', emoji: '✂️', extraDoc: 'Sự đồng ý của chủ hộ hiện tại' },
      ],
    },
    {
      question: 'Chủ nhà / chủ hộ có dùng VNeID để bấm đồng ý được không?',
      options: [
        { label: 'Có, dùng VNeID được', emoji: '📱', tip: 'Khi gửi hồ sơ xong, nhờ chủ nhà mở VNeID bấm "Đồng ý" là hoàn tất rất nhanh.' },
        { label: 'Không rành / muốn ký giấy', emoji: '✍️', extraDoc: 'Chủ nhà ký xác nhận đồng ý vào tờ khai mẫu CT01 (hoặc đi cùng ra Công an)' },
      ],
    },
    {
      question: 'Bác muốn nộp hồ sơ theo cách nào?',
      options: [
        { label: 'Nộp online / nhờ con cháu làm hộ', emoji: '🌐', tip: 'Nộp online qua VNeID được ưu đãi lệ phí và đỡ phải đi lại nhiều lần.' },
        { label: 'Ra trực tiếp Công an phường/xã', emoji: '🏢', tip: 'Cầm đủ bản gốc giấy tờ nhà + CCCD ra trực tiếp Quầy Cư trú để cán bộ hướng dẫn.' },
      ],
    },
  ],
  'chung-thuc': [
    {
      question: 'Bác/anh/chị cần chứng thực loại giấy tờ nào?',
      options: [
        { label: 'Sao y bản sao từ bản chính', emoji: '📑', extraDoc: 'Bản gốc giấy tờ (phải còn nguyên vẹn, không tẩy xóa)' },
        { label: 'Chứng thực chữ ký / giấy ủy quyền', emoji: '✍️', tip: 'KHÔNG ký sẵn ở nhà! Phải mang ra ký trực tiếp trước mặt cán bộ Một cửa.' },
      ],
    },
    {
      question: 'Mình đã photo sẵn giấy tờ cần chứng thực chưa?',
      options: [
        { label: 'Đã photo sẵn', emoji: '✅', tip: 'Kiểm tra bản photo rõ chữ, đủ cả 2 mặt nếu là bằng/sổ có 2 mặt.' },
        { label: 'Chưa photo', emoji: '🖨️', tip: 'Nhớ mang bản gốc ra tiệm photo gần Bộ phận Một cửa để photo trước khi vào quầy.' },
      ],
    },
  ],
  'ket-hon': [
    {
      question: 'Hai bên kết hôn có yếu tố nước ngoài không?',
      options: [
        { label: 'Cả 2 đều là công dân Việt Nam', emoji: '🇻🇳', tip: 'Được MIỄN lệ phí, thường giải quyết ngay trong ngày tại UBND xã/phường.' },
        { label: 'Có 1 bên là người nước ngoài', emoji: '🌍', tip: 'Trường hợp có yếu tố nước ngoài làm tại cấp có thẩm quyền cao hơn, vui lòng hỏi Quầy Hộ tịch.' },
      ],
    },
    {
      question: 'Hai bên đã từng kết hôn trước đây chưa?',
      options: [
        { label: 'Lần đầu kết hôn', emoji: '💍', tip: 'Cả hai chỉ cần mang CCCD/Hộ chiếu còn hạn cùng đến ký sổ trực tiếp.' },
        { label: 'Đã từng ly hôn / góa', emoji: '📄', extraDoc: 'Bản án/quyết định ly hôn có hiệu lực pháp luật (hoặc trích lục khai tử vợ/chồng cũ)' },
      ],
    },
  ],
  'khai-tu': [
    {
      question: 'Gia đình đã có Giấy báo tử chưa?',
      options: [
        { label: 'Có Giấy báo tử bệnh viện rồi', emoji: '✅', extraDoc: 'Bản chính Giấy báo tử' },
        { label: 'Mất ở nhà, chưa có giấy báo tử', emoji: '🏠', tip: 'Liên hệ Tổ trưởng Tổ dân phố hoặc Trạm y tế/UBND xã, phường để được hướng dẫn cấp xác nhận.' },
      ],
    },
    {
      question: 'Gia đình có muốn làm liên thông xóa thường trú & mai táng phí luôn không?',
      options: [
        { label: 'Có, làm 1 lần cho gọn', emoji: '🤝', tip: 'Nói với cán bộ Hộ tịch chọn thủ tục liên thông để đỡ phải đi nhiều cơ quan.' },
        { label: 'Chỉ xin trích lục khai tử trước', emoji: '📜', tip: 'Sẽ nhận Trích lục khai tử bản chính trong ngày (miễn phí nếu làm trong 15 ngày).' },
      ],
    },
  ],
  'dat-dai': [
    {
      question: 'Gia đình mình đang cần làm thủ tục Sổ đỏ nào?',
      options: [
        { label: 'Sang tên / mua bán / tặng cho', emoji: '🔄', extraDoc: 'Hợp đồng mua bán / tặng cho đã công chứng tại Văn phòng công chứng' },
        { label: 'Thừa kế đất đai', emoji: '📜', extraDoc: 'Văn bản khai nhận/phân chia di sản thừa kế đã công chứng' },
        { label: 'Cấp đổi / bị mất / rách sổ', emoji: '🆕', tip: 'Mang bản gốc sổ cũ (nếu còn) và CCCD ra Bộ phận Một cửa để cán bộ hướng dẫn đo đạc/niêm yết.' },
      ],
    },
    {
      question: 'Đã đi công chứng hợp đồng tại Văn phòng công chứng chưa?',
      options: [
        { label: 'Đã công chứng xong', emoji: '✅', tip: 'Cầm bản gốc hợp đồng + Sổ đỏ + CCCD các bên nộp tại Quầy Đất đai / VPĐKĐĐ.' },
        { label: 'Chưa công chứng', emoji: '⏳', tip: 'Bước đầu tiên PHẢI ra Văn phòng công chứng để lập hợp đồng trước khi nộp hồ sơ đất.' },
      ],
    },
  ],
  'bhyt-chinh-sach': [
    {
      question: 'Bác/anh/chị đang cần hỏi về việc gì?',
      options: [
        { label: 'Mua mới / gia hạn thẻ BHYT', emoji: '🏥', extraDoc: 'Mã số BHXH hoặc ảnh thẻ BHYT cũ' },
        { label: 'Hộ nghèo / bảo trợ / trợ cấp xã hội', emoji: '🤝', tip: 'Liên hệ Tổ trưởng Tổ dân phố và Quầy Lao động – Xã hội để được hướng dẫn biểu mẫu ưu tiên.' },
      ],
    },
    {
      question: 'Gia đình có mua theo hộ từ người thứ 2 trở đi (được giảm tiền) không?',
      options: [
        { label: 'Có, mua cùng gia đình', emoji: '👨‍👩‍👧‍👦', tip: 'Mang thông tin CCCD/mã số BHXH của các thành viên trong hộ để được tính giảm trừ đúng quy định.' },
        { label: 'Chỉ mua riêng 1 người', emoji: '👤', tip: 'Có thể gia hạn rất nhanh trên ứng dụng ngân hàng, VssID hoặc đại lý thu BHYT.' },
      ],
    },
  ],
};
