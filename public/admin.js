(() => {
'use strict';
const KEY='cnx-cloud-token', $=s=>document.querySelector(s);
const state={page:1,pages:1,items:[],selected:new Set(),editing:null};
const token=()=>localStorage.getItem(KEY)||'';
const say=(s,target)=>{const e=$(target||'#globalStatus');if(e)e.textContent=s;};
async function api(url,options={}){
 const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...(token()?{Authorization:'Bearer '+token()}:{}),...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const err=new Error(data.error||'Yêu cầu thất bại ('+response.status+')');err.status=response.status;throw err;}
 return data;
}
const statusName=s=>({'automated-validation-passed':'Đạt kiểm tra tự động','pending-review':'Chờ duyệt',approved:'Đã duyệt','needs-edit':'Cần chỉnh sửa',retired:'Ngừng sử dụng'}[s]||s);
function view(name){
 document.querySelectorAll('.side [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
 document.querySelectorAll('.view').forEach(e=>e.classList.toggle('hidden',e.id!=='view-'+name));
 const titles={overview:['Tổng quan hệ thống','Theo dõi quy mô và trạng thái kiểm duyệt ngân hàng.'],bank:['Ngân hàng câu hỏi','Tìm kiếm, chỉnh sửa, duyệt và quản lý câu hỏi.'],import:['Nhập / xuất dữ liệu','Nhập dữ liệu đã kiểm tra hoặc xuất bản sao ngân hàng.'],duplicates:['Kiểm tra trùng lặp','Phát hiện câu dẫn trùng chính xác sau chuẩn hóa.']};
 $('#pageTitle').textContent=titles[name][0];$('#pageSub').textContent=titles[name][1];
 if(name==='overview')loadOverview();if(name==='bank')loadBank();
}
function bars(target,items,label,value){
 const box=$(target);box.replaceChildren();const max=Math.max(1,...items.map(value));
 items.forEach(item=>{const row=document.createElement('div');row.className='barrow';const name=document.createElement('span');name.textContent=label(item);
 const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('i');fill.style.width=(value(item)/max*100)+'%';bar.append(fill);
 const amount=document.createElement('b');amount.textContent=value(item).toLocaleString('vi-VN');row.append(name,bar,amount);box.append(row);});
}
async function loadOverview(){
 try{const d=await api('/api/admin/overview');$('#mTotal').textContent=d.total.toLocaleString('vi-VN');$('#mApproved').textContent=d.approved.toLocaleString('vi-VN');$('#mChapters').textContent=d.chapters.filter(x=>x.count).length;
 const ch=['Chương I','Chương II','Chương III','Chương IV','Chương V','Chương VI','Chương VII'];bars('#chapterBars',d.chapters,x=>ch[x.chapterId-1],x=>x.count);
 bars('#statusBars',d.reviewStatuses,x=>statusName(x._id),x=>x.count);
 const src={course:'Tài liệu môn học','course-application':'Vận dụng kiến thức','practical-extension':'Mở rộng thực tiễn'};bars('#sourceBars',d.sources,x=>src[x._id]||x._id,x=>x.count);
 }catch(e){say(e.message);}
}
async function loadBank(){
 const p=new URLSearchParams({page:String(state.page),limit:'30'});
 [['search','search'],['chapter','chapter'],['level','level'],['reviewStatus','status']].forEach(pair=>{const v=$( '#'+pair[0]).value.trim();if(v)p.set(pair[1],v);});
 try{const d=await api('/api/admin/questions?'+p.toString());state.items=d.items;state.pages=d.pages||1;$('#bankCount').textContent=d.total.toLocaleString('vi-VN')+' câu phù hợp';$('#pageInfo').textContent='Trang '+d.page+'/'+Math.max(1,d.pages);
 $('#prevPage').disabled=state.page<=1;$('#nextPage').disabled=state.page>=state.pages;$('#selectPage').checked=state.items.length>0&&state.items.every(q=>state.selected.has(q.id));
 const body=$('#questionRows');body.replaceChildren();
 d.items.forEach(q=>{const tr=document.createElement('tr'),c1=document.createElement('td'),cbox=document.createElement('input');cbox.type='checkbox';cbox.className='rowCheck';cbox.dataset.id=q.id;cbox.checked=state.selected.has(q.id);c1.append(cbox);
 const c2=document.createElement('td'),strong=document.createElement('strong'),meta=document.createElement('small');strong.textContent=q.id;meta.textContent='Chương '+q.chapterId+' · Level '+q.level;c2.append(strong,document.createElement('br'),meta);
 const c3=document.createElement('td');c3.textContent=q.stem;c3.style.maxWidth='510px';
 const c4=document.createElement('td'),pill=document.createElement('span');pill.className='pill'+(q.reviewStatus==='approved'?' ok':q.reviewStatus==='automated-validation-passed'?' warn':'');pill.textContent=statusName(q.reviewStatus);c4.append(pill);
 const c5=document.createElement('td'),edit=document.createElement('button'),retire=document.createElement('button');edit.className='btn soft';edit.textContent='Sửa';edit.dataset.action='edit';edit.dataset.id=q.id;retire.className='btn danger';retire.textContent='Ngừng';retire.dataset.action='retire';retire.dataset.id=q.id;c5.append(edit,document.createTextNode(' '),retire);tr.append(c1,c2,c3,c4,c5);body.append(tr);});
 }catch(e){say(e.message);}
}
function resetForm(){ $('#questionForm').reset();state.editing=null;$('#editTitle').textContent='Thêm câu hỏi'; }
function editQuestion(q){
 state.editing=q.id;$('#editTitle').textContent='Chỉnh sửa '+q.id;const f=$('#questionForm');
 const data={...q,option0:q.options[0],option1:q.options[1],option2:q.options[2],option3:q.options[3],sourceFiles:(q.sourceFiles||[]).join(' | '),sourcePage:q.sourcePage||''};
 Object.keys(data).forEach(k=>{if(f.elements[k])f.elements[k].value=data[k]===null?'':String(data[k]);});
 $('#editTitle').scrollIntoView({behavior:'smooth',block:'start'});
}
function readQuestion(){
 const f=$('#questionForm'),d=Object.fromEntries(new FormData(f).entries());
 d.chapterId=Number(d.chapterId);d.correctIndex=Number(d.correctIndex);d.level=Number(d.level);
 d.options=[d.option0,d.option1,d.option2,d.option3];delete d.option0;delete d.option1;delete d.option2;delete d.option3;
 d.sourceFiles=d.sourceFiles?d.sourceFiles.split('|').map(x=>x.trim()).filter(Boolean):[];d.sourcePage=d.sourcePage?Number(d.sourcePage):null;return d;
}
async function saveQuestion(ev){
 ev.preventDefault();try{const d=readQuestion();if(state.editing)await api('/api/admin/questions/'+encodeURIComponent(state.editing),{method:'PUT',body:JSON.stringify(d)});
 else await api('/api/admin/questions',{method:'POST',body:JSON.stringify(d)});
 say('Đã lưu câu hỏi.','#formStatus');resetForm();await loadBank();await loadOverview();
 }catch(e){say(e.message,'#formStatus');}
}
async function bulk(status){
 const ids=[...state.selected];if(!ids.length){say('Hãy chọn câu hỏi trước.');return;}
 const word=status==='approved'?'duyệt':'chuyển về chờ duyệt';
 if(!confirm('Xác nhận '+word+' '+ids.length+' câu? Khi duyệt, Admin xác nhận đã đọc và kiểm tra nội dung cùng đáp án.'))return;
 try{const d=await api('/api/admin/questions/bulk-review',{method:'POST',body:JSON.stringify({ids,reviewStatus:status})});state.selected.clear();say('Đã cập nhật '+d.modified+' câu.');await loadBank();await loadOverview();}catch(e){say(e.message);}
}
async function duplicates(){
 const box=$('#duplicateResults');box.textContent='Đang quét...';
 try{const d=await api('/api/admin/questions/duplicates');box.replaceChildren();const p=document.createElement('p');p.textContent='Phát hiện '+d.totalGroups+' nhóm câu dẫn trùng chính xác.';box.append(p);
 d.duplicates.forEach(g=>{const div=document.createElement('div');div.className='notice';const b=document.createElement('strong');b.textContent=g.count+' bản ghi: '+g.ids.join(', ');const text=document.createElement('div');text.textContent=g.stems[0]||'';div.append(b,text);box.append(div);});
 if(!d.duplicates.length)box.append(document.createTextNode('Không phát hiện trùng câu dẫn chính xác.'));
 }catch(e){box.textContent=e.message;}
}
async function exportFile(format){
 try{const res=await fetch('/api/admin/questions/export?format='+format,{headers:{Authorization:'Bearer '+token()}});if(!res.ok){const d=await res.json().catch(()=>({}));throw new Error(d.error||'Không thể xuất dữ liệu.');}
 const blob=await res.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cnxkh-question-bank.'+format;a.click();URL.revokeObjectURL(url);
 }catch(e){say(e.message,'#importStatus');}
}
async function init(){
 for(let i=1;i<=20;i++){ $('#level').append(new Option('Level '+i,String(i)));$('#editLevel').append(new Option('Level '+i,String(i))); }
 for(let i=1;i<=7;i++){const label='Chương '+['I','II','III','IV','V','VI','VII'][i-1];$('#chapter').append(new Option(label,String(i)));$('#editChapter').append(new Option(label,String(i)));}
 if(!token()){ $('#bootstrap').classList.remove('hidden');say('Bạn cần đăng nhập ở trang chính trước khi vào Admin.','#bootstrapStatus');return; }
 try{const d=await api('/api/auth/me');$('#adminName').textContent=d.user.displayName+' · '+(d.user.role||'student');
 if(d.user.role!=='admin'){ $('#bootstrap').classList.remove('hidden');return;}
 $('#bootstrap').classList.add('hidden');$('#console').classList.remove('hidden');view('overview');
 }catch(e){$('#bootstrap').classList.remove('hidden');say(e.message+' · Hãy đăng nhập ở trang chính.','#bootstrapStatus');}
}
$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)view(b.dataset.view);});
$('#bootstrapBtn').addEventListener('click',async()=>{try{const d=await api('/api/admin/bootstrap',{method:'POST',body:JSON.stringify({setupToken:$('#setupToken').value})});say(d.message,'#bootstrapStatus');await init();}catch(e){say(e.message,'#bootstrapStatus');}});
$('#filterBtn').addEventListener('click',()=>{state.page=1;loadBank();});$('#search').addEventListener('keydown',e=>{if(e.key==='Enter'){state.page=1;loadBank();}});
$('#prevPage').addEventListener('click',()=>{state.page=Math.max(1,state.page-1);loadBank();});$('#nextPage').addEventListener('click',()=>{state.page=Math.min(state.pages,state.page+1);loadBank();});
$('#selectPage').addEventListener('change',e=>{state.items.forEach(q=>e.target.checked?state.selected.add(q.id):state.selected.delete(q.id));loadBank();});
$('#questionRows').addEventListener('change',e=>{if(e.target.classList.contains('rowCheck'))e.target.checked?state.selected.add(e.target.dataset.id):state.selected.delete(e.target.dataset.id);});
$('#questionRows').addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const q=state.items.find(x=>x.id===b.dataset.id);
 if(b.dataset.action==='edit'&&q)editQuestion(q);
 if(b.dataset.action==='retire'&&q&&confirm('Ngừng sử dụng '+q.id+'? Dữ liệu vẫn được giữ lại.')){try{await api('/api/admin/questions/'+encodeURIComponent(q.id),{method:'DELETE'});await loadBank();await loadOverview();}catch(err){say(err.message);}}
});
$('#approveSelected').addEventListener('click',()=>bulk('approved'));$('#reviewSelected').addEventListener('click',()=>bulk('pending-review'));
$('#questionForm').addEventListener('submit',saveQuestion);$('#newQuestion').addEventListener('click',resetForm);$('#checkDuplicates').addEventListener('click',duplicates);
$('#exportJson').addEventListener('click',()=>exportFile('json'));$('#exportCsv').addEventListener('click',()=>exportFile('csv'));
$('#importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;$('#importFormat').value=file.name.toLowerCase().endsWith('.csv')?'csv':'json';$('#importContent').value=await file.text();});
$('#importBtn').addEventListener('click',async()=>{try{const d=await api('/api/admin/questions/import',{method:'POST',body:JSON.stringify({content:$('#importContent').value,format:$('#importFormat').value})});say('Đã nhập '+d.inserted+' câu; từ chối '+d.rejected+'. '+d.errors.slice(0,3).map(x=>'#'+x.index+': '+x.error).join(' · '),'#importStatus');await loadOverview();}catch(e){say(e.message,'#importStatus');}});
init();
})();