/** The two first-run screens: adding a program, then the short profile step. */
export const onboardingMessages = {
  'setup.step1': 'Bước 1/2',
  'setup.step2': 'Bước 2/2',

  'setup.program.title': 'Chọn buổi tập đầu tiên',
  'setup.program.subtitle':
    'Bắt đầu với buổi tập ngắn dưới đây hoặc nhập giáo án bạn đang tập.',
  'setup.starter.name': 'Bài tập cơ bản không tạ',
  'setup.starter.session': 'Buổi tập không tạ',
  'setup.starter.description': 'Bạn có thể lặp lại buổi tập này tại nhà hoặc phòng gym. Chuẩn bị ghế tập hoặc mặt bàn chắc chắn để chống tay khi chống đẩy.',
  'setup.starter.target': '2 hiệp × 5–8 lần',
  'setup.starter.choose': 'Dùng buổi tập mẫu này',
  'setup.program.import': 'Nhập giáo án của tôi',
  'setup.program.chooseFile': 'Chọn tệp JSON',
  'setup.program.loaded': 'Đã tải {name}',
  'setup.program.readFailed': 'Không đọc được "{name}". Hãy thử chọn lại tệp.',
  'setup.program.pasteInstead': 'Hoặc dán giáo án dạng JSON',
  'setup.program.convert': 'Tạo hoặc điều chỉnh giáo án bằng AI',
  'setup.program.selectPrompt': 'Chọn và sao chép lời nhắc này',
  'setup.program.pasteHint':
    'Chọn lịch tập rồi sao chép lời nhắc vào ứng dụng AI. Bạn có thể gửi kèm giáo án hiện tại. Dán JSON mà AI trả về vào ô phía trên.',
  'setup.program.copyPrompt': 'Sao chép lời nhắc AI',
  'setup.program.looksGood': '{name} hợp lệ - {days} ngày.',
  'setup.program.unusable': 'Giáo án này chưa dùng được.',
  'setup.program.offline':
    'Bạn đang ngoại tuyến. Hãy kết nối lại để hoàn tất việc cài đặt giáo án.',
  'setup.program.installing': 'Đang thiết lập...',
  'setup.program.install': 'Dùng giáo án này',

  'setup.profile.title': 'Đôi nét về bạn',
  'setup.profile.subtitle':
    'Trang Theo dõi cơ thể và bản kế hoạch in ra dùng những số liệu này để thể hiện tiến độ so với mục tiêu. Không có gì ở đây được chia sẻ, và bạn có thể sửa hoặc bổ sung bất cứ lúc nào trong Cài đặt › Hồ sơ.',
  'setup.profile.namePlaceholder': 'Chúng tôi nên gọi bạn là gì?',
  'setup.profile.height': 'Chiều cao',
  'setup.profile.currentWeight': 'Cân nặng hiện tại',
  'setup.profile.goalWeightFrom': 'Cân nặng mục tiêu từ',
  'setup.profile.goalWeightTo': 'Cân nặng mục tiêu đến',
  'setup.profile.fieldWithUnit': '{label} ({unit})',
  'setup.profile.saveAndContinue': 'Lưu và tiếp tục',
  'setup.profile.skip': 'Bỏ qua bây giờ',
  'setup.profile.goalRange': 'Cân nặng mục tiêu tối đa phải bằng hoặc lớn hơn mức tối thiểu.',
  'setup.profile.saveFailed': 'Không lưu được hồ sơ trên thiết bị này. Hãy kiểm tra bộ nhớ trình duyệt rồi thử lại.',
} as const
