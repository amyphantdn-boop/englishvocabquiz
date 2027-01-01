import { VocabItem } from '../types/vocab';

/**
 * =============================================================================
 * HƯỚNG DẪN TỰ CHÈN DANH SÁCH TỪ VỰNG THẬT TRỰC TIẾP TRONG MÃ NGUỒN
 * =============================================================================
 * Bạn có thể dán thẳng danh sách từ của mình vào mảng `SAMPLE_VOCAB` bên dưới
 * (hoặc dùng nút "Nhập từ vựng" ngay trên giao diện web mà không cần sửa code).
 *
 * Cấu trúc mỗi mục từ:
 * {
 *   id: 'u1-word',                 // Mã duy nhất (không trùng nhau)
 *   unitId: 'unit-1',              // Mã nhóm Unit (dùng để gom & lọc)
 *   unitTitle: 'Unit 1: Học thuật & Tư duy',
 *   unitScope: 'Phân tích, lập luận và đánh giá thông tin',
 *   word: 'analyze',               // Từ vựng tiếng Anh
 *   partOfSpeech: 'v.',            // Loại từ: n. / v. / adj. / adv. / phrase
 *   ipa: '/ˈæn.ə.laɪz/',           // Phiên âm IPA
 *   meaningVi: 'phân tích chi tiết',
 *   exampleEn: 'Researchers need to analyze the survey data carefully before publishing.',
 *   exampleVi: 'Các nhà nghiên cứu cần phân tích kỹ dữ liệu khảo sát trước khi công bố.',
 *   definitionEn: 'To examine something methodically and in detail to understand or explain it.',
 *   nuance: 'Trang trọng hơn "look at", thường nhấn mạnh việc bóc tách từng yếu tố có hệ thống.',
 *   collocations: ['analyze data', 'analyze a problem', 'critically analyze'],
 *   tipVi: 'Dễ nhầm với "evaluate" (đánh giá giá trị/chất lượng). "Analyze" thiên về mổ xẻ cấu trúc trước khi kết luận.',
 *   imageUrl: ''                   // (Tùy chọn) URL ảnh minh họa nếu có
 * }
 */

