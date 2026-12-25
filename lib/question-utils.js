'use strict';

const REVIEW_STATES = new Set(['draft','pending-review','approved','needs-edit','retired','automated-validation-passed']);
const SOURCE_TYPES = new Set(['course','course-application','practical-extension']);
const LEVEL_BANDS = [[1,4],[5,8],[9,12],[13,16],[17,20]];
const EXAM_PERCENTAGES = [
  [65,25,10,0,0],[50,30,20,0,0],[40,30,25,5,0],[30,30,30,10,0],[25,25,30,15,5],
  [20,20,30,20,10],[15,20,25,25,15],[10,15,25,30,20],[5,10,20,35,30],[0,5,15,35,45]
];

function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function apportion(total, weights) {
  const sum = weights.reduce((a,v) => a + Math.max(0, Number(v)||0), 0);
  if (!weights.length || !sum) return weights.map(() => 0);
  const raw = weights.map(v => total * Math.max(0, Number(v)||0) / sum);
  const result = raw.map(Math.floor);
  const remaining = total - result.reduce((a,v)=>a+v,0);
  raw.map((v,index)=>({index,remainder:v-result[index]}))
    .sort((a,b)=>b.remainder-a.remainder || a.index-b.index)
    .slice(0,remaining).forEach(x=>{result[x.index] += 1;});
  return result;
}
function bandCounts(examLevel, total = 40) {
  const level = Number(examLevel);
  if (!Number.isInteger(level) || level < 1 || level > 10) throw new RangeError('Level đề phải từ 1 đến 10.');
  return apportion(total, EXAM_PERCENTAGES[level-1]);
}
function normalizeText(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .toLocaleLowerCase('vi').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
function validateQuestion(input, {requireId=false}={}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {error:'Câu hỏi phải là một đối tượng hợp lệ.'};
  const q = {
    ...input, id:String(input.id||'').trim(), chapterId:Number(input.chapterId), topic:String(input.topic||'').trim(),
    stem:String(input.stem||'').trim(), options:Array.isArray(input.options)?input.options.map(x=>String(x||'').trim()):[],
    correctIndex:Number(input.correctIndex), explanation:String(input.explanation||'').trim(),
    level:Number(input.level ?? input.questionLevel), difficultyReason:String(input.difficultyReason||'').trim(),
    sourceType:String(input.sourceType||'course'), sourceReference:String(input.sourceReference||'').trim(),
    sourceFiles:Array.isArray(input.sourceFiles)?input.sourceFiles.map(x=>String(x).trim()).filter(Boolean):[],
    sourcePage:input.sourcePage==null||input.sourcePage===''?null:Number(input.sourcePage),
    sourceUrl:String(input.sourceUrl||'').trim(), reviewStatus:String(input.reviewStatus||'pending-review')
  };
  q.questionLevel=q.level;
  if (requireId && !q.id) return {error:'Thiếu mã định danh câu hỏi.'};
  if (q.id && !/^[A-Za-z0-9._-]{4,64}$/.test(q.id)) return {error:'Mã câu hỏi chỉ được dùng chữ, số, dấu chấm, gạch dưới hoặc gạch ngang (4–64 ký tự).'};
  if (!Number.isInteger(q.chapterId)||q.chapterId<1||q.chapterId>7) return {error:'Chương phải nằm trong khoảng 1–7.'};
  if (q.topic.length<2||q.topic.length>180) return {error:'Mục kiến thức phải có từ 2 đến 180 ký tự.'};
  if (q.stem.length<15||q.stem.length>3000) return {error:'Nội dung câu hỏi phải có từ 15 đến 3.000 ký tự.'};
  if (q.options.length!==4||q.options.some(x=>!x||x.length>1200)) return {error:'Câu hỏi phải có đúng 4 phương án không rỗng.'};
  if (new Set(q.options.map(normalizeText)).size!==4) return {error:'Bốn phương án phải khác nhau.'};
  if (!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3) return {error:'Đáp án đúng phải là một trong bốn vị trí 0–3.'};
  if (q.explanation.length<8||q.explanation.length>5000) return {error:'Lời giải thích phải có từ 8 đến 5.000 ký tự.'};
  if (!Number.isInteger(q.level)||q.level<1||q.level>20) return {error:'Level câu hỏi phải nằm trong khoảng 1–20.'};
  if (!q.difficultyReason||q.difficultyReason.length>1000) return {error:'Cần nêu lý do phân loại Level (tối đa 1.000 ký tự).'};
  if (!SOURCE_TYPES.has(q.sourceType)) return {error:'Nguồn câu hỏi không hợp lệ.'};
  if (!q.sourceReference||q.sourceReference.length>300) return {error:'Cần ghi nguồn kiến thức hoặc mục tham chiếu.'};
  if (q.sourcePage!==null&&(!Number.isInteger(q.sourcePage)||q.sourcePage<1||q.sourcePage>10000)) return {error:'Trang nguồn phải là số nguyên dương.'};
  if (!REVIEW_STATES.has(q.reviewStatus)) return {error:'Trạng thái kiểm duyệt không hợp lệ.'};
  if (q.sourceUrl&&!/^https:\/\//i.test(q.sourceUrl)) return {error:'Đường dẫn nguồn bên ngoài phải sử dụng HTTPS.'};
  return {data:q};
}
function csvCell(value) {
  const text=Array.isArray(value)||(value&&typeof value==='object')?JSON.stringify(value):String(value??'');
  return '"' + text.replace(/"/g,'""') + '"';
}
function toCsv(questions) {
  const fields=['id','chapterId','topic','stem','options','correctIndex','explanation','level','difficultyReason','sourceType','sourceReference','sourceFiles','sourcePage','sourceUrl','reviewStatus','knowledgeAnchor','factIndex','type','corePractice'];
  return [fields.join(','),...questions.map(q=>fields.map(f=>csvCell(q[f])).join(','))].join('\r\n');
}
function parseCsv(text) {
  const rows=[];let row=[],cell='',quoted=false;const input=String(text||'').replace(/^\uFEFF/,'');
  for(let i=0;i<input.length;i+=1){const ch=input[i];if(quoted){if(ch==='"'&&input[i+1]==='"'){cell+='"';i+=1;}else if(ch==='"')quoted=false;else cell+=ch;}
    else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell='';}else if(ch==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=ch;}
  row.push(cell.replace(/\r$/,''));if(row.some(x=>x!=='')||!rows.length)rows.push(row);
  const headers=(rows.shift()||[]).map(x=>x.trim());
  return rows.filter(r=>r.some(x=>x.trim()!=='')).map(r=>{const item={};headers.forEach((h,i)=>{let v=r[i]??'';
    if(['options','sourceFiles'].includes(h)&&v){try{v=JSON.parse(v);}catch{v=v.split('|').map(x=>x.trim()).filter(Boolean);}}
    if(['chapterId','correctIndex','level','questionLevel','sourcePage','factIndex'].includes(h)&&v!=='')v=Number(v);
    if(h==='corePractice'&&v!=='')v=String(v).toLowerCase()==='true';item[h]=v;});return item;});
}
module.exports={REVIEW_STATES,SOURCE_TYPES,LEVEL_BANDS,EXAM_PERCENTAGES,shuffle,apportion,bandCounts,normalizeText,validateQuestion,csvCell,toCsv,parseCsv};
