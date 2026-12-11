/**
 * The prompt copied to the clipboard for an AI chat to author a program.
 *
 * Only the prose is translated: every JSON key, id and literal value is the
 * schema the parser enforces, so those stay exactly as they are in both
 * languages. `{today}`, `{aboutMe}` and `{exerciseIds}` are filled in at copy
 * time.
 *
 * Both templates ask for bilingual output in one string - "Bench Press (Đẩy
 * ngực nằm)", English first - rather than a parallel translation object. That
 * shape needs no schema change and survives `findLibraryExerciseForWorkout`,
 * whose `normalizeName` strips bracketed text before matching, so a bilingual
 * name still finds its picture and form guide. The fields the app matches on
 * or translates itself (ids, muscleGroup, equipment, focus) stay English-only:
 * a bracket there would land in the muscle-volume labels and the term maps.
 */
export const promptMessages = {
  'prompt.mainGoal': "Mục tiêu chính",
  'prompt.alsoWorkingOn': "Cũng đang cải thiện",
  'prompt.bodyGoal': "Mục tiêu vóc dáng",
  'prompt.experienceLevel': "Trình độ",
  'prompt.timePerSession': "Thời gian mỗi buổi",
  'prompt.height': "Chiều cao",
  'prompt.currentWeight': "Cân nặng hiện tại",
  'prompt.goalWeight': "Cân nặng mục tiêu",
  'prompt.equipment': "Dụng cụ tôi có",
  'prompt.weakPoint': "Điểm yếu cần ưu tiên",
  'prompt.injuries': "Chấn thương hoặc hạn chế",
  'prompt.cardio': "Kiểu cardio tôi thích",
  'prompt.protein': "Mục tiêu đạm",
  'prompt.notSet': "(chưa đặt - hãy điền vào hoặc nói rõ bạn giả định điều gì)",

  'prompt.scheduleTwo': `Tạo giáo án luân phiên tuần A và tuần B. Đặt "cycleWeeks": 2. Dùng MỘT mảng "days" phẳng gồm đủ 14 ngày, mỗi số xuất hiện đúng một lần. Ngày 1–7 là thứ Hai đến Chủ nhật của tuần A, ngày 8–14 là thứ Hai đến Chủ nhật của tuần B. Tuần thứ 3 quay về A, tuần thứ 4 đến B, rồi tiếp tục luân phiên.
Giữ nguyên các thứ tập và nghỉ trừ khi tôi muốn đổi lịch. Giữ các bài chính và ID của chúng để tôi so sánh số lần lặp và mức tạ. Ở tuần B, thay một hoặc hai bài bổ trợ trong mỗi buổi bằng bài cùng nhóm cơ, phù hợp với dụng cụ của tôi. Giữ tổng số hiệp đủ thử thách cho từng nhóm cơ gần bằng nhau giữa hai tuần. Ghi trực tiếp các bài của tuần B vào ngày 8–14. Biến thể tại nhà và phòng gym dùng để đổi bài theo dụng cụ.
Nếu tôi gửi giáo án một tuần, giữ các buổi đó cho tuần A rồi dựa vào đó xây dựng tuần B. Nếu đã có hai tuần, giữ những khác biệt có chủ đích. Thêm quy tắc tăng tải ngắn gọn cho bài chính và hướng dẫn tôi so sánh từng bài bổ trợ với lần gần nhất tập đúng bài đó.`,
  'prompt.scheduleOne': 'Tạo lịch lặp lại một tuần từ thứ Hai đến Chủ nhật. Đặt "cycleWeeks": 1 và ghi đủ bảy ngày đánh số từ 1 đến 7. Nếu tôi gửi lịch sẵn, hãy giữ cách chia buổi.',
  'prompt.location.home': 'Xây dựng giáo án tập tại nhà. Chỉ dùng dụng cụ tôi liệt kê cho nhà và trọng lượng cơ thể. Nếu danh sách trống, chọn bài không cần dụng cụ hoặc hỏi về dụng cụ thiết yếu. Nếu thêm biến thể theo địa điểm, chỉ dùng khóa "home".',
  'prompt.location.gym': 'Xây dựng giáo án cho phòng gym. Dùng dụng cụ tôi liệt kê cho phòng gym hoặc dụng cụ phổ biến ở phòng gym nếu tôi không nêu giới hạn. Danh sách dụng cụ ở nhà chỉ áp dụng cho buổi tập tại nhà. Nếu thêm biến thể theo địa điểm, chỉ dùng khóa "gym".',
  'prompt.location.both': 'Giáo án cần dùng được cả ở nhà lẫn phòng gym. Với bài cần thay dụng cụ theo địa điểm, ghi biến thể phù hợp cho cả "home" và "gym". Ở nhà chỉ dùng dụng cụ đã liệt kê hoặc trọng lượng cơ thể. Ở phòng gym hãy tuân theo những giới hạn tôi nêu.',
  'prompt.template': `Hãy tạo hoặc điều chỉnh giáo án tập sức mạnh cho Workout OS. Dựa trên ngày tôi có thể tập, thời gian mỗi buổi, kinh nghiệm, mục tiêu, dụng cụ và hạn chế của tôi. Nếu cần biết lịch rảnh hoặc thông tin thiết yếu để lên giáo án mới, hãy hỏi trước. Khi đã đủ thông tin, chỉ trả về một đối tượng JSON hoàn chỉnh.

Hồ sơ của tôi
{aboutMe}

Lịch tập
{schedule}

Dụng cụ
Đặt "trainingLocations" thành {locations}.
{equipmentBrief}

Định dạng Workout OS
Ghi "id" (ASCII dạng kebab-case), "name", "version", "updatedAt": "{today}", "description", "cycleWeeks": {cycleWeeks}, "trainingLocations" và "days". Dùng "1.0.0" cho giáo án mới. Ghi mục tiêu vào "goals" và ID bài chính vào "benchmarkExerciseIds". Mỗi ngày có "day", "name", "estimatedTime", "focus" và "exercises". Với ngày nghỉ, dùng "name": "Rest (Nghỉ)", "focus": ["Rest"], "estimatedTime": "0 min", "exercises": []. Ghi đủ số ngày theo lịch đã chọn. Nếu dùng "normalWeeklyDays", giá trị là 7.
Ví dụ về một bài tập:
{"id":"glute-bridge","name":"Glute Bridge (Nâng hông nằm)","sets":2,"repRange":"8-12","restSeconds":60,"muscleGroup":"Glutes","equipment":"Bodyweight","formTips":["Drive through your heels. (Đạp gót chân xuống sàn.)"]}
Dùng số nguyên dương cho "sets", số không âm cho "restSeconds" và đúng một trong hai trường "repRange" hoặc "duration". Ghi lưu ý kỹ thuật ngắn gọn. Viết "targetRir" dưới dạng chuỗi, chẳng hạn "2" nếu có thể tập thêm hai lần lặp. Trong một ngày, mỗi bài có ID riêng. Khi cùng bài xuất hiện ở ngày khác, dùng lại ID đó. Ghi các bài cần tập vào danh sách thông thường. Mặc định ứng dụng bỏ qua bài có "optional": true.
Nếu dùng "alternatives", mỗi địa điểm đã chọn cần một danh sách có ít nhất một biến thể. Mỗi biến thể cần "id", "name" và "equipment". Một biến thể phải dùng ID bài chính. Các ID trong cùng danh sách phải khác nhau. Đặt biến thể mặc định ở đầu danh sách của từng địa điểm. Bài không có biến thể sẽ dùng dụng cụ và chỉ tiêu ghi trực tiếp trong bài. Sắp xếp khởi động và nghỉ phù hợp với giáo án.
Viết tên, mô tả, mục tiêu, mẹo kỹ thuật, quy tắc và hướng dẫn bằng tiếng Anh rồi đến tiếng Việt tự nhiên trong ngoặc, ví dụ "Bench Press (Đẩy ngực nằm)". Giữ ID, equipment, muscleGroup, focus, repRange, duration, estimatedTime và targetRir ở dạng tiếng Anh hoặc số.

Tăng tải và điều chỉnh giáo án
Ghi hướng dẫn tăng tải cụ thể trong "rules": {"progression": ["…"]}. Ví dụ, khi tất cả các hiệp đều đạt mức lặp cao nhất với kỹ thuật tốt, lần sau hãy tăng mức tạ nhỏ nhất có thể. Nếu tôi gửi giáo án hiện tại, giữ mục tiêu, bài chính, lịch tập, giới hạn và chỉ tiêu đã đặt. Với giáo án xuất từ ứng dụng, giữ nguyên "id" và tăng "version". JSON chỉ chứa nội dung giáo án.
Nếu giáo án có các giai đoạn tăng tải, "durationWeeks" là tổng số tuần của cả đợt tập. Dùng "progressionPhases" để thay đổi chỉ tiêu theo giai đoạn. Mỗi tuần của đợt tập xuất hiện đúng một lần trong các giai đoạn có "weeks", "name", "volumeGuidance", "rirGuidance" và "priorities". Chu kỳ lịch tập được xác định bởi "cycleWeeks". Giữ lại "rules", "coaching" và "standaloneWorkouts" liên quan. Chỉ dùng chỉ tiêu dinh dưỡng hoặc thực phẩm bổ sung do tôi cung cấp và giữ proteinMinGrams ≤ proteinDefaultGrams ≤ proteinMaxGrams.

ID trong thư viện bài tập
{exerciseIds}
Ưu tiên ID có sẵn để liên kết đúng hướng dẫn và lịch sử. Với bài mới trong lịch, dùng ID tiếng Anh dạng kebab-case và giữ ổn định. Các buổi ngoài lịch phải dùng ID trong thư viện.

Giáo án hiện tại hoặc mong muốn của tôi (không bắt buộc)
[Dán vào đây]`,

  /**
   * The prompt copied for an AI chat to write guided workouts.
   *
   * Same rules as the program template above: only the prose is translated,
   * and every JSON key, id and literal value stays exactly as the parser
   * expects it. `{movements}` is filled in at copy time with the whole
   * movement catalog, because an id the chat was never shown is an id it
   * cannot reuse - and a step naming a movement this app does not have is a
   * step dropped out of the session.
   */
  'prompt.guidedTemplate': "Hãy viết cho tôi các bài tập có hướng dẫn dưới dạng JSON cho ứng dụng theo dõi tập luyện của tôi.\n\nChỉ trả lời bằng JSON - không giải thích, không dùng khối markdown.\n\nBÀI TẬP CÓ HƯỚNG DẪN LÀ GÌ\nMột buổi tập chạy theo đồng hồ: chuẩn bị, rồi tập, nghỉ, tập, nghỉ, lặp lại qua nhiều vòng. Không ghi số lần hay mức tạ - mỗi động tác chỉ giữ trong một số giây.\n\nĐỊNH DẠNG BẮT BUỘC\nMột đối tượng, hoặc một mảng các đối tượng. Đây là toàn bộ lược đồ; không có trường nào khác:\n[\n  {\n    \"id\": \"short-kebab-case-id\",\n    \"name\": \"Workout name (Tên bài tập)\",\n    \"categoryId\": \"cardio\",\n    \"level\": \"Intermediate\",\n    \"description\": \"One line about the session. (Một câu về buổi tập.)\",\n    \"focus\": [\"Conditioning\", \"Fat loss\"],\n    \"prepareSeconds\": 10,\n    \"rounds\": 3,\n    \"roundRestSeconds\": 30,\n    \"workSeconds\": 30,\n    \"restSeconds\": 10,\n    \"steps\": [\n      { \"exerciseId\": \"jumping-jacks\" },\n      { \"exerciseId\": \"plank\", \"seconds\": 45, \"restSeconds\": 20 }\n    ]\n  }\n]\n\nQUY TẮC\n- \"categoryId\" chỉ nhận một trong: cardio, abs, posture, mobility.\n- \"level\" chỉ nhận một trong: Beginner, Intermediate, Advanced.\n- Mọi con số phải là số chứ không phải chuỗi, và đều là số giây nguyên.\n- \"workSeconds\" và \"restSeconds\" là mặc định của cả buổi tập. Chỉ ghi \"seconds\" hoặc \"restSeconds\" cho một bước khi nó khác mặc định đó.\n- \"rounds\" (từ 1 đến 20) là số lần chạy lại toàn bộ danh sách bước. \"roundRestSeconds\" là quãng nghỉ dài giữa các vòng, còn \"prepareSeconds\" là đếm ngược chuẩn bị trước động tác đầu tiên.\n- Bốn đến mười hai động tác mỗi bài là dễ nhìn nhất trên màn hình; giới hạn cứng là bốn mươi.\n- Một bước có thể thêm \"cue\": \"Giữ hông thấp.\" để thay câu nhắc mặc định của động tác, chỉ trong bài tập này.\n- Đừng viết hướng dẫn, nhóm cơ, hình ảnh hay video cho động tác. Ứng dụng đã có sẵn tất cả: một bước chỉ gồm id và số giây, không gì thêm.\n- Đừng tự nghĩ ra trường mới. Mọi thứ không có trong danh sách trên đều bị bỏ qua.\n\nDANH SÁCH ĐỘNG TÁC\nMọi \"exerciseId\" phải được sao chép chính xác từ danh sách dưới đây. Một id không có trong danh sách sẽ bị loại khỏi buổi tập và được báo lại cho tôi, nên đừng tự đặt id và đừng đoán cách viết. Tên sau dấu gạch là tên gọi của động tác - hãy dùng đúng như vậy nếu bạn nhắc tới nó trong lời văn. Phần trong ngoặc vuông cho biết cần dụng cụ gì, và \"jumping\" đánh dấu những động tác nhấc cả hai chân khỏi sàn: hãy bỏ chúng ra khi tôi cần một bài yên tĩnh hoặc ít va đập.\n\n{movements}\n\nHAI NGÔN NGỮ\nTôi đọc ứng dụng này bằng cả tiếng Anh và tiếng Việt, nên \"name\" và \"description\" phải chứa cả hai trong một chuỗi: tiếng Anh trước, rồi tiếng Việt trong ngoặc đơn - \"Classic HIIT (HIIT cổ điển)\". Mọi phần còn lại giữ nguyên tiếng Anh. \"id\", \"categoryId\", \"level\" và \"focus\" là những giá trị ứng dụng tự đối chiếu hoặc tự dịch, còn tên động tác thì đã được dịch sẵn, nên một bước không bao giờ cần ngôn ngữ thứ hai.\n\nĐIỀU TÔI MUỐN\n[VIẾT YÊU CẦU CỦA BẠN Ở ĐÂY - ví dụ: bốn buổi cardio 15 phút, không dụng cụ, không nhảy, buổi sau khó hơn buổi trước]",
} as const