export const SAMPLE_VOCAB: VocabItem[] = [
  {
    id: 'u1-analyze',
    unitId: 'unit-1',
    unitTitle: 'Unit 1: Học thuật & Tư duy',
    unitScope: 'Phân tích, lập luận và giải quyết vấn đề',
    word: 'analyze',
    partOfSpeech: 'v.',
    ipa: '/ˈæn.ə.laɪz/',
    meaningVi: 'phân tích chi tiết, mổ xẻ cấu trúc',
    exampleEn:
      'Researchers need to analyze the survey results carefully before drawing any final conclusions.',
    exampleVi:
      'Các nhà nghiên cứu cần phân tích kỹ kết quả khảo sát trước khi đưa ra bất kỳ kết luận cuối cùng nào.',
    definitionEn:
      'To examine something methodically and in detail, typically to explain or interpret it.',
    nuance:
      'Mang sắc thái học thuật và có hệ thống; trong tiếng Anh-Anh viết là "analyse".',
    collocations: ['analyze data', 'analyze trends', 'critically analyze'],
    tipVi:
      'Phân biệt với "evaluate": analyze là tách nhỏ để hiểu nguyên nhân/cấu trúc, còn evaluate là đánh giá tốt hay chưa tốt.',
  },
  {
    id: 'u1-coherent',
    unitId: 'unit-1',
    unitTitle: 'Unit 1: Học thuật & Tư duy',
    unitScope: 'Phân tích, lập luận và giải quyết vấn đề',
    word: 'coherent',
    partOfSpeech: 'adj.',
    ipa: '/koʊˈhɪr.ənt/',
    meaningVi: 'mạch lạc, chặt chẽ, nhất quán',
    exampleEn:
      'Her essay presented a coherent argument supported by clear evidence from three studies.',
    exampleVi:
      'Bài luận của cô ấy trình bày một lập luận mạch lạc, được củng cố bởi bằng chứng rõ ràng từ ba nghiên cứu.',
    definitionEn:
      'Logical, well-structured, and easy to understand because all parts fit together smoothly.',
    nuance:
      'Thường dùng cho bài viết, bài thuyết trình, chiến lược hoặc lời giải thích khi các ý liên kết tự nhiên.',
    collocations: ['coherent argument', 'coherent strategy', 'coherent explanation'],
    tipVi:
      'Đừng nhầm với "consistent" (không thay đổi/mâu thuẫn). Một ý kiến có thể "consistent" nhưng chưa chắc đã "coherent" (dễ hiểu và logic).',
  },
  {
    id: 'u1-pragmatic',
    unitId: 'unit-1',
    unitTitle: 'Unit 1: Học thuật & Tư duy',
    unitScope: 'Phân tích, lập luận và giải quyết vấn đề',
    word: 'pragmatic',
    partOfSpeech: 'adj.',
    ipa: '/præɡˈmæt.ɪk/',
    meaningVi: 'thực tế, thiết thực (ưu tiên hiệu quả)',
    exampleEn:
      'Instead of waiting for an ideal budget, the team took a pragmatic approach to launch the pilot.',
    exampleVi:
      'Thay vì chờ đợi ngân sách lý tưởng, cả nhóm đã chọn cách tiếp cận thực tế để triển khai bản thử nghiệm.',
    definitionEn:
      'Dealing with things sensibly and realistically based on practical considerations rather than theory.',
    nuance:
      'Thường mang nghĩa tích cực (khôn ngoan, biết điều chỉnh theo hoàn cảnh), trái với "idealistic".',
    collocations: ['pragmatic approach', 'pragmatic solution', 'pragmatic decision'],
    tipVi:
      'Khác với "practical": practical mô tả vật/cách làm hữu ích, còn pragmatic nhấn mạnh thái độ tư duy linh hoạt theo kết quả thực tế.',
  },
  {
    id: 'u2-articulate',
    unitId: 'unit-2',
    unitTitle: 'Unit 2: Giao tiếp & Công việc',
    unitScope: 'Trình bày ý tưởng, phối hợp đội nhóm và ra quyết định',
    word: 'articulate',
    partOfSpeech: 'v.',
    ipa: '/ɑːrˈtɪk.jə.leɪt/',
    meaningVi: 'diễn đạt rõ ràng, mạch lạc',
    exampleEn:
      'During the interview, Minh was able to articulate his career goals with calm confidence.',
    exampleVi:
      'Trong buổi phỏng vấn, Minh đã diễn đạt rõ ràng mục tiêu nghề nghiệp của mình với sự tự tin điềm tĩnh.',
    definitionEn:
      'To express an idea, feeling, or opinion clearly and effectively in words.',
    nuance:
      'Khi là tính từ (/ɑːrˈtɪk.jə.lət/), từ này mô tả người nói năng lưu loát và sắc sảo.',
    collocations: ['articulate a vision', 'articulate concerns', 'clearly articulate'],
    tipVi:
      'Lưu ý hai cách đọc: động từ nhấn âm cuối /leɪt/ ("diễn đạt"), còn tính từ đọc nhẹ /lət/ ("hoạt ngôn, rõ lời").',
  },
  {
    id: 'u2-delegate',
    unitId: 'unit-2',
    unitTitle: 'Unit 2: Giao tiếp & Công việc',
    unitScope: 'Trình bày ý tưởng, phối hợp đội nhóm và ra quyết định',
    word: 'delegate',
    partOfSpeech: 'v.',
    ipa: '/ˈdel.ə.ɡeɪt/',
    meaningVi: 'giao việc, ủy quyền',
    exampleEn:
      'Effective managers learn to delegate routine tasks so they can focus on long-term planning.',
    exampleVi:
      'Những quản lý hiệu quả học cách giao các công việc thường ngày để tập trung vào kế hoạch dài hạn.',
    definitionEn:
      'To entrust a task, responsibility, or authority to another person, typically someone less senior.',
    nuance:
      'Trong môi trường công sở, đây là kỹ năng lãnh đạo tích cực, không mang nghĩa "đùn đẩy trách nhiệm".',
    collocations: ['delegate tasks', 'delegate authority', 'delegate responsibility'],
    tipVi:
      'Khi là danh từ (/ˈdel.ə.ɡət/), từ này có nghĩa là "đại biểu" tham dự hội nghị.',
  },
  {
    id: 'u2-consensus',
    unitId: 'unit-2',
    unitTitle: 'Unit 2: Giao tiếp & Công việc',
    unitScope: 'Trình bày ý tưởng, phối hợp đội nhóm và ra quyết định',
    word: 'consensus',
    partOfSpeech: 'n.',
    ipa: '/kənˈsen.səs/',
    meaningVi: 'sự đồng thuận, nhất trí chung',
    exampleEn:
      'After two hours of discussion, the committee finally reached a consensus on the project timeline.',
    exampleVi:
      'Sau hai giờ thảo luận, hội đồng cuối cùng đã đạt được sự đồng thuận về tiến độ dự án.',
    definitionEn:
      'A general agreement reached by a group of people after discussion.',
    nuance:
      'Không nhất thiết 100% mọi người giống hệt nhau, mà là tất cả chấp nhận và ủng hộ quyết định chung.',
    collocations: ['reach a consensus', 'build consensus', 'broad consensus'],
    tipVi:
      'Hay viết sai chính tả thành "concensus". Hãy nhớ gốc "sense" (cùng cảm nhận/suy nghĩ) -> con-sen-sus.',
  },
  {
    id: 'u3-resilient',
    unitId: 'unit-3',
    unitTitle: 'Unit 3: Đời sống & Biến đổi',
    unitScope: 'Thích nghi, bền bỉ và linh hoạt trước thay đổi',
    word: 'resilient',
    partOfSpeech: 'adj.',
    ipa: '/rɪˈzɪl.jənt/',
    meaningVi: 'kiên cường, nhanh chóng phục hồi',
    exampleEn:
      'Small local businesses proved remarkably resilient throughout the sudden economic downturn.',
    exampleVi:
      'Các doanh nghiệp nhỏ tại địa phương tỏ ra đặc biệt kiên cường trong suốt giai đoạn suy thoái kinh tế đột ngột.',
    definitionEn:
      'Able to withstand or recover quickly from difficult conditions, setbacks, or shocks.',
    nuance:
      'Khác với sự chịu đựng thụ động, "resilient" nhấn mạnh khả năng bật dậy mạnh mẽ sau khó khăn.',
    collocations: ['resilient mindset', 'resilient economy', 'highly resilient'],
    tipVi:
      'So sánh với "stubborn" (cứng đầu) hay "tough" (cứng rắn). Resilient vừa có sức bền vừa có độ đàn hồi để thích nghi.',
  },
  {
    id: 'u3-versatile',
    unitId: 'unit-3',
    unitTitle: 'Unit 3: Đời sống & Biến đổi',
    unitScope: 'Thích nghi, bền bỉ và linh hoạt trước thay đổi',
    word: 'versatile',
    partOfSpeech: 'adj.',
    ipa: '/ˈvɜːr.sə.təl/',
    meaningVi: 'đa năng, linh hoạt nhiều công dụng',
    exampleEn:
      'A versatile software tool allows students to take notes, review flashcards, and track progress in one place.',
    exampleVi:
      'Một công cụ phần mềm đa năng cho phép học viên ghi chú, ôn flashcard và theo dõi tiến độ tại cùng một nơi.',
    definitionEn:
      'Able to adapt or be adapted to many different functions, activities, or situations.',
    nuance:
      'Dùng được cho cả con người (đa tài, dễ thích ứng) lẫn đồ vật/công cụ (nhiều công dụng).',
    collocations: ['versatile tool', 'versatile player', 'versatile ingredient'],
    tipVi:
      'Chú ý cách đọc: Anh-Mỹ đọc âm cuối nhẹ /təl/, Anh-Anh thường đọc /taɪl/.',
  },
];

export const QUICK_IMPORT_TEMPLATE = `Unit 4: Công nghệ | streamline | v. | /ˈstriːm.laɪn/ | tinh gọn, tối ưu hóa quy trình | The new app helps streamline daily vocabulary review for busy learners. | Ứng dụng mới giúp tinh gọn việc ôn từ vựng hằng ngày cho người học bận rộn. | To make a system or process simpler and more efficient. | Thường dùng cho quy trình, tổ chức hoặc giao diện. | streamline workflow, streamline operations | Đừng nhầm với "simplify" (chỉ đơn giản hóa); streamline nhấn mạnh tốc độ và hiệu quả.
Unit 4: Công nghệ | intuitive | adj. | /ɪnˈtuː.ɪ.tɪv/ | trực quan, dễ dùng ngay | Students love the intuitive layout because they do not need a manual. | Học viên thích bố cục trực quan vì không cần sách hướng dẫn. | Easy to understand or operate without explicit instruction. | Thường mô tả thiết kế UI/UX, công cụ hoặc trực giác con người. | intuitive interface, intuitive design | Phân biệt với "simple": đơn giản nhưng vẫn có thể khó tìm nút; intuitive nghĩa là nhìn vào biết ngay cách bấm.`;
