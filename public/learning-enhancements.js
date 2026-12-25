(function attachLearningEnhancements(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CNXHKHQuestionEnhancements = api;
  if (root && Array.isArray(root.CNXH_QUESTION_BANK)) api.applyOverrides(root.CNXH_QUESTION_BANK);
})(typeof window !== 'undefined' ? window : null, function createLearningEnhancements() {
  'use strict';

  const CURATED = {
    'CH01-Q0002': {
      stem: 'Học thuyết nào sau đây là một trong ba tiền đề khoa học tự nhiên của chủ nghĩa xã hội khoa học?',
      options: ['Thuyết địa tâm do Ptolemy hệ thống hóa.', 'Thuyết tương đối do Albert Einstein xây dựng.', 'Học thuyết tiến hóa các loài.', 'Thuyết Big Bang về nguồn gốc vũ trụ.'],
      correctIndex: 2,
      explanation: 'Học thuyết tiến hóa các loài là một trong ba tiền đề khoa học tự nhiên được nêu cùng định luật bảo toàn và chuyển hóa năng lượng, học thuyết tế bào.',
      optionExplanations: [
        'Thuyết địa tâm không thuộc ba tiền đề khoa học tự nhiên được xác định cho sự ra đời của chủ nghĩa xã hội khoa học.',
        'Thuyết tương đối ra đời vào đầu thế kỷ XX, không phải tiền đề khoa học tự nhiên được nêu trong nội dung này.',
        'Đúng. Học thuyết tiến hóa các loài góp phần khẳng định giới tự nhiên vận động, biến đổi và phát triển theo quy luật.',
        'Thuyết Big Bang không thuộc bộ ba tiền đề khoa học tự nhiên được xác định trong nội dung môn học.'
      ]
    },
    'CH01-Q0003': {
      stem: 'Triết học cổ điển Đức đóng góp tiền đề nào cho sự hình thành chủ nghĩa xã hội khoa học?',
      options: ['Tiền đề triết học cho sự hình thành chủ nghĩa xã hội khoa học.', 'Tiền đề kinh tế chính trị học từ các nhà kinh tế cổ điển Anh.', 'Tiền đề tư tưởng từ chủ nghĩa xã hội không tưởng Pháp.', 'Tiền đề triết học kinh viện của châu Âu trung cổ.'],
      correctIndex: 0,
      explanation: 'Triết học cổ điển Đức cung cấp tiền đề triết học. Hai tiền đề tư tưởng lý luận còn lại là kinh tế chính trị học cổ điển Anh và chủ nghĩa xã hội không tưởng Pháp.',
      optionExplanations: [
        'Đúng. Triết học cổ điển Đức, đặc biệt là tư tưởng của Hegel và Feuerbach, tạo tiền đề triết học cho sự hình thành chủ nghĩa xã hội khoa học.',
        'Đây là tiền đề kinh tế chính trị học cổ điển Anh, gắn với Adam Smith và David Ricardo, không phải đóng góp của triết học cổ điển Đức.',
        'Đây là tiền đề tư tưởng lý luận từ chủ nghĩa xã hội không tưởng Pháp, không phải vai trò của triết học cổ điển Đức.',
        'Triết học kinh viện trung cổ không phải tiền đề triết học được xác định trong hệ thống tiền đề tư tưởng lý luận này.'
      ]
    },
    'CH01-Q0010': {
      stem: 'Một nội dung Lênin thực hiện trong thời kỳ trước Cách mạng Tháng Mười nhằm bảo vệ và phát triển chủ nghĩa xã hội khoa học là gì?',
      options: ['Đấu tranh chống các trào lưu phi mác-xít.', 'Tập trung cải cách bộ máy hành chính của nhà nước Xô viết.', 'Tổ chức xây dựng nhà nước Xô viết sau cách mạng.', 'Triển khai chính sách kinh tế mới trong thời kỳ xây dựng CNXH.'],
      correctIndex: 0,
      explanation: 'Trong thời kỳ trước Cách mạng Tháng Mười, Lênin đấu tranh chống các trào lưu phi mác-xít, kế thừa lý luận về chính đảng và phát triển tư tưởng cách mạng không ngừng.',
      optionExplanations: [
        'Đúng. Đấu tranh chống các trào lưu phi mác-xít là một nội dung lý luận của Lênin trước Cách mạng Tháng Mười.',
        'Cải cách bộ máy hành chính nhà nước là vấn đề được Lênin bàn đến trong giai đoạn sau Cách mạng Tháng Mười, không phải nội dung đang hỏi.',
        'Xây dựng nhà nước Xô viết thuộc giai đoạn sau khi cách mạng thắng lợi, không phải hoạt động trước cách mạng.',
        'Chính sách kinh tế mới được triển khai sau Cách mạng Tháng Mười, nên không phù hợp với mốc thời gian trong câu hỏi.'
      ]
    },
    'CH01-Q0016': {
      stem: 'Nhóm nào gồm các phương pháp liên ngành có thể được sử dụng trong nghiên cứu chủ nghĩa xã hội khoa học?',
      options: ['Chủ nghĩa duy vật biện chứng và chủ nghĩa duy vật lịch sử.', 'Kết hợp phương pháp logic với phương pháp lịch sử.', 'Khảo sát và phân tích chính trị – xã hội trên cơ sở điều kiện kinh tế – xã hội cụ thể.', 'Phân tích, tổng hợp, thống kê, so sánh, điều tra xã hội học, sơ đồ hóa và mô hình hóa.'],
      correctIndex: 3,
      explanation: 'Phân tích, tổng hợp, thống kê, so sánh, điều tra xã hội học, sơ đồ hóa và mô hình hóa là nhóm phương pháp liên ngành, tổng hợp.',
      optionExplanations: [
        'Đây là phương pháp luận chung nhất, không phải nhóm phương pháp liên ngành được hỏi.',
        'Đây là cặp phương pháp cụ thể kết hợp logic và lịch sử, không phải danh sách phương pháp liên ngành.',
        'Đây là phương pháp khảo sát và phân tích chính trị – xã hội dựa trên điều kiện kinh tế – xã hội cụ thể; nó được xem là phương pháp đặc thù của CNXHKH.',
        'Đúng. Đây là các phương pháp liên ngành, tổng hợp có thể kết hợp để phân tích những hiện tượng chính trị – xã hội.'
      ]
    },
    'CH01-Q0018': {
      stem: 'Sứ mệnh lịch sử của giai cấp nào là trọng tâm nghiên cứu của chủ nghĩa xã hội khoa học?',
      options: ['Giai cấp tư sản.', 'Giai cấp nông dân.', 'Giai cấp công nhân.', 'Tầng lớp trí thức.'],
      correctIndex: 2,
      explanation: 'Chủ nghĩa xã hội khoa học nghiên cứu sứ mệnh lịch sử của giai cấp công nhân và quá trình hiện thực hóa hình thái kinh tế – xã hội cộng sản chủ nghĩa.',
      optionExplanations: [
        'Giai cấp tư sản là lực lượng đối lập về lợi ích trong quan hệ tư bản – lao động, không phải giai cấp giữ vị trí trung tâm trong đối tượng nghiên cứu này.',
        'Giai cấp nông dân là lực lượng quan trọng của cách mạng và khối liên minh, nhưng không phải giai cấp có sứ mệnh lịch sử là trọng tâm nghiên cứu của CNXHKH.',
        'Đúng. Sứ mệnh lịch sử của giai cấp công nhân là nội dung trung tâm của chủ nghĩa xã hội khoa học.',
        'Trí thức có vai trò quan trọng trong khối liên minh và sự phát triển xã hội, nhưng không phải giai cấp được xác định là chủ thể trung tâm của sứ mệnh lịch sử này.'
      ]
    },
    'CH02-Q0002': {
      stem: 'Trong nội dung kinh tế của sứ mệnh lịch sử, giai cấp công nhân giữ vai trò chủ thể của quá trình nào?',
      options: ['Tổ chức và phân phối quyền lực trong bộ máy nhà nước.', 'Phát triển sản xuất hiện đại, tạo tiền đề vật chất cho xã hội mới.', 'Xây dựng hệ giá trị văn hóa và nền tảng tư tưởng mới.', 'Cải tạo các quan hệ chính trị – xã hội của xã hội cũ.'],
      correctIndex: 1,
      explanation: 'Ở phương diện kinh tế, giai cấp công nhân là chủ thể của quá trình sản xuất hiện đại, tạo tiền đề vật chất cho xã hội mới ra đời.',
      optionExplanations: [
        'Đây là nội dung thuộc phương diện chính trị – xã hội, không phải vai trò kinh tế được hỏi.',
        'Đúng. Sản xuất hiện đại tạo cơ sở vật chất cho xã hội mới và là nội dung kinh tế cơ bản của sứ mệnh lịch sử GCCN.',
        'Xây dựng hệ giá trị và nền tảng tư tưởng thuộc phương diện văn hóa – tư tưởng.',
        'Cải tạo xã hội cũ và tổ chức quyền lực thuộc phương diện chính trị – xã hội, không phải nội dung kinh tế trực tiếp.'
      ]
    },
    'CH02-Q0004': {
      stem: 'Nhóm giá trị nào thuộc hệ giá trị mới mà giai cấp công nhân góp phần xây dựng?',
      options: ['Cạnh tranh tuyệt đối, tích lũy tư nhân và lợi nhuận tối đa.', 'Trật tự đẳng cấp, đặc quyền dòng dõi và phục tùng thân phận.', 'Lao động, công bằng, dân chủ, bình đẳng và tự do.', 'Quyền lực tập trung, phân biệt địa vị và bất bình đẳng xã hội.'],
      correctIndex: 2,
      explanation: 'Nội dung văn hóa – tư tưởng của sứ mệnh lịch sử GCCN hướng tới xây dựng hệ giá trị mới: lao động, công bằng, dân chủ, bình đẳng và tự do.',
      optionExplanations: [
        'Phương án này nhấn mạnh lợi ích tư bản và tích lũy tư nhân, không phải hệ giá trị mới được xác định trong nội dung sứ mệnh GCCN.',
        'Đặc quyền dòng dõi và đẳng cấp là các quan hệ bất bình đẳng cũ, trái với hệ giá trị mới được nêu.',
        'Đúng. Đây là các giá trị cốt lõi thuộc nội dung văn hóa – tư tưởng của sứ mệnh lịch sử GCCN.',
        'Tập trung đặc quyền và phân biệt địa vị không thể hiện các giá trị công bằng, dân chủ, bình đẳng và tự do.'
      ]
    },
    'CH02-Q0008': {
      stem: 'Trong các nước tư bản chủ nghĩa hiện nay, mục tiêu đấu tranh trực tiếp của giai cấp công nhân là gì?',
      options: ['Chống bất công và bất bình đẳng xã hội.', 'Giành chính quyền về tay giai cấp công nhân và nhân dân lao động.', 'Giải quyết các nhiệm vụ của thời kỳ quá độ lên CNXH.', 'Lãnh đạo sự nghiệp đổi mới trong các nước xã hội chủ nghĩa.'],
      correctIndex: 0,
      explanation: 'Ở các nước tư bản chủ nghĩa, mục tiêu trực tiếp là chống bất công và bất bình đẳng xã hội; mục tiêu lâu dài là giành chính quyền về tay GCCN và nhân dân lao động.',
      optionExplanations: [
        'Đúng. Đây là mục tiêu đấu tranh trực tiếp của GCCN trong các nước tư bản chủ nghĩa hiện nay.',
        'Đây là mục tiêu lâu dài được nêu riêng, không phải mục tiêu đấu tranh trực tiếp trong câu hỏi.',
        'Đây là nhiệm vụ được đặt ra với GCCN ở các nước xã hội chủ nghĩa trong quá trình xây dựng CNXH, không phải bối cảnh các nước tư bản.',
        'Lãnh đạo sự nghiệp đổi mới là nhiệm vụ gắn với các nước xã hội chủ nghĩa, không phải mục tiêu đấu tranh trực tiếp của GCCN trong các nước tư bản.'
      ]
    },
    'CH02-Q0018': {
      stem: 'Theo phương diện chính trị – xã hội, giai cấp công nhân không sở hữu loại tư liệu nào?',
      options: ['Các tư liệu sản xuất chủ yếu của xã hội.', 'Các phương tiện sinh hoạt và tài sản tiêu dùng cá nhân.', 'Những công cụ lao động cá nhân phục vụ sinh hoạt hằng ngày.', 'Những sản phẩm tiêu dùng do người lao động tạo ra.'],
      correctIndex: 0,
      explanation: 'Đặc điểm chính trị – xã hội của GCCN là trực tiếp hoặc gián tiếp vận hành các cơ sở sản xuất công nghiệp hiện đại, xã hội hóa cao nhưng không sở hữu tư liệu sản xuất chủ yếu của xã hội.',
      optionExplanations: [
        'Đúng. Không sở hữu tư liệu sản xuất chủ yếu là đặc điểm quan trọng để xác định vị trí của GCCN trong quan hệ sản xuất.',
        'Tài sản tiêu dùng cá nhân không đồng nhất với tư liệu sản xuất chủ yếu của xã hội; câu hỏi đang nói đến quyền sở hữu trong quan hệ sản xuất.',
        'Công cụ cá nhân phục vụ sinh hoạt không phải tư liệu sản xuất chủ yếu được nêu trong đặc điểm GCCN.',
        'Sản phẩm tiêu dùng là kết quả hoặc hàng hóa phục vụ nhu cầu, không phải nhóm tư liệu sản xuất chủ yếu được hỏi.'
      ]
    },
    'CH02-Q0020': {
      stem: 'Trong nội dung kinh tế của sứ mệnh lịch sử, giai cấp công nhân giữ vai trò nòng cốt trong quá trình nào?',
      options: ['Giải phóng lực lượng sản xuất.', 'Tổ chức phân phối quyền lực nhà nước.', 'Xây dựng và củng cố hệ tư tưởng của giai cấp công nhân.', 'Thiết lập các chuẩn mực văn hóa và quan hệ gia đình.'],
      correctIndex: 0,
      explanation: 'Ở phương diện kinh tế, GCCN đóng vai trò nòng cốt trong quá trình giải phóng lực lượng sản xuất, đồng thời đi đầu trong công nghiệp hóa, hiện đại hóa.',
      optionExplanations: [
        'Đúng. Giải phóng lực lượng sản xuất là một nội dung kinh tế quan trọng của sứ mệnh lịch sử GCCN.',
        'Phân phối quyền lực nhà nước thuộc phương diện chính trị – xã hội.',
        'Xây dựng hệ tư tưởng thuộc phương diện văn hóa – tư tưởng.',
        'Chuẩn mực văn hóa và quan hệ gia đình không phải nội dung kinh tế đang được hỏi.'
      ]
    },
    'CH03-Q0002': {
      stem: 'Trong trình tự phát triển từ thấp đến cao của các hình thái kinh tế – xã hội, hình thái nào xuất hiện đầu tiên?',
      options: ['Hình thái kinh tế – xã hội tư bản chủ nghĩa.', 'Hình thái kinh tế – xã hội cộng sản nguyên thủy.', 'Hình thái kinh tế – xã hội xã hội chủ nghĩa.', 'Hình thái kinh tế – xã hội phong kiến.'],
      correctIndex: 1,
      explanation: 'Cộng sản nguyên thủy là hình thái kinh tế – xã hội xuất hiện đầu tiên trong trình tự phát triển lịch sử từ thấp đến cao.',
      optionExplanations: [
        'Tư bản chủ nghĩa xuất hiện sau các hình thái chiếm hữu nô lệ và phong kiến, không phải hình thái đầu tiên.',
        'Đúng. Cộng sản nguyên thủy là hình thái kinh tế – xã hội đầu tiên trong trình tự lịch sử.',
        'Xã hội chủ nghĩa là giai đoạn thấp của hình thái kinh tế – xã hội cộng sản chủ nghĩa, xuất hiện sau chủ nghĩa tư bản.',
        'Phong kiến xuất hiện sau hình thái chiếm hữu nô lệ, nên không đứng đầu trình tự.'
      ]
    },
    'CH03-Q0006': {
      stem: 'Quá độ trực tiếp lên chủ nghĩa xã hội được hiểu là chuyển tiếp từ hình thái kinh tế – xã hội nào?',
      options: ['Từ chủ nghĩa tư bản phát triển lên chủ nghĩa xã hội.', 'Từ xã hội phong kiến trở về cộng sản nguyên thủy.', 'Từ chủ nghĩa xã hội chuyển ngược sang chủ nghĩa tư bản.', 'Từ xã hội chiếm hữu nô lệ lên xã hội phong kiến.'],
      correctIndex: 0,
      explanation: 'Quá độ trực tiếp là con đường chuyển từ chủ nghĩa tư bản phát triển lên chủ nghĩa xã hội; quá độ gián tiếp được đặt ra với những nước chưa trải qua giai đoạn tư bản chủ nghĩa phát triển đầy đủ.',
      optionExplanations: [
        'Đúng. Đây là cách hiểu về con đường quá độ trực tiếp từ chủ nghĩa tư bản lên chủ nghĩa xã hội.',
        'Đây là sự đảo ngược trình tự lịch sử và không mô tả con đường quá độ lên CNXH.',
        'Đây là chiều vận động ngược với quá trình quá độ lên CNXH.',
        'Đây là trình tự chuyển đổi giữa các hình thái xã hội trước chủ nghĩa tư bản, không phải quá độ trực tiếp lên CNXH.'
      ]
    },
    'CH03-Q0008': {
      stem: 'Đặc điểm chính trị của thời kỳ quá độ lên CNXH là gì?',
      options: ['Thiết lập và tăng cường chuyên chính vô sản.', 'Tồn tại nền kinh tế nhiều thành phần, có thành phần đối lập.', 'Tồn tại nhiều tư tưởng, chủ yếu là tư tưởng vô sản và tư tưởng tư sản.', 'Tồn tại nhiều giai cấp, tầng lớp vừa hợp tác vừa đấu tranh.'],
      correctIndex: 0,
      explanation: 'Trong lĩnh vực chính trị, thời kỳ quá độ đặt ra yêu cầu thiết lập và tăng cường chuyên chính vô sản. Các phương án còn lại lần lượt mô tả đặc điểm kinh tế, tư tưởng – văn hóa và xã hội.',
      optionExplanations: [
        'Đúng. Đây là đặc điểm thuộc lĩnh vực chính trị của thời kỳ quá độ.',
        'Đây là đặc điểm kinh tế: nền kinh tế nhiều thành phần còn tồn tại, trong đó có thành phần đối lập.',
        'Đây là đặc điểm tư tưởng – văn hóa, không phải lĩnh vực chính trị.',
        'Đây là đặc điểm xã hội, phản ánh sự tồn tại của nhiều giai cấp, tầng lớp và quan hệ vừa hợp tác vừa đấu tranh.'
      ]
    },
    'CH03-Q0014': {
      stem: 'Đặc trưng nào được nêu ở vị trí thứ nhất trong mô hình chủ nghĩa xã hội ở Việt Nam?',
      options: ['Có nền văn hóa tiên tiến, đậm đà bản sắc dân tộc.', 'Con người có cuộc sống ấm no, tự do, hạnh phúc và có điều kiện phát triển toàn diện.', 'Dân giàu, nước mạnh, dân chủ, công bằng, văn minh.', 'Có nền kinh tế phát triển cao dựa trên lực lượng sản xuất hiện đại và quan hệ sản xuất phù hợp.'],
      correctIndex: 2,
      explanation: 'Mô hình CNXH ở Việt Nam nêu “dân giàu, nước mạnh, dân chủ, công bằng, văn minh” ở vị trí thứ nhất. Các lựa chọn còn lại cũng là những đặc trưng nhưng ở vị trí khác trong danh sách.',
      optionExplanations: [
        'Đây là một đặc trưng của CNXH ở Việt Nam, nhưng không phải đặc trưng được nêu ở vị trí thứ nhất.',
        'Đây cũng là một đặc trưng của CNXH ở Việt Nam, nhưng được nêu ở vị trí sau trong danh sách.',
        'Đúng. Đây là đặc trưng mở đầu của mô hình CNXH ở Việt Nam.',
        'Đây là một đặc trưng về kinh tế của CNXH ở Việt Nam, không phải đặc trưng đứng đầu danh sách.'
      ]
    },
    'CH04-Q0008': {
      stem: 'Về phương diện chính trị, bản chất dân chủ xã hội chủ nghĩa thể hiện ở nội dung nào?',
      options: ['Quyền lực của nhân dân được thực hiện trên các lĩnh vực xã hội dưới sự lãnh đạo của Đảng Cộng sản.', 'Quyền lực chính trị tập trung vào giai cấp tư sản và nhóm sở hữu tư liệu sản xuất chủ yếu.', 'Quyền lực chính trị thuộc về tầng lớp chủ nô và loại trừ nô lệ khỏi quyền làm chủ.', 'Quyền lực nhà nước tập trung trong tay vua và tầng lớp quý tộc phong kiến.'],
      correctIndex: 0,
      explanation: 'Bản chất chính trị của dân chủ XHCN gắn với vai trò lãnh đạo của Đảng Cộng sản và việc thực hiện quyền lực của nhân dân trên các lĩnh vực xã hội.',
      optionExplanations: [
        'Đúng. Đây là nội dung thể hiện bản chất chính trị của dân chủ xã hội chủ nghĩa.',
        'Đây là đặc điểm quyền lực của nền dân chủ tư sản khi quyền lực chủ yếu thuộc về giai cấp thống trị, không phải dân chủ XHCN.',
        'Đây là đặc điểm dân chủ chủ nô, trong đó quyền làm chủ bị giới hạn và loại trừ nô lệ.',
        'Đây là mô hình quyền lực chuyên chế phong kiến, không phải nền dân chủ XHCN.'
      ]
    },
    'CH04-Q0009': {
      stem: 'Hệ tư tưởng nào giữ vai trò chủ đạo trong bản chất tư tưởng của nền dân chủ xã hội chủ nghĩa?',
      options: ['Triết học cổ điển Đức.', 'Chủ nghĩa Mác – Lênin.', 'Kinh tế chính trị học cổ điển Anh.', 'Chủ nghĩa xã hội không tưởng Pháp.'],
      correctIndex: 1,
      explanation: 'Chủ nghĩa Mác – Lênin, hệ tư tưởng của giai cấp công nhân, giữ vai trò chủ đạo trong bản chất tư tưởng của nền dân chủ XHCN.',
      optionExplanations: [
        'Triết học cổ điển Đức là một tiền đề tư tưởng lý luận cho sự hình thành CNXHKH, không phải hệ tư tưởng giữ vai trò chủ đạo được hỏi.',
        'Đúng. Chủ nghĩa Mác – Lênin là hệ tư tưởng của giai cấp công nhân và giữ vai trò chủ đạo.',
        'Kinh tế chính trị học cổ điển Anh là một tiền đề lý luận, không phải hệ tư tưởng chủ đạo của dân chủ XHCN.',
        'Chủ nghĩa xã hội không tưởng Pháp là một tiền đề tư tưởng lý luận, không phải hệ tư tưởng chủ đạo được hỏi.'
      ]
    },
    'CH04-Q0082': {
      stem: 'Sứ mệnh của Nhà nước xã hội chủ nghĩa được xác định chủ yếu là gì?',
      options: ['Duy trì bộ máy nhà nước tư sản và bảo vệ quan hệ thống trị của giai cấp tư sản.', 'Tổ chức, quản lý xã hội nhưng không thay đổi địa vị làm chủ của các giai cấp cũ.', 'Bảo vệ đặc quyền kinh tế – chính trị của nhóm sở hữu tư liệu sản xuất chủ yếu.', 'Xây dựng thành công CNXH và đưa nhân dân lao động lên địa vị làm chủ trên các mặt đời sống xã hội.'],
      correctIndex: 3,
      explanation: 'Nhà nước XHCN có sứ mệnh xây dựng thành công CNXH, đưa nhân dân lao động lên địa vị làm chủ trên các mặt của đời sống xã hội.',
      optionExplanations: [
        'Nội dung này mô tả việc duy trì nhà nước tư sản, trái với bản chất và sứ mệnh của nhà nước XHCN.',
        'Nhà nước XHCN không chỉ quản lý xã hội mà còn gắn với quá trình cải biến xã hội và đưa nhân dân lao động lên địa vị làm chủ.',
        'Bảo vệ đặc quyền của một nhóm sở hữu tư liệu sản xuất không phù hợp với bản chất chăm lo lợi ích của đại đa số nhân dân lao động.',
        'Đúng. Đây là nội dung cốt lõi trong định nghĩa và sứ mệnh của nhà nước xã hội chủ nghĩa.'
      ]
    },
    'CH04-Q0088': {
      stem: 'Phân loại theo lĩnh vực tác động, chức năng của Nhà nước xã hội chủ nghĩa gồm nhóm nào?',
      options: ['Chức năng đối nội và chức năng đối ngoại.', 'Chức năng chính trị, kinh tế, xã hội và văn hóa.', 'Chức năng giai cấp và chức năng xã hội.', 'Chức năng lập pháp, hành pháp và tư pháp.'],
      correctIndex: 1,
      explanation: 'Theo lĩnh vực tác động, chức năng Nhà nước XHCN gồm chính trị, kinh tế, xã hội và văn hóa. Đối nội – đối ngoại là phân loại theo phạm vi tác động; chức năng giai cấp – xã hội là phân loại theo tính chất.',
      optionExplanations: [
        'Đây là cách phân loại theo phạm vi tác động, không phải theo lĩnh vực tác động.',
        'Đúng. Đây là bốn lĩnh vực tác động: chính trị, kinh tế, xã hội và văn hóa.',
        'Đây là cách phân loại theo tính chất của chức năng nhà nước, không phải theo lĩnh vực tác động.',
        'Đây là cách mô tả các quyền/lĩnh vực quyền lực nhà nước, không phải nhóm chức năng được phân loại trong bài học này.'
      ]
    },
    'CH04-Q0101': {
      stem: 'Hình thức dân chủ trực tiếp được nhận diện qua đặc điểm nào?',
      options: ['Nhân dân bầu người đại diện để thay mình thực hiện quyền lực nhà nước.', 'Nhân dân bằng hành động trực tiếp của mình thực hiện quyền làm chủ nhà nước và xã hội.', 'Cơ quan hành chính chỉ định người đại diện cho cộng đồng dân cư.', 'Quyền lực nhà nước được kế thừa theo quan hệ huyết thống.'],
      correctIndex: 1,
      explanation: 'Dân chủ trực tiếp là hình thức nhân dân trực tiếp thực hiện quyền làm chủ nhà nước và xã hội, khác với dân chủ gián tiếp thông qua đại diện.',
      optionExplanations: [
        'Đây là đặc điểm của dân chủ gián tiếp/đại diện, không phải dân chủ trực tiếp.',
        'Đúng. Người dân trực tiếp tham gia thực hiện quyền làm chủ thay vì chỉ thông qua người đại diện.',
        'Việc cơ quan hành chính chỉ định người đại diện không thể hiện quyền trực tiếp làm chủ của nhân dân.',
        'Kế thừa quyền lực theo huyết thống là đặc điểm của mô hình quân chủ, không phải hình thức dân chủ.'
      ]
    },
    'CH05-Q0003': {
      stem: 'Trong các loại cơ cấu xã hội, chủ nghĩa xã hội khoa học tập trung nghiên cứu loại cơ cấu nào?',
      options: ['Cơ cấu xã hội – giai cấp.', 'Cơ cấu xã hội – dân cư.', 'Cơ cấu xã hội – nghề nghiệp.', 'Cơ cấu xã hội – dân tộc và tôn giáo.'],
      correctIndex: 0,
      explanation: 'Trong hệ thống các loại cơ cấu xã hội, CNXH khoa học tập trung nghiên cứu cơ cấu xã hội – giai cấp.',
      optionExplanations: [
        'Đúng. Cơ cấu xã hội – giai cấp là trọng tâm nghiên cứu được xác định trong chương này.',
        'Cơ cấu dân cư là một loại cơ cấu xã hội, nhưng không phải trọng tâm được hỏi.',
        'Cơ cấu nghề nghiệp cũng là một loại cơ cấu xã hội, nhưng không phải loại được CNXH khoa học tập trung nghiên cứu ở nội dung này.',
        'Cơ cấu dân tộc và tôn giáo là các loại cơ cấu xã hội khác, không phải trọng tâm được hỏi.'
      ]
    },
    'CH05-Q0005': {
      stem: 'Cơ cấu xã hội – giai cấp liên quan trực tiếp đến nhóm quan hệ nào trong một hệ thống sản xuất?',
      options: ['Quan hệ về tuổi, giới tính, quy mô và phân bố dân cư trong xã hội.', 'Quan hệ về đảng phái, nhà nước, sở hữu, quản lý, lao động và phân phối.', 'Quan hệ về ngành nghề, trình độ chuyên môn, kỹ năng và vị trí việc làm.', 'Quan hệ về ngôn ngữ, phong tục, tín ngưỡng và bản sắc văn hóa cộng đồng.'],
      correctIndex: 1,
      explanation: 'Cơ cấu xã hội – giai cấp liên quan đến đảng phái, nhà nước, quyền sở hữu tư liệu sản xuất, quản lý, tổ chức lao động và phân phối thu nhập.',
      optionExplanations: [
        'Đây là các yếu tố thường dùng khi xem xét cơ cấu dân cư, không phản ánh đầy đủ quan hệ giai cấp trong hệ thống sản xuất.',
        'Đúng. Đây là nhóm quan hệ về quyền lực chính trị, sở hữu, quản lý và phân phối gắn với cơ cấu xã hội – giai cấp.',
        'Đây là các yếu tố gần với cơ cấu xã hội – nghề nghiệp, không phải nhóm quan hệ cốt lõi được hỏi.',
        'Đây là các yếu tố gần với cơ cấu dân tộc và tôn giáo, không phải trọng tâm của cơ cấu xã hội – giai cấp.'
      ]
    },
    'CH05-Q0006': {
      stem: 'Sự biến đổi của cơ cấu xã hội – giai cấp trong thời kỳ quá độ gắn liền và bị quy định bởi yếu tố nào?',
      options: ['Cơ cấu kinh tế của thời kỳ quá độ lên CNXH.', 'Sự biến đổi ngôn ngữ trong từng cộng đồng dân cư.', 'Sự thay đổi thị hiếu văn hóa và hoạt động giải trí.', 'Biến động khí hậu và điều kiện địa hình.'],
      correctIndex: 0,
      explanation: 'Biến đổi cơ cấu xã hội – giai cấp gắn liền và bị quy định bởi cơ cấu kinh tế của thời kỳ quá độ lên CNXH.',
      optionExplanations: [
        'Đúng. Cơ cấu kinh tế quy định sự biến đổi của cơ cấu xã hội – giai cấp trong thời kỳ quá độ.',
        'Ngôn ngữ có thể là yếu tố văn hóa – dân tộc, nhưng không phải nhân tố quy định trực tiếp sự biến đổi cơ cấu xã hội – giai cấp trong luận điểm này.',
        'Thị hiếu văn hóa không phải nhân tố được xác định là cơ sở quy định biến đổi cơ cấu xã hội – giai cấp.',
        'Khí hậu và địa hình là điều kiện tự nhiên, không phải cơ cấu kinh tế được nêu là nhân tố quy định.'
      ]
    },
    'CH05-Q0007': {
      stem: 'Xét từ góc độ chính trị, tính tất yếu của liên minh giai cấp, tầng lớp trong thời kỳ quá độ xuất phát từ yêu cầu nào?',
      options: ['Các lực lượng có lợi ích chung cần liên minh trước cuộc đấu tranh giữa những giai cấp có lợi ích đối lập.', 'Quá trình công nghiệp hóa, hiện đại hóa đòi hỏi chuyển sang sản xuất hàng hóa lớn.', 'Nhu cầu xây dựng hệ thống chính sách văn hóa và nâng cao chất lượng giáo dục.', 'Yêu cầu đổi mới kỹ thuật quản lý và phân công lao động trong doanh nghiệp.'],
      correctIndex: 0,
      explanation: 'Từ góc độ chính trị, đấu tranh giữa các giai cấp có lợi ích đối lập đặt ra nhu cầu tất yếu phải liên minh với những giai cấp, tầng lớp có chung lợi ích.',
      optionExplanations: [
        'Đúng. Đây là cơ sở chính trị của tính tất yếu khách quan phải xây dựng khối liên minh.',
        'Đây là cơ sở kinh tế của liên minh, gắn với CNH, HĐH và chuyển dịch cơ cấu kinh tế.',
        'Đây không phải nguyên nhân chính trị được nêu về tính tất yếu của liên minh trong câu hỏi.',
        'Đây là yêu cầu quản lý sản xuất, không diễn đạt nguyên nhân chính trị xuất phát từ đấu tranh giai cấp và lợi ích chung.'
      ]
    },
    'CH05-Q0020': {
      stem: 'Định nghĩa cơ cấu xã hội – giai cấp nhấn mạnh các quan hệ nào giữa những giai cấp, tầng lớp trong một hệ thống sản xuất?',
      options: ['Quan hệ về nghề nghiệp, trình độ chuyên môn và kỹ năng lao động.', 'Quan hệ về tuổi tác, giới tính và quy mô dân số.', 'Quan hệ về sở hữu, quản lý và địa vị chính trị – xã hội.', 'Quan hệ về ngôn ngữ, phong tục và tín ngưỡng.'],
      correctIndex: 2,
      explanation: 'Cơ cấu xã hội – giai cấp là hệ thống giai cấp, tầng lớp và các quan hệ giữa chúng về sở hữu, quản lý, địa vị chính trị – xã hội trong hệ thống sản xuất.',
      optionExplanations: [
        'Các yếu tố này gần với cơ cấu nghề nghiệp, không phải ba quan hệ được nêu trong định nghĩa cơ cấu xã hội – giai cấp.',
        'Đây là những tiêu chí thường xem xét trong cơ cấu dân cư, không phải trọng tâm của định nghĩa đang hỏi.',
        'Đúng. Sở hữu, quản lý và địa vị chính trị – xã hội là các quan hệ cơ bản trong định nghĩa.',
        'Đây là các yếu tố gắn với cơ cấu dân tộc và tôn giáo, không phải nhóm quan hệ được hỏi.'
      ]
    },
    'CH06-Q0001': {
      stem: 'Trong khoa học xã hội, thuật ngữ “dân tộc” được sử dụng theo hai nghĩa cơ bản nào?',
      options: ['Dân tộc trong xã hội cổ đại và trong xã hội hiện đại.', 'Dân tộc theo nơi cư trú và theo trạng thái di cư của cộng đồng.', 'Dân tộc theo nền kinh tế nông nghiệp và nền kinh tế công nghiệp.', 'Dân tộc – quốc gia và dân tộc – tộc người.'],
      correctIndex: 3,
      explanation: 'Dân tộc được tiếp cận theo hai nghĩa: dân tộc – quốc gia (nation) và dân tộc – tộc người (ethnies). Hai nghĩa này có các đặc trưng khác nhau.',
      optionExplanations: [
        'Đây là cách chia theo thời kỳ lịch sử, không phải hai nghĩa khái niệm dân tộc được sử dụng trong nội dung này.',
        'Đây là cách mô tả tình trạng di cư/cư trú, không phải hai cách hiểu cơ bản của thuật ngữ dân tộc.',
        'Đây là cách phân nhóm theo hoạt động kinh tế, không phải hai nghĩa nation và ethnies.',
        'Đúng. Hai nghĩa là cộng đồng quốc gia – dân tộc và cộng đồng tộc người.'
      ]
    },
    'CH06-Q0005': {
      stem: 'Nguyên tắc được nêu ở vị trí thứ nhất trong Cương lĩnh dân tộc của chủ nghĩa Mác – Lênin là gì?',
      options: ['Các dân tộc hoàn toàn bình đẳng.', 'Các dân tộc đều có quyền tự quyết.', 'Liên hiệp công nhân tất cả các dân tộc.', 'Một dân tộc có quyền áp đặt ý chí lên các dân tộc khác.'],
      correctIndex: 0,
      explanation: 'Cương lĩnh dân tộc gồm ba nội dung: các dân tộc hoàn toàn bình đẳng; các dân tộc có quyền tự quyết; liên hiệp công nhân tất cả các dân tộc. Nguyên tắc thứ nhất là bình đẳng.',
      optionExplanations: [
        'Đúng. Bình đẳng giữa các dân tộc được nêu ở vị trí thứ nhất trong Cương lĩnh dân tộc.',
        'Quyền tự quyết là nguyên tắc thứ hai, không phải nội dung đứng đầu danh sách.',
        'Liên hiệp công nhân tất cả các dân tộc là nguyên tắc thứ ba.',
        'Áp đặt ý chí của dân tộc này lên dân tộc khác trái với nguyên tắc bình đẳng giữa các dân tộc.'
      ]
    },
    'CH06-Q0017': {
      stem: 'Đặc điểm nào phản ánh trực tiếp sự đa dạng về số lượng các tôn giáo ở Việt Nam?',
      options: ['Việt Nam là quốc gia có nhiều tôn giáo cùng tồn tại.', 'Các tôn giáo ở Việt Nam có cơ cấu tổ chức hoàn toàn đồng nhất.', 'Tín đồ của các tôn giáo đều thuộc cùng một nhóm xã hội.', 'Việt Nam chỉ có một hệ phái tôn giáo duy nhất.'],
      correctIndex: 0,
      explanation: 'Một đặc điểm của tôn giáo ở Việt Nam là Việt Nam có nhiều tôn giáo. Các tôn giáo đa dạng, đan xen và cùng tồn tại trong đời sống xã hội.',
      optionExplanations: [
        'Đúng. Đây là đặc điểm phản ánh trực tiếp số lượng và sự đa dạng của các tôn giáo ở Việt Nam.',
        'Các tôn giáo có tổ chức, hệ phái và đặc điểm riêng, không có cơ cấu tổ chức hoàn toàn đồng nhất.',
        'Tín đồ tôn giáo thuộc nhiều cộng đồng và tầng lớp xã hội, không chỉ một nhóm duy nhất.',
        'Việt Nam có nhiều tôn giáo, không phải chỉ một hệ phái duy nhất.'
      ]
    },
    'CH06-Q0103': {
      stem: 'Nguồn gốc tâm lý của tôn giáo có liên hệ chủ yếu với yếu tố nào?',
      options: ['Những trạng thái, nhu cầu và cảm xúc tâm lý của con người như sợ hãi, hy vọng, mong muốn được che chở.', 'Những điều kiện tự nhiên mà con người chưa thể giải thích hoặc kiểm soát.', 'Những hạn chế trong nhận thức và khả năng giải thích thế giới của con người.', 'Những biến đổi trong đời sống kinh tế – xã hội và các quan hệ xã hội.'],
      correctIndex: 0,
      explanation: 'Nguồn gốc tâm lý gắn với trạng thái, nhu cầu và cảm xúc của con người như sợ hãi, hy vọng, mong muốn được che chở. Các lựa chọn khác lần lượt gần với nguồn gốc tự nhiên, nhận thức và kinh tế – xã hội.',
      optionExplanations: [
        'Đúng. Đây là nội dung phản ánh nguồn gốc tâm lý của tôn giáo.',
        'Đây là khía cạnh thuộc nguồn gốc tự nhiên, không phải nguồn gốc tâm lý.',
        'Đây là nguồn gốc nhận thức: giới hạn trong nhận thức và khả năng lý giải thế giới.',
        'Đây là nguồn gốc kinh tế – xã hội, gắn với điều kiện sống và quan hệ xã hội.'
      ]
    },
    'CH06-Q0122': {
      stem: 'Đặc điểm nào mô tả đúng quan hệ giữa các tôn giáo ở Việt Nam?',
      options: ['Các tôn giáo tồn tại đa dạng, đan xen và chung sống hòa bình.', 'Các tôn giáo được tổ chức thành một hệ thống đồng nhất, không có khác biệt.', 'Các tôn giáo tách biệt hoàn toàn và không có quan hệ trong đời sống xã hội.', 'Các tôn giáo thường xuyên đối đầu bằng xung đột và chiến tranh.'],
      correctIndex: 0,
      explanation: 'Tôn giáo ở Việt Nam đa dạng, đan xen và chung sống hòa bình; không có xung đột, chiến tranh tôn giáo như một đặc điểm phổ biến của đời sống tôn giáo Việt Nam.',
      optionExplanations: [
        'Đúng. Đây là đặc điểm được nêu về quan hệ giữa các tôn giáo ở Việt Nam.',
        'Các tôn giáo vẫn có niềm tin, tổ chức và sinh hoạt riêng; không hình thành một hệ thống đồng nhất.',
        'Các tôn giáo cùng tồn tại trong không gian xã hội, có quan hệ và giao lưu, không tách biệt hoàn toàn.',
        'Phương án này trái với đặc điểm chung sống hòa bình được nêu về đời sống tôn giáo ở Việt Nam.'
      ]
    },
    'CH07-Q0003': {
      stem: 'Vị trí “tế bào của xã hội” nhấn mạnh gia đình có vai trò nào?',
      options: ['Là môi trường đầu tiên hình thành cách ứng xử của cá nhân.', 'Là đơn vị nền tảng cấu thành và duy trì đời sống xã hội.', 'Là tổ ấm mang lại hạnh phúc và sự hài hòa cho các thành viên.', 'Là cầu nối giữa cá nhân với xã hội.'],
      correctIndex: 1,
      explanation: 'Gia đình là tế bào của xã hội vì gia đình là đơn vị nền tảng cấu thành xã hội. Các lựa chọn còn lại là những vị trí khác của gia đình: môi trường giáo dục đầu tiên, tổ ấm và cầu nối cá nhân – xã hội.',
      optionExplanations: [
        'Đây là vai trò gia đình như môi trường đầu tiên tác động đến hình thành nhân cách và cách ứng xử, không phải ý nghĩa “tế bào xã hội”.',
        'Đúng. “Tế bào xã hội” nhấn mạnh gia đình là đơn vị cơ bản cấu thành và góp phần duy trì xã hội.',
        'Đây là vị trí gia đình như tổ ấm, không phải vị trí “tế bào của xã hội”.',
        'Đây là vị trí gia đình như cầu nối giữa cá nhân và xã hội, khác với ý nghĩa “tế bào”.'
      ]
    },
    'CH07-Q0005': {
      stem: 'Yếu tố nào thuộc cơ sở kinh tế – xã hội của việc xây dựng gia đình trong thời kỳ quá độ lên CNXH?',
      options: ['Hôn nhân tự nguyện, một vợ một chồng và bình đẳng vợ chồng.', 'LLSX, QHSX phát triển tương ứng và xóa bỏ sở hữu tư nhân về TLSX chủ yếu.', 'Bình đẳng nam nữ, xóa bỏ luật lệ lạc hậu và phát huy vai trò pháp luật.', 'Loại bỏ tập quán lạc hậu và hình thành chuẩn mực văn hóa mới.'],
      correctIndex: 1,
      explanation: 'Cơ sở kinh tế – xã hội gồm sự phát triển của lực lượng sản xuất, quan hệ sản xuất tương ứng và việc xóa bỏ sở hữu tư nhân về tư liệu sản xuất chủ yếu. Các lựa chọn khác thuộc cơ sở chính trị – xã hội, văn hóa hoặc chế độ hôn nhân tiến bộ.',
      optionExplanations: [
        'Đây là nội dung của chế độ hôn nhân tiến bộ, không phải cơ sở kinh tế – xã hội.',
        'Đúng. Đây là nhóm điều kiện kinh tế – xã hội được nêu để xây dựng gia đình trong thời kỳ quá độ.',
        'Đây là cơ sở chính trị – xã hội, gắn với bình đẳng giới và vai trò pháp luật.',
        'Đây là cơ sở văn hóa, không phải nội dung kinh tế – xã hội.'
      ]
    },
    'CH07-Q0007': {
      stem: 'Cơ sở văn hóa của việc xây dựng gia đình mới trong thời kỳ quá độ bao gồm quá trình nào?',
      options: ['Tăng cường phát triển lực lượng sản xuất và quan hệ sản xuất tương ứng.', 'Phát huy vai trò pháp luật và xóa bỏ các quy định bất bình đẳng giới.', 'Loại bỏ dần yếu tố văn hóa, phong tục, tập quán và lối sống lạc hậu; hình thành giá trị, chuẩn mực mới.', 'Thực hiện hôn nhân tự nguyện, một vợ một chồng và bình đẳng giữa vợ với chồng.'],
      correctIndex: 2,
      explanation: 'Cơ sở văn hóa nhấn mạnh việc từng bước loại bỏ yếu tố văn hóa, phong tục, tập quán và lối sống lạc hậu, đồng thời hình thành các giá trị và chuẩn mực mới điều chỉnh quan hệ gia đình.',
      optionExplanations: [
        'Đây là cơ sở kinh tế – xã hội, không phải cơ sở văn hóa.',
        'Đây là nội dung thuộc cơ sở chính trị – xã hội, gắn với pháp luật và bình đẳng giới.',
        'Đúng. Đây là nội dung cốt lõi của cơ sở văn hóa trong xây dựng gia đình mới.',
        'Đây là nội dung của chế độ hôn nhân tiến bộ, không phải cơ sở văn hóa đang được hỏi.'
      ]
    },
    'CH07-Q0008': {
      stem: 'Nguyên tắc nào của chế độ hôn nhân tiến bộ bảo đảm mỗi người được tự do lựa chọn người kết hôn, không bị ép buộc?',
      options: ['Chế độ hôn nhân một vợ, một chồng.', 'Quyền và nghĩa vụ bình đẳng giữa vợ và chồng.', 'Hôn nhân phải được đăng ký theo quy định pháp luật.', 'Hôn nhân tự nguyện.'],
      correctIndex: 3,
      explanation: 'Hôn nhân tự nguyện bảo đảm quyền tự do lựa chọn người kết hôn và loại trừ sự ép buộc. Một vợ một chồng, bình đẳng và đăng ký kết hôn cũng là các nội dung liên quan nhưng không diễn đạt trực tiếp yêu cầu được hỏi.',
      optionExplanations: [
        'Một vợ, một chồng quy định tính chung thủy và giới hạn quan hệ hôn nhân, không trực tiếp nói đến quyền tự do lựa chọn người kết hôn.',
        'Bình đẳng giữa vợ và chồng điều chỉnh quyền, nghĩa vụ trong quan hệ hôn nhân, không phải nguyên tắc trực tiếp bảo đảm việc tự do lựa chọn khi kết hôn.',
        'Đăng ký kết hôn là yêu cầu pháp lý để quan hệ hôn nhân được công nhận, không phải nội dung trực tiếp loại trừ sự ép buộc.',
        'Đúng. Hôn nhân tự nguyện bảo đảm mỗi người tự do lựa chọn, không bị cưỡng ép trong kết hôn.'
      ]
    }
  };

  function applyOverrides(bank) {
    if (!Array.isArray(bank)) throw new TypeError('Ngân hàng câu hỏi không hợp lệ.');
    const byId = new Map(bank.map(q => [q.id, q]));
    let changed = 0;
    for (const [id, patch] of Object.entries(CURATED)) {
      const q = byId.get(id);
      if (!q) continue;
      if (!Array.isArray(patch.options) || patch.options.length !== 4 || patch.correctIndex < 0 || patch.correctIndex > 3) {
        throw new Error(`Bản hiệu đính ${id} không hợp lệ.`);
      }
      Object.assign(q, patch, { questionReview: 'curated-v1' });
      changed++;
    }
    return { changed, total: Object.keys(CURATED).length };
  }

  function shuffle(items, rng = Math.random) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function matchesLevel(q, levelFilter, bands) {
    if (!levelFilter || levelFilter === 'all') return true;
    if (typeof levelFilter === 'string' && /^L\d+$/.test(levelFilter)) return Number(q.level) === Number(levelFilter.slice(1));
    const n = Number(levelFilter);
    const band = bands && bands[n];
    if (Array.isArray(band)) return q.level >= band[0] && q.level <= band[1];
    if (Array.isArray(levelFilter)) return q.level >= levelFilter[0] && q.level <= levelFilter[1];
    return true;
  }

  function sampleChapterQuestions(bank, chapterId, count, levelFilter = 'all', bands, rng = Math.random) {
    const pool = bank.filter(q => Number(q.chapterId) === Number(chapterId) && matchesLevel(q, levelFilter, bands));
    if (!pool.length) throw new Error(`Chương ${chapterId} không có câu hỏi trong bộ lọc Level đã chọn.`);
    const amount = count === 'all' || count === 'toàn bộ' || count === null ? pool.length : Math.max(1, Math.min(pool.length, Number(count) || 60));
    return shuffle(pool, rng).slice(0, amount);
  }

  function sampleRandomQuestions(bank, selectedChapters, count, levelFilter = 'all', bands, rng = Math.random) {
    const chapters = Array.isArray(selectedChapters) && selectedChapters.length ? selectedChapters.map(Number) : [1, 2, 3, 4, 5, 6, 7];
    const pool = bank.filter(q => chapters.includes(Number(q.chapterId)) && matchesLevel(q, levelFilter, bands));
    if (!pool.length) throw new Error('Không có câu hỏi trong phạm vi chương và Level đã chọn.');
    const amount = Math.max(1, Math.min(pool.length, Number(count) || 40));
    return shuffle(pool, rng).slice(0, amount);
  }

  function conceptKey(q) {
    if (q.knowledgeAnchor) return `${q.chapterId}:${q.knowledgeAnchor}`;
    if (q.factIndex !== undefined && q.factIndex < 10000) return `${q.chapterId}:fact:${q.factIndex}`;
    return `${q.chapterId}:id:${q.id}`;
  }

  function allocate(total, groups) {
    const result = groups.map(() => 0);
    let remaining = total;
    let active = groups.map((g, i) => ({ i, weight: g.weight, capacity: g.capacity })).filter(g => g.capacity > 0);
    while (remaining > 0 && active.length) {
      const weightSum = active.reduce((s, g) => s + Math.max(0, g.weight), 0) || active.length;
      const quota = active.map(g => ({ ...g, raw: remaining * ((g.weight > 0 ? g.weight : 1) / weightSum) }));
      let placed = 0;
      for (const g of quota) {
        const add = Math.min(g.capacity, Math.floor(g.raw));
        result[g.i] += add;
        g.capacity -= add;
        placed += add;
      }
      remaining -= placed;
      active = active.map(g => {
        const q = quota.find(x => x.i === g.i);
        return { ...g, capacity: q.capacity };
      }).filter(g => g.capacity > 0);
      if (remaining <= 0 || !active.length) break;
      const fractional = quota.filter(g => g.capacity > 0).sort((a, b) => (b.raw - Math.floor(b.raw)) - (a.raw - Math.floor(a.raw)));
      if (!placed && fractional.length) {
        for (const g of fractional) {
          if (!remaining) break;
          result[g.i]++;
          const item = active.find(x => x.i === g.i);
          if (item) item.capacity--;
          remaining--;
        }
        active = active.filter(g => g.capacity > 0);
      }
    }
    return result;
  }

  function createExamSample(bank, selectedChapters, bands, bandCounts, rng = Math.random) {
    const chapters = Array.isArray(selectedChapters) && selectedChapters.length ? [...new Set(selectedChapters.map(Number))] : [1, 2, 3, 4, 5, 6, 7];
    const invalid = chapters.filter(ch => !Number.isInteger(ch) || ch < 1 || ch > 7);
    if (invalid.length) throw new Error(`Chương không hợp lệ: ${invalid.join(', ')}.`);
    const selected = [];
    const selectedIds = new Set();
    const selectedConcepts = new Set();

    for (let bi = 0; bi < bands.length; bi++) {
      const band = bands[bi];
      const needed = Number(bandCounts[bi] || 0);
      if (!needed) continue;
      const chapterPools = chapters.map(ch => {
        const raw = bank.filter(q => Number(q.chapterId) === ch && q.level >= band[0] && q.level <= band[1] && !selectedIds.has(q.id));
        const conceptGroups = new Map();
        for (const q of shuffle(raw, rng)) {
          const key = conceptKey(q);
          if (!conceptGroups.has(key)) conceptGroups.set(key, q);
        }
        const unique = [...conceptGroups.values()].filter(q => !selectedConcepts.has(conceptKey(q)));
        return { chapterId: ch, raw: shuffle(raw, rng), unique: shuffle(unique, rng) };
      });
      const available = chapterPools.reduce((sum, p) => sum + p.raw.length, 0);
      if (available < needed) {
        throw new Error(`Phạm vi đã chọn chỉ có ${available} câu ở Level ${band[0]}–${band[1]}, nhưng ma trận cần ${needed} câu. Hãy chọn thêm chương.`);
      }
      const uniqueTotal = chapterPools.reduce((sum, p) => sum + p.unique.length, 0);
      const useUnique = uniqueTotal >= needed;
      const groups = chapterPools.map(p => ({ weight: (useUnique ? p.unique : p.raw).length, capacity: (useUnique ? p.unique : p.raw).length }));
      const quotas = allocate(needed, groups);
      const bandSelected = [];
      for (let i = 0; i < chapterPools.length; i++) {
        const p = chapterPools[i];
        const list = useUnique ? p.unique : p.raw;
        bandSelected.push(...list.slice(0, quotas[i]));
      }
      if (bandSelected.length < needed) {
        const remaining = shuffle(chapterPools.flatMap(p => p.raw).filter(q => !bandSelected.some(x => x.id === q.id)), rng);
        bandSelected.push(...remaining.slice(0, needed - bandSelected.length));
      }
      for (const q of shuffle(bandSelected.slice(0, needed), rng)) {
        if (selectedIds.has(q.id)) continue;
        selected.push(q);
        selectedIds.add(q.id);
        selectedConcepts.add(conceptKey(q));
      }
      if (bandSelected.length < needed || selected.filter(q => q.level >= band[0] && q.level <= band[1]).length < bandCounts.slice(0, bi + 1).reduce((a, b, i) => a + (i === bi ? Number(b) : 0), 0)) {
        // Selection is checked as a whole below; this branch only documents the band-specific quota guard.
      }
    }

    const expected = bandCounts.reduce((a, b) => a + Number(b || 0), 0);
    if (selected.length !== expected) throw new Error(`Chỉ tạo được ${selected.length}/${expected} câu; hãy chọn thêm chương để đủ ma trận.`);
    if (selected.some(q => !chapters.includes(Number(q.chapterId)))) throw new Error('Lỗi phạm vi: đề chứa câu ngoài chương đã chọn.');
    const ids = new Set(selected.map(q => q.id));
    if (ids.size !== selected.length) throw new Error('Lỗi chọn câu: đề có câu hỏi bị lặp.');
    return shuffle(selected, rng);
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function norm(value) {
    return String(value || '').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }

  function tokenSimilarity(a, b) {
    const stop = new Set(['cua', 'va', 'la', 'nhung', 'trong', 'voi', 'mot', 'cac', 'duoc', 'cho', 'tu', 'den', 'theo', 've', 'nay', 'do']);
    const A = new Set(norm(a).split(' ').filter(x => x.length > 3 && !stop.has(x)));
    const B = new Set(norm(b).split(' ').filter(x => x.length > 3 && !stop.has(x)));
    if (!A.size || !B.size) return 0;
    const intersection = [...A].filter(x => B.has(x)).length;
    return intersection / new Set([...A, ...B]).size;
  }

  function findOtherCorrectContext(option, q, bank) {
    const target = norm(option);
    if (!target) return null;
    let best = null;
    let bestScore = 0;
    for (const other of bank || []) {
      if (other.id === q.id || Number(other.chapterId) !== Number(q.chapterId)) continue;
      const candidate = norm(other.options && other.options[other.correctIndex]);
      if (!candidate) continue;
      if (candidate === target || (candidate.length > 24 && (candidate.includes(target) || target.includes(candidate)))) return other;
      const score = tokenSimilarity(target, candidate);
      if (score > bestScore) { best = other; bestScore = score; }
    }
    return bestScore >= 0.58 ? best : null;
  }

  function integrationParts(value) {
    const match = String(value || '').match(/\(\s*1\s*\)\s*([\s\S]*?);\s*\(\s*2\s*\)\s*([\s\S]*)/);
    return match ? [match[1].trim(), match[2].trim()] : null;
  }

  function explainFallback(q, optionIndex, bank) {
    const option = q.options[optionIndex] || '';
    const correct = q.options[q.correctIndex] || '';
    const other = findOtherCorrectContext(option, q, bank);
    if (other) return `Nội dung này phù hợp với câu hỏi về “${other.topic || other.stem}”, nhưng không trả lời trọng tâm hiện tại là “${q.topic || q.stem}”. Câu này yêu cầu xác định: ${correct}.`;
    if (q.type === 'integration') {
      const selectedParts = integrationParts(option);
      const correctParts = integrationParts(correct);
      if (selectedParts && correctParts) {
        const mismatches = selectedParts.map((part, i) => norm(part) === norm(correctParts[i]) ? null : `Vế ${i + 1} nêu “${part}”, trong khi nội dung cần ghép là “${correctParts[i]}”.`).filter(Boolean);
        if (mismatches.length) return `${mismatches.join(' ')} Đề tích hợp yêu cầu đúng đồng thời cả hai vế và đúng thứ tự.`;
      }
      return `Phương án ghép này có ít nhất một vế không khớp với nội dung được hỏi hoặc đặt sai thứ tự. Đề tích hợp yêu cầu đúng đồng thời tất cả các vế; phương án đúng là: ${correct}.`;
    }
    const text = norm(option);
    const topic = q.topic || 'nội dung đang được hỏi';
    const correctText = correct;
    if (/^(chi |duy nhat|hoan toan|khong bao gio|luon luon)/.test(text)) {
      return `Phương án tuyệt đối hóa hoặc thu hẹp nội dung bằng cách dùng “chỉ/duy nhất/hoàn toàn”, trong khi kiến thức về ${topic} không được xác định theo cách giới hạn đó. Nội dung phù hợp là: ${correctText}.`;
    }
    const category = (() => {
      if (/kinh te|san xuat|tu lieu san xuat|phan phoi|cong nghiep/.test(text)) return 'phương diện kinh tế';
      if (/chinh tri|nha nuoc|quyen luc|dang cong san|chuyen chinh/.test(text)) return 'phương diện chính trị – nhà nước';
      if (/van hoa|tu tuong|gia tri|phong tuc|tap quan/.test(text)) return 'phương diện văn hóa – tư tưởng';
      if (/dan toc|ton giao|tin nguong|ngon ngu|toc nguoi/.test(text)) return 'vấn đề dân tộc – tôn giáo';
      if (/gia dinh|hon nhan|vo chong|nuoi duong|giao duc/.test(text)) return 'vấn đề gia đình';
      if (/giai cap|cong nhan|nong dan|tri thuc|lien minh/.test(text)) return 'cơ cấu giai cấp và liên minh';
      return null;
    })();
    const distinction = category ? `Phương án này mô tả ${category}, không trùng với nội dung cụ thể mà câu hỏi yêu cầu xác định trong mục “${topic}”.` : `Phương án này chưa thể hiện đúng tiêu chí hoặc quan hệ được hỏi ở mục “${topic}”.`;
    return `${distinction} Cần phân biệt với đáp án đúng: ${correctText}.`;
  }

  function renderOptionAnalysis(q, selectedOriginalIndex, bank, order) {
    const displayOrder = Array.isArray(order) && order.length === 4 ? order : (Array.isArray(q._optionOrder) ? q._optionOrder : [0, 1, 2, 3]);
    const flags = Array.isArray(q.qualityFlags) ? q.qualityFlags : [];
    const rows = displayOrder.map((originalIndex, displayIndex) => {
      const isCorrect = originalIndex === q.correctIndex;
      const isSelected = selectedOriginalIndex !== undefined && selectedOriginalIndex !== null && Number(selectedOriginalIndex) === originalIndex;
      const reviewFlag = flags.find(flag => flag.optionIndex === originalIndex);
      const reason = reviewFlag ? reviewFlag.message : (q.optionExplanations && q.optionExplanations[originalIndex] ? q.optionExplanations[originalIndex] : (isCorrect ? q.explanation : explainFallback(q, originalIndex, bank)));
      const status = isCorrect ? 'ĐÁP ÁN ĐÚNG' : reviewFlag ? 'CẦN RÀ SOÁT' : isSelected ? 'BẠN CHỌN · SAI' : 'PHƯƠNG ÁN SAI';
      const cls = isCorrect ? 'good' : reviewFlag ? 'review' : isSelected ? 'bad' : 'neutral';
      return '<div class="option-analysis-row ' + cls + '"><div class="option-analysis-head"><b>' + 'ABCD'[displayIndex] + '. ' + escapeHtml(q.options[originalIndex]) + '</b><span>' + status + (isSelected && !isCorrect ? ' · BẠN CHỌN' : '') + '</span></div><p>' + escapeHtml(reason) + '</p></div>';
    }).join('');
    const blank = selectedOriginalIndex === undefined || selectedOriginalIndex === null;
    const notices = flags.length ? '<aside class="option-analysis-notice"><b>Rà soát chất lượng câu hỏi</b>' + flags.map(flag => '<p>' + escapeHtml(flag.message) + '</p>').join('') + '</aside>' : '';
    const refs = [...new Set(String(q.sourceReference || '').split(';').map(value => value.trim()).filter(Boolean))];
    const page = Number.isInteger(Number(q.sourcePage)) && Number(q.sourcePage) > 0 ? Number(q.sourcePage) : null;
    const sourceText = refs.length ? refs.join(' · ') : (Array.isArray(q.sourceFiles) ? q.sourceFiles.join(' · ') : '');
    const source = sourceText ? '<p class="option-analysis-source">Nguồn đối chiếu: ' + escapeHtml(sourceText) + (page && refs.length <= 1 ? ' · trang ' + page : (page ? ' · vị trí trang ' + page : '')) + '</p>' : '';
    return '<section class="option-analysis"><h4>Giải thích từng phương án</h4>' + (blank ? '<p class="tiny muted">Bạn chưa chọn đáp án cho câu này.</p>' : '') + rows + notices + source + '</section>';
  }

  function installStyles() {
    if (typeof document === 'undefined' || document.getElementById('cnx-option-analysis-style')) return;
    const style = document.createElement('style');
    style.id = 'cnx-option-analysis-style';
    style.textContent = `.option-analysis{margin:14px 0 4px;padding:14px;border:1px solid var(--line,#d7dce5);border-radius:12px;background:var(--card,#fff)}.option-analysis h4{margin:0 0 10px;font-size:15px}.option-analysis-row{padding:10px 12px;border-radius:9px;margin-top:8px;border:1px solid var(--line,#d7dce5)}.option-analysis-row.good{background:rgba(22,163,74,.07);border-color:rgba(22,163,74,.35)}.option-analysis-row.bad{background:rgba(220,38,38,.06);border-color:rgba(220,38,38,.3)}.option-analysis-row.neutral{background:rgba(120,130,150,.045)}.option-analysis-head{display:flex;gap:10px;justify-content:space-between;align-items:flex-start}.option-analysis-head b{font-size:13px;line-height:1.5}.option-analysis-head span{font-size:10px;letter-spacing:.04em;font-weight:800;white-space:nowrap;opacity:.78}.option-analysis-row p{font-size:12px;line-height:1.6;margin:6px 0 0;color:var(--muted,#64748b)}.option-analysis-row.review{background:rgba(217,119,6,.07);border-color:rgba(217,119,6,.38)}.option-analysis-notice{margin-top:12px;padding:11px 12px;border:1px solid rgba(217,119,6,.42);border-radius:9px;background:rgba(217,119,6,.07);color:var(--text,#334155)}.option-analysis-notice b{font-size:12px}.option-analysis-notice p{font-size:12px;line-height:1.55;margin:6px 0 0}.option-analysis-source{font-size:11px;line-height:1.5;color:var(--muted,#64748b);margin:12px 2px 0}@media(max-width:600px){.option-analysis-head{display:block}.option-analysis-head span{display:block;margin-top:3px}}`;
    document.head.appendChild(style);
  }

  const api = { CURATED, applyOverrides, sampleChapterQuestions, sampleRandomQuestions, createExamSample, renderOptionAnalysis, installStyles };
  if (typeof document !== 'undefined') installStyles();
  return api;
});
