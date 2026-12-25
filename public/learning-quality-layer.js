(function attachQuestionQualityLayer(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.CNXHKHQuestionEnhancements) api.install(root.CNXHKHQuestionEnhancements);
})(typeof window !== 'undefined' ? window : null, function createQuestionQualityLayer() {
  'use strict';
  const EXPLANATION_VERSION = 'ute-grounded-v2';
  const BANK_INDEX = new WeakMap();
  const STOP_WORDS = new Set(['cua','va','la','nhung','trong','voi','mot','cac','duoc','cho','tu','den','theo','ve','nay','do','nhu','khi','thi','tren','duoi','vao','tai','bang','gi','nao','giua','hay','hoac','neu','cung','con','nen','phai','co','nhieu']);
  function fold(value) {
    return String(value || '').normalize('NFKD').toLowerCase().replace(/đ/g, 'd')
      .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function tokens(value) { return [...new Set(fold(value).split(' ').filter(x => x.length >= 3 && !STOP_WORDS.has(x)))]; }
  function buildBankIndex(bank) {
    if (!Array.isArray(bank)) return { byChapter:new Map(), idf:new Map(), postings:new Map() };
    if (BANK_INDEX.has(bank)) return BANK_INDEX.get(bank);
    const entries=[], df=new Map();
    for (const q of bank) {
      const answer=(q.options||[])[q.correctIndex]||'', terms=tokens(answer);
      const entry={id:q.id,chapterId:Number(q.chapterId),topic:q.topic||q.stem||'chủ đề khác',topicKey:fold(q.topic||''),answer,terms,totalWeight:0};
      entries.push(entry);
      for (const term of terms) df.set(term,(df.get(term)||0)+1);
    }
    const total=Math.max(1,entries.length);
    const idf=new Map([...df].map(([term,count])=>[term,Math.log(1+total/(1+count))+1]));
    const byChapter=new Map(), postings=new Map();
    for (const entry of entries) {
      if (!byChapter.has(entry.chapterId)) byChapter.set(entry.chapterId,[]);
      byChapter.get(entry.chapterId).push(entry);
      for (const term of entry.terms) {
        if (!postings.has(entry.chapterId)) postings.set(entry.chapterId,new Map());
        const map=postings.get(entry.chapterId);
        if (!map.has(term)) map.set(term,[]);
        map.get(term).push(entry);
        entry.totalWeight+=idf.get(term)||1;
      }
    }
    const index={byChapter,idf,postings}; BANK_INDEX.set(bank,index); return index;
  }
  function findRelatedCorrectOption(option,question,bank) {
    if (!Array.isArray(bank)) return null;
    const index=buildBankIndex(bank), chapterPostings=index.postings.get(Number(question.chapterId))||new Map();
    const query=fold(option), queryTokens=tokens(option), topicKey=fold(question.topic||'');
    if (!query||!queryTokens.length) return null;
    const overlaps=new Map(); let queryWeight=0;
    for (const term of queryTokens) {
      const weight=index.idf.get(term)||1; queryWeight+=weight;
      for (const entry of chapterPostings.get(term)||[]) {
        if (entry.id===question.id||entry.topicKey===topicKey) continue;
        overlaps.set(entry,(overlaps.get(entry)||0)+weight);
      }
    }
    let best=null,bestScore=0,secondScore=0;
    for (const [entry,overlap] of overlaps) {
      const candidate=fold(entry.answer);
      if (candidate===query||(query.length>=22&&candidate.length>=22&&(candidate.includes(query)||query.includes(candidate)))) return entry;
      const union=queryWeight+entry.totalWeight-overlap, score=union?overlap/union:0;
      if (score>bestScore){secondScore=bestScore;bestScore=score;best=entry;}
      else if(score>secondScore) secondScore=score;
    }
    return best&&bestScore>=0.62&&bestScore-secondScore>=0.06?best:null;
  }
  function conceptDomain(value) {
    const text=fold(value), groups=[
      ['tôn giáo',/ton giao|tin nguong|me tin|giao hoi|tin do|nguon goc ton giao/],
      ['vấn đề gia đình',/gia dinh|hon nhan|vo chong|nuoi duong|chuc nang gia dinh|giao duc con/],
      ['vấn đề dân tộc',/dan toc|toc nguoi|quoc gia|cuong linh dan toc|nation|ethnies/],
      ['cơ cấu giai cấp và liên minh',/co cau giai cap|giai cap|cong nhan|nong dan|tri thuc|doanh nhan|lien minh/],
      ['kinh tế và sản xuất',/kinh te|san xuat|luc luong san xuat|quan he san xuat|tu lieu san xuat|phan phoi|cong nghiep|hoan canh kinh te/],
      ['dân chủ và nhà nước',/dan chu|nha nuoc|quyen luc|phap quyen|chuyen chinh|giam sat|phan bien|chinh tri|bo may hanh chinh/],
      ['văn hóa và tư tưởng',/van hoa|tu tuong|he gia tri|chu nghia mac|mac lenin|ban sac|phong tuc|tap quan/],
      ['phương pháp và đối tượng nghiên cứu',/phuong phap|doi tuong nghien cuu|nghien cuu|khao sat|tong ket ly luan/],
      ['mốc lịch sử và giai đoạn phát triển',/giai doan|thoi ky|nam 18[0-9][0-9]|nam 19[0-9][0-9]|tuyen ngon|cong xa pari|cach mang thang muoi|tac pham|tac gia|mac|angghen|lenin/],
      ['tiền đề khoa học và lý luận',/hoc thuyet|tien de|tien hoa|te bao|bao toan va chuyen hoa nang luong|tri hoc co dien/]
    ];
    for(const [label,pattern] of groups) if(pattern.test(text)) return label; return null;
  }
  function cleanExplanation(value) {
    return String(value||'').trim().replace(/^đáp án đúng(?: là| vì)?\s*:?\s*/i,'').replace(/^đúng\.\s*/i,'').trim();
  }
  function integrationParts(value) {
    const match=String(value||'').match(/\(\s*1\s*\)\s*([\s\S]*?);\s*\(\s*2\s*\)\s*([\s\S]*)/);
    return match?[match[1].trim(),match[2].trim()]:null;
  }
  const ACTORS=[
    ['giai cấp công nhân',/giai cap cong nhan|gccn|(^| )cong nhan( |$)/],
    ['giai cấp nông dân',/giai cap nong dan|gcnd|(^| )nong dan( |$)/],
    ['đội ngũ trí thức',/doi ngu tri thuc|(^| )tri thuc( |$)/],
    ['giai cấp tư sản',/giai cap tu san|gcts/],['giai cấp địa chủ',/giai cap dia chu|dia chu/],
    ['doanh nhân',/doanh nhan/],['quý tộc',/quy toc/],['nhân dân lao động',/nhan dan lao dong/],
    ['cơ quan hành chính',/co quan hanh chinh/],['Đảng Cộng sản Việt Nam',/dang cong san viet nam|dang cong san/],
    ['Nhà nước',/nha nuoc/],['gia đình',/gia dinh/],['dân tộc',/dan toc/],['tôn giáo',/ton giao/]
  ];
  function actorsIn(value){const text=fold(value);return ACTORS.filter(([,pattern])=>pattern.test(text)).map(([label])=>label);}
  function scopesIn(value) {
    const text=fold(value),scopes=[
      ['Việt Nam',/viet nam|nuoc ta/],
      ['các nước tư bản chủ nghĩa',/cac nuoc tu ban|nuoc tu ban chu nghia|trong chu nghia tu ban/],
      ['các nước xã hội chủ nghĩa',/cac nuoc xa hoi chu nghia|nuoc xa hoi chu nghia/],
      ['thời kỳ quá độ',/thoi ky qua do/],['hiện nay',/hien nay|ngay nay/],
      ['mục tiêu trực tiếp',/muc tieu truc tiep|truc tiep/],['mục tiêu lâu dài',/muc tieu lau dai|lau dai/]
    ];
    return scopes.filter(([,pattern])=>pattern.test(text)).map(([label])=>label);
  }
  function sourceLabel(question) {
    const refs=[...new Set(String(question.sourceReference||'').split(';').map(x=>x.trim()).filter(Boolean))];
    const page=Number.isInteger(Number(question.sourcePage))&&Number(question.sourcePage)>0?Number(question.sourcePage):null;
    const label=refs.length?refs.join(' · '):(Array.isArray(question.sourceFiles)?question.sourceFiles.join(' · '):'');
    if(!label)return '';
    return label+(page&&refs.length<=1?' · trang '+page:(page?' · vị trí trang '+page:''));
  }
  function findQuestionQualityFlags(question) {
    const flags=[],stem=fold(question.stem||''),topic=fold(question.topic||''),correct=fold((question.options||[])[question.correctIndex]||'');
    if(/mot trong ba nguon goc/.test(stem)&&/nguon goc ton giao/.test(topic)) {
      const parts=[
        ['nguồn gốc tự nhiên – kinh tế xã hội',/nguon goc tu nhien|tu nhien kinh te xa hoi|kinh te xa hoi/,/tu nhien|kinh te xa hoi/],
        ['nguồn gốc nhận thức',/nguon goc nhan thuc/,/nhan thuc/],
        ['nguồn gốc tâm lý',/nguon goc tam ly/,/tam ly/]
      ];
      (question.options||[]).forEach((option,index)=>{
        if(index===question.correctIndex)return;
        const text=fold(option),matching=parts.find(([,optionPattern,correctPattern])=>optionPattern.test(text)&&correctPattern.test(correct));
        if(matching)flags.push({type:'possible-multiple-correct',optionIndex:index,message:'Cần rà soát ngân hàng: câu hỏi yêu cầu chọn “một trong ba nguồn gốc”, nhưng phương án này nêu '+matching[0]+', là một thành phần được liệt kê trong đáp án hiện tại. Cách diễn đạt có thể khiến phương án này cũng được hiểu là đúng; cần đối chiếu lại câu hỏi và đáp án chuẩn trước khi kết luận phương án sai.'});
      });
    }
    return flags;
  }
  function explainIntegrationOption(question,optionIndex,bank) {
    const selected=integrationParts((question.options||[])[optionIndex]||''),expected=integrationParts((question.options||[])[question.correctIndex]||'');
    if(!selected||!expected)return 'Phương án này ghép nhiều nội dung nhưng chưa khớp đầy đủ tiêu chí hoặc thứ tự mà câu hỏi yêu cầu. Chỉ cần sai một vế thì toàn bộ cặp ghép không chính xác.';
    const mismatches=[];
    selected.forEach((part,index)=>{
      if(fold(part)===fold(expected[index]))return;
      const related=findRelatedCorrectOption(part,question,bank),actualTopic=related?' Nội dung này gần với mục “'+related.topic+'” hơn.':'';
      mismatches.push('Vế '+(index+1)+' nêu “'+part+'”, trong khi vế này phải thể hiện “'+expected[index]+'”.'+actualTopic);
    });
    if(!mismatches.length)return 'Hai vế đã đúng về nội dung nhưng cần kiểm tra thứ tự ghép theo yêu cầu của câu hỏi.';
    return mismatches.join(' ')+' Câu tích hợp yêu cầu đúng đồng thời cả hai vế và đúng thứ tự.';
  }
  function explainWrongOption(question,optionIndex,bank) {
    const option=(question.options||[])[optionIndex]||'',correct=(question.options||[])[question.correctIndex]||'';
    const topic=question.topic||'nội dung đang được hỏi',text=fold(option),correctText=fold(correct);
    const flag=(question.qualityFlags||[]).find(item=>item.optionIndex===optionIndex);
    if(flag)return flag.message;
    let reason='';
    if(question.type==='integration') reason=explainIntegrationOption(question,optionIndex,bank);
    else {
      const absoluteTerms=['hoan toan','duy nhat','khong bao gio','luon luon','ngay lap tuc','su bien mat','bien mat hoan toan','tat ca moi','moi gia tri'];
      const absoluteTerm=absoluteTerms.find(term=>text.includes(term)&&!correctText.includes(term));
      const negated=/(^| )(khong phai|khong con|khong bao gio|khong co|tu bo|tach roi|loai bo)( |$)/.test(text)&&
        !/(khong chi|khong nhung)/.test(text)&&!/(khong phai|khong con|khong co)/.test(correctText);
      const qDomain=conceptDomain((question.topic||'')+' '+(question.stem||'')),optionDomain=conceptDomain(option);
      const correctActors=actorsIn(correct),optionActors=actorsIn(option);
      const isAlliance=/lien minh|co cau xa hoi giai cap/.test(fold((question.topic||'')+' '+(question.stem||'')));
      const questionScopes=scopesIn(question.stem||''),correctScopes=scopesIn(correct),optionScopes=scopesIn(option);
      const related=findRelatedCorrectOption(option,question,bank);
      if(absoluteTerm) reason='Phương án này tuyệt đối hóa hoặc thu hẹp nội dung bằng cụm “'+absoluteTerm+'”. Luận điểm về “'+topic+'” cần được hiểu theo đúng điều kiện và phạm vi, không thể khẳng định cực đoan như phương án nêu.';
      else if(negated) reason='Phương án này phủ định hoặc đảo ngược quan hệ được hỏi. Cần giữ đúng chiều quan hệ của luận điểm về “'+topic+'”, thay vì chuyển thành nhận định phủ định như phương án này.';
      else if(isAlliance&&correctActors.length>=2&&optionActors.length>0) {
        const missing=correctActors.filter(actor=>!optionActors.includes(actor)),extra=optionActors.filter(actor=>!correctActors.includes(actor));
        if(missing.length||extra.length) {
          const pieces=[];if(missing.length)pieces.push('thiếu '+missing.join(', '));if(extra.length)pieces.push('đưa thêm '+extra.join(', '));
          reason='Thành phần liên minh chưa chính xác: phương án này '+pieces.join(' và ')+'. Cặp liên minh được hỏi phải có đủ các lực lượng: '+correctActors.join(', ')+'; không thể thay thế hoặc lược bỏ một lực lượng.';
        }
      }
      if(!reason&&questionScopes.length&&correctScopes.length&&optionScopes.length) {
        const expectedScope=correctScopes.find(scope=>questionScopes.includes(scope))||correctScopes[0],wrongScope=optionScopes.find(scope=>scope!==expectedScope);
        if(wrongScope)reason='Phạm vi bị nhầm: câu hỏi và đáp án chuẩn đang xét '+expectedScope+', còn phương án này chuyển sang '+wrongScope+'. Không thể dùng kết luận ở bối cảnh khác để thay thế.';
      }
      if(!reason&&qDomain&&optionDomain&&qDomain!==optionDomain)reason='Lệch nội dung: phương án mô tả '+optionDomain+', còn câu hỏi kiểm tra '+qDomain+' ở mục “'+topic+'”. Hai mảng kiến thức có liên quan nhưng không đồng nghĩa và không thay thế cho nhau.';
      if(!reason&&related)reason='Nhầm với kiến thức lân cận: phương án này gần với đáp án của mục “'+related.topic+'” trong cùng chương. Câu hiện tại hỏi “'+topic+'”, vì vậy không được chuyển đáp án của chủ đề kia sang câu này.';
      if(!reason) {
        const explanation=cleanExplanation(question.explanation);
        reason='Phương án nêu “'+option+'”, nhưng chưa đáp ứng tiêu chí câu hỏi đặt ra về “'+topic+'”. Khi đối chiếu với luận điểm cần nhớ — '+(explanation||correct)+' — nội dung của phương án này không khớp với yêu cầu đó.';
      }
    }
    const knowledge=cleanExplanation(question.explanation);
    return 'Vì sao chưa đúng: '+reason+' Kiến thức cần đối chiếu: '+(knowledge||'Nội dung đúng cần bám theo luận điểm của câu hỏi: '+correct+'.');
  }
  function createOptionExplanations(question,bank) {
    return (question.options||[]).map((option,index)=>index===question.correctIndex
      ?'Vì sao đúng: '+(cleanExplanation(question.explanation)||option)+' Chủ điểm cần nhớ: '+(question.topic||question.stem||'kiến thức của câu hỏi')+'.'
      :explainWrongOption(question,index,bank));
  }
  function hasFourExplanations(question) {
    return Array.isArray(question.optionExplanations)&&question.optionExplanations.length===4&&
      question.optionExplanations.every(value=>typeof value==='string'&&value.trim().length>=20);
  }
  function ensureOptionExplanations(question,bank) {
    if(!question||typeof question!=='object')throw new TypeError('Câu hỏi không hợp lệ.');
    question.qualityFlags=findQuestionQualityFlags(question);
    const version=question.optionExplanationVersion||'';
    const manual=question.questionReview==='curated-v1'||String(question.reviewStatus||'').startsWith('manual-curated')||version==='manual-v1';
    if(hasFourExplanations(question)&&(manual||(version&&!version.startsWith('context-')&&version!==EXPLANATION_VERSION))) {
      if(question.qualityFlags.length) {
        question.optionExplanations=[...question.optionExplanations];
        for(const flag of question.qualityFlags)question.optionExplanations[flag.optionIndex]=flag.message;
      }
      return question.optionExplanations;
    }
    if(hasFourExplanations(question)&&version===EXPLANATION_VERSION)return question.optionExplanations;
    question.optionExplanations=createOptionExplanations(question,bank);
    question.optionExplanationVersion=EXPLANATION_VERSION;
    return question.optionExplanations;
  }
  function auditBank(bank) {
    const ids=new Set(),stems=new Map(),invalid=[],suspicious=[],lengthBias=[];
    const weakPattern=/hoàn toàn|biến mất|mọi hình thức|chỉ nghiên cứu|không liên quan|thời tiết|khí hậu|địa hình|gu thẩm mỹ|sở thích giải trí|loại trừ người lao động|đặc quyền cho một nhóm nhỏ|chế độ chiếm hữu nô lệ/i;
    let missingSources=0,missingExplanations=0;
    for(const q of bank||[]) {
      const problems=[];
      if(!q.id||ids.has(q.id))problems.push('missing-or-duplicate-id');if(q.id)ids.add(q.id);
      if(!Number.isInteger(Number(q.chapterId))||Number(q.chapterId)<1||Number(q.chapterId)>7)problems.push('invalid-chapter');
      if(!Number.isInteger(Number(q.level))||Number(q.level)<1||Number(q.level)>20)problems.push('invalid-level');
      if(!Array.isArray(q.options)||q.options.length!==4||new Set(q.options.map(fold)).size!==4)problems.push('invalid-options');
      if(!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3)problems.push('invalid-correct-index');
      if(!q.stem||!q.explanation){problems.push('missing-stem-or-explanation');missingExplanations++;}
      if(!q.sourceReference){problems.push('missing-source-reference');missingSources++;}
      if(problems.length)invalid.push({id:q.id||null,problems});
      const key=fold(q.stem);if(stems.has(key))stems.get(key).push(q.id);else stems.set(key,[q.id]);
      const weak=(q.options||[]).filter((option,index)=>index!==q.correctIndex&&weakPattern.test(option));if(weak.length)suspicious.push({id:q.id,weakDistractors:weak});
      const lengths=(q.options||[]).map(option=>String(option).length);
      const wrongMean=lengths.reduce((sum,length,index)=>sum+(index===q.correctIndex?0:length),0)/3;
      if(wrongMean>0&&lengths[q.correctIndex]/wrongMean>1.5)lengthBias.push(q.id);
    }
    const ambiguous=(bank||[]).flatMap(q=>findQuestionQualityFlags(q).map(flag=>Object.assign({id:q.id},flag)));
    return {total:(bank||[]).length,invalidCount:invalid.length,invalid,
      duplicateStemGroups:[...stems.values()].filter(group=>group.length>1),
      suspiciousDistractorCount:suspicious.length,suspiciousDistractors:suspicious,
      correctOptionLengthBiasCount:lengthBias.length,correctOptionLengthBiasIds:lengthBias,
      missingSourceReferenceCount:missingSources,missingExplanationCount:missingExplanations,
      possibleMultipleCorrectCount:ambiguous.length,possibleMultipleCorrect:ambiguous};
  }
  function install(enhancements) {
    if(!enhancements||typeof enhancements.renderOptionAnalysis!=='function')throw new Error('Không tìm thấy lớp luyện tập V4 để cài giải thích đáp án.');
    if(enhancements.__questionQualityLayerInstalled)return enhancements;
    const originalRender=enhancements.renderOptionAnalysis.bind(enhancements);
    enhancements.renderOptionAnalysis=function renderWithGroundedExplanations(question,selectedOriginalIndex,bank,order) {
      ensureOptionExplanations(question,bank);
      return originalRender(question,selectedOriginalIndex,bank,order);
    };
    enhancements.auditBank=auditBank;
    enhancements.ensureOptionExplanations=ensureOptionExplanations;
    enhancements.__questionQualityLayerInstalled=true;
    return enhancements;
  }
  return {install,auditBank,ensureOptionExplanations,createOptionExplanations,explainWrongOption,findRelatedCorrectOption,conceptDomain,sourceLabel,findQuestionQualityFlags,EXPLANATION_VERSION};
});
