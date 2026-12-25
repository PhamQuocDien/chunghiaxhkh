(function attachQuestionQualityLayer(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.CNXHKHQuestionEnhancements) api.install(root.CNXHKHQuestionEnhancements);
})(typeof window !== 'undefined' ? window : null, function createQuestionQualityLayer() {
  'use strict';

  function fold(value) {
    return String(value || '').normalize('NFKD').toLowerCase()
      .replace(/đ/g, 'd').replace(/\p{M}/gu, '')
      .replace(/[\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }

  function similarity(a, b) {
    const stop = new Set(['cua','va','la','nhung','trong','voi','mot','cac','duoc','cho','tu','den','theo','ve','nay','do']);
    const left = new Set(fold(a).split(' ').filter(x => x.length > 3 && !stop.has(x)));
    const right = new Set(fold(b).split(' ').filter(x => x.length > 3 && !stop.has(x)));
    if (!left.size || !right.size) return 0;
    return [...left].filter(x => right.has(x)).length / new Set([...left, ...right]).size;
  }

  function conceptDomain(value) {
    const text = fold(value);
    const groups = [
      ['tôn giáo – tín ngưỡng', /ton giao|tin nguong|me tin|giao hoi|tin do/],
      ['vấn đề gia đình', /gia dinh|hon nhan|vo chong|nuoi duong|chuc nang gia dinh|giao duc con/],
      ['vấn đề dân tộc', /dan toc|toc nguoi|quoc gia|cuong linh dan toc|nation|ethnies/],
      ['cơ cấu giai cấp và liên minh', /giai cap|cong nhan|nong dan|tri thuc|doanh nhan|lien minh/],
      ['kinh tế và sản xuất', /kinh te|san xuat|luc luong san xuat|quan he san xuat|tu lieu san xuat|phan phoi|cong nghiep/],
      ['dân chủ và nhà nước', /dan chu|nha nuoc|quyen luc|phap quyen|chuyen chinh|giam sat|phan bien|chinh tri/],
      ['văn hóa và tư tưởng', /van hoa|tu tuong|he gia tri|chu nghia mac|mac lenin|ban sac|phong tuc|tap quan/],
      ['phương pháp và đối tượng nghiên cứu', /phuong phap|doi tuong nghien cuu|nghien cuu|khao sat|tong ket ly luan/],
      ['mốc lịch sử và giai đoạn phát triển', /giai doan|thoi ky|nam 18[0-9][0-9]|nam 19[0-9][0-9]|tuyen ngon|cong xa pari|cach mang thang muoi|tac pham|tac gia|mac|angghen|lenin/],
      ['tiền đề khoa học và lý luận', /hoc thuyet|tien de|tien hoa|te bao|bao toan va chuyen hoa nang luong|tri hoc co dien/]
    ];
    for (const [label, pattern] of groups) if (pattern.test(text)) return label;
    return null;
  }

  function findRelatedCorrectOption(option, question, bank) {
    const target = fold(option);
    let best = null;
    let bestScore = 0;
    for (const other of bank || []) {
      if (other.id === question.id || Number(other.chapterId) !== Number(question.chapterId)) continue;
      if (other.knowledgeAnchor && question.knowledgeAnchor && other.knowledgeAnchor === question.knowledgeAnchor) continue;
      const candidate = (other.options || [])[other.correctIndex];
      if (!candidate) continue;
      const normalized = fold(candidate);
      if (normalized === target || (target.length > 24 && (normalized.includes(target) || target.includes(normalized)))) return other;
      const score = similarity(target, candidate);
      if (score > bestScore) { best = other; bestScore = score; }
    }
    return bestScore >= 0.48 ? best : null;
  }

  function integrationParts(value) {
    const match = String(value || '').match(/\(\s*1\s*\)\s*([\s\S]*?);\s*\(\s*2\s*\)\s*([\s\S]*)/);
    return match ? [match[1].trim(), match[2].trim()] : null;
  }

  function explainWrongOption(question, optionIndex, bank) {
    const option = (question.options || [])[optionIndex] || '';
    const correct = (question.options || [])[question.correctIndex] || '';
    const topic = question.topic || 'nội dung đang được hỏi';
    const related = findRelatedCorrectOption(option, question, bank);
    if (related) {
      return 'Nội dung này gần với kiến thức ở mục "' + (related.topic || related.stem) +
        '", nhưng không trả lời trọng tâm hiện tại là "' + topic +
        '". Đáp án đúng cho câu hỏi này là: ' + correct + '.';
    }

    if (question.type === 'integration') {
      const selected = integrationParts(option);
      const expected = integrationParts(correct);
      if (selected && expected) {
        const mismatches = selected.map((part, index) => fold(part) === fold(expected[index])
          ? null
          : 'Vế ' + (index + 1) + ' nêu "' + part + '", không khớp với nội dung cần ghép "' + expected[index] + '".'
        ).filter(Boolean);
        if (mismatches.length) return mismatches.join(' ') + ' Câu tích hợp yêu cầu đúng đồng thời cả hai vế và đúng thứ tự.';
      }
      return 'Phương án ghép có ít nhất một vế không khớp hoặc đặt sai thứ tự. Câu tích hợp yêu cầu đúng đồng thời các nội dung; đáp án đúng là: ' + correct + '.';
    }

    const optionText = fold(option);
    const questionDomain = conceptDomain(question.topic || '') || conceptDomain(question.stem || '');
    const optionDomain = conceptDomain(option);
    const absolute = /(^| )(chi|duy nhat|hoan toan|khong bao gio|luon luon|tat ca|ngay lap tuc)( |$)/.test(optionText);
    const negated = /(^| )(khong|khong con|khong phai|tu bo|tach roi|loai bo|bien mat)( |$)/.test(optionText) && !/(khong chi|khong nhung)/.test(optionText);

    if (absolute) {
      return 'Phương án này tuyệt đối hóa hoặc thu hẹp vấn đề bằng cụm "' + option +
        '". Nội dung về "' + topic + '" không được xác định theo cách khẳng định tuyệt đối đó; cần xét đúng điều kiện và phạm vi của luận điểm. Đáp án đúng là: ' + correct + '.';
    }
    if (optionDomain && questionDomain && optionDomain !== questionDomain) {
      return 'Phương án này mô tả ' + optionDomain + ', trong khi câu hỏi tập trung vào ' + questionDomain +
        ' ở mục "' + topic + '". Đây là những nội dung có liên quan nhưng không thể thay thế nhau. Đáp án đúng là: ' + correct + '.';
    }
    if (negated) {
      return 'Phương án này phủ định hoặc đảo ngược quan hệ được hỏi ("' + option +
        '"). Nội dung ở mục "' + topic + '" không có nghĩa như vậy; đáp án đúng thể hiện quan hệ chính xác là: ' + correct + '.';
    }
    if (optionDomain) {
      return 'Phương án này nêu một nội dung thuộc ' + optionDomain +
        ', nhưng chưa đáp ứng tiêu chí cụ thể được hỏi ở mục "' + topic + '". Nội dung cần chọn là: ' + correct + '.';
    }
    return 'Phương án "' + option + '" không đáp ứng đúng tiêu chí hoặc quan hệ mà câu hỏi yêu cầu xác định ở mục "' +
      topic + '". Khi đối chiếu kiến thức trọng tâm, nội dung phù hợp là: ' + correct + '.';
  }

  function createOptionExplanations(question, bank) {
    return (question.options || []).map((option, index) => index === question.correctIndex
      ? 'Đúng. ' + (question.explanation || option)
      : explainWrongOption(question, index, bank));
  }

  function ensureOptionExplanations(question, bank) {
    if (!Array.isArray(question.optionExplanations) || question.optionExplanations.length !== 4) {
      question.optionExplanations = createOptionExplanations(question, bank);
      question.optionExplanationVersion = 'context-v1';
    }
    return question.optionExplanations;
  }

  function auditBank(bank) {
    const ids = new Set();
    const stems = new Map();
    const invalid = [];
    const weakPattern = /hoàn toàn|biến mất|mọi hình thức|chỉ nghiên cứu|không liên quan|thời tiết|khí hậu|địa hình|gu thẩm mỹ|sở thích giải trí|loại trừ người lao động|đặc quyền cho một nhóm nhỏ|chế độ chiếm hữu nô lệ/i;
    const suspicious = [];
    const lengthBias = [];
    for (const question of bank || []) {
      const problems = [];
      if (!question.id || ids.has(question.id)) problems.push('missing-or-duplicate-id');
      if (question.id) ids.add(question.id);
      if (!Number.isInteger(Number(question.chapterId)) || Number(question.chapterId) < 1 || Number(question.chapterId) > 7) problems.push('invalid-chapter');
      if (!Number.isInteger(Number(question.level)) || Number(question.level) < 1 || Number(question.level) > 20) problems.push('invalid-level');
      if (!Array.isArray(question.options) || question.options.length !== 4 || new Set(question.options.map(fold)).size !== 4) problems.push('invalid-options');
      if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 3) problems.push('invalid-correct-index');
      if (!question.stem || !question.explanation) problems.push('missing-stem-or-explanation');
      if (problems.length) invalid.push({ id: question.id || null, problems });
      const key = fold(question.stem);
      if (stems.has(key)) stems.get(key).push(question.id);
      else stems.set(key, [question.id]);
      const weak = question.options.filter((option, index) => index !== question.correctIndex && weakPattern.test(option));
      if (weak.length) suspicious.push({ id: question.id, weakDistractors: weak });
      const lengths = question.options.map(option => String(option).length);
      const wrongMean = lengths.reduce((sum, length, index) => sum + (index === question.correctIndex ? 0 : length), 0) / 3;
      if (wrongMean > 0 && lengths[question.correctIndex] / wrongMean > 1.5) lengthBias.push(question.id);
    }
    return {
      total: (bank || []).length, invalidCount: invalid.length, invalid,
      duplicateStemGroups: [...stems.values()].filter(group => group.length > 1),
      suspiciousDistractorCount: suspicious.length, suspiciousDistractors: suspicious,
      correctOptionLengthBiasCount: lengthBias.length, correctOptionLengthBiasIds: lengthBias
    };
  }

  function install(enhancements) {
    if (!enhancements || typeof enhancements.renderOptionAnalysis !== 'function') throw new Error('Không tìm thấy lớp luyện tập V4 để cài giải thích đáp án.');
    if (enhancements.__questionQualityLayerInstalled) return enhancements;
    const originalRender = enhancements.renderOptionAnalysis.bind(enhancements);
    enhancements.renderOptionAnalysis = function renderWithFullExplanations(question, selectedOriginalIndex, bank, order) {
      ensureOptionExplanations(question, bank);
      return originalRender(question, selectedOriginalIndex, bank, order);
    };
    enhancements.auditBank = auditBank;
    enhancements.ensureOptionExplanations = ensureOptionExplanations;
    enhancements.__questionQualityLayerInstalled = true;
    return enhancements;
  }

  return { install, auditBank, ensureOptionExplanations, createOptionExplanations, explainWrongOption };
});