/** Progress page: the week strip, streak, body weight, focus and records. */
export const progressMessages = {
  'progress.title': 'Tiến độ',
  'progress.subtitle': 'Xu hướng tập luyện của bạn, dựa trên những gì đã ghi lại.',

  'progress.thisWeek': 'Tuần này',
  'progress.daysOfSeven': '/ 7 ngày',
  'progress.setsLabel': 'hiệp',
  'progress.dayTrained': '{day}: đã tập',
  'progress.dayRested': '{day}: không tập',
  'progress.history': 'Lịch sử tập luyện',
  'progress.historyEmpty': 'Các buổi tập đã hoàn thành sẽ xuất hiện ở đây.',
  'progress.historyNoSets': 'Buổi tập này chưa ghi hiệp nào.',
  'progress.historySet': 'Hiệp {number}',
  'progress.historyEarlier': 'Xem các buổi tập trước',

  'progress.streak': 'Chuỗi ngày hiện tại',
  'progress.streakDays': { one: 'ngày', other: 'ngày' },
  'progress.streakNote': 'Tính ngược từ hôm nay, từng ngày một.',
  'progress.streakEmpty': 'Hoàn thành một buổi tập hôm nay để bắt đầu chuỗi.',

  'progress.bodyWeight': 'Cân nặng',
  'progress.notLogged': 'Chưa ghi',
  'progress.needTwoCheckIns': 'Cần ít nhất hai lần đo để vẽ được biểu đồ.',
  'progress.addCheckIn': 'Thêm một lần đo',

  'progress.muscleFocus': 'Nhóm cơ tập trung tuần này',
  'progress.focusSets': { one: '{count} hiệp', other: '{count} hiệp' },
  'progress.focusEmpty':
    'Tuần này chưa ghi gì. Số hiệp ở đây được tính từ các buổi tập đã hoàn thành.',

  'progress.records': 'Kỷ lục cá nhân',
  'progress.recordsEmpty':
    'Chưa ghi mức tạ nào. Hãy nhập mức tạ trên màn hình tập và hiệp nặng nhất của từng bài sẽ hiện ở đây.',

  'progress.weeklyReviewLink': 'Tổng kết tuần',
  'progress.checkInLink': 'Theo dõi cơ thể',
} as const
