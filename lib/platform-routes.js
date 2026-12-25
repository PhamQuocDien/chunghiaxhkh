'use strict';

const crypto = require('node:crypto');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const rateLimit = require('express-rate-limit');
const {
  LEVEL_BANDS, shuffle, apportion, bandCounts, normalizeText,
  validateQuestion, toCsv, parseCsv
} = require('./question-utils');

const TOTAL = 40;
const DURATION_MS = 50 * 60 * 1000;
const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

function asyncRoute(handler) {
  return (req,res,next) => Promise.resolve(handler(req,res,next)).catch(next);
}
function constantTimeEqual(a,b) {
  const left=Buffer.from(String(a||''),'utf8'), right=Buffer.from(String(b||''),'utf8');
  return left.length===right.length && left.length>0 && crypto.timingSafeEqual(left,right);
}
function safeRegex(value) {
  return String(value).replace(/[.*+?^$()|[\]\\{}]/g,'\\$&');
}
function makeId() {
  return 'ADM-' + crypto.randomBytes(8).toString('hex').toUpperCase();
}
function allocateByChapter(pool,count,chapterIds) {
  const grouped=new Map(chapterIds.map(id=>[id,[]]));
  for(const q of pool) if(grouped.has(q.chapterId)) grouped.get(q.chapterId).push(q);
  const available=chapterIds.map(id=>grouped.get(id).length);
  let quotas=apportion(count,available), remaining=0;
  quotas=quotas.map((n,i)=>{const take=Math.min(n,available[i]);remaining+=n-take;return take;});
  while(remaining>0) {
    const extra=chapterIds.map((id,i)=>({i,spare:available[i]-quotas[i]})).filter(x=>x.spare>0).sort((a,b)=>b.spare-a.spare||a.i-b.i);
    if(!extra.length) break;
    for(const x of extra){if(!remaining)break;quotas[x.i]++;remaining--;}
  }
  const result=[];
  chapterIds.forEach((id,i)=>result.push(...shuffle(grouped.get(id)).slice(0,quotas[i])));
  return result;
}
function buildExamQuestions(bank,examLevel,chapterIds,recentIds=[]) {
  const counts=bandCounts(examLevel,TOTAL), recent=new Set(recentIds);
  const fresh=bank.filter(q=>!recent.has(q.id)), chosen=[];
  for(let i=0;i<LEVEL_BANDS.length;i++) {
    const min=LEVEL_BANDS[i][0],max=LEVEL_BANDS[i][1];
    const pool=fresh.filter(q=>chapterIds.includes(q.chapterId)&&q.level>=min&&q.level<=max);
    let part=allocateByChapter(pool,counts[i],chapterIds);
    if(part.length!==counts[i]) part=allocateByChapter(bank.filter(q=>chapterIds.includes(q.chapterId)&&q.level>=min&&q.level<=max),counts[i],chapterIds);
    if(part.length!==counts[i]) return {error:'Không đủ câu đã duyệt ở nhóm Level '+min+'–'+max+'.',required:counts[i],available:part.length};
    chosen.push(...part);
  }
  if(chosen.length!==TOTAL) return {error:'Không đủ câu hỏi để tạo đề 40 câu.',required:TOTAL,available:chosen.length};
  return {questions:shuffle(chosen),bandCounts:counts};
}
function analyzeResult(questions) {
  const bands=LEVEL_BANDS.map(([min,max])=>{
    const set=questions.filter(q=>q.level>=min&&q.level<=max),correct=set.filter(q=>q.isCorrect).length;
    return {name:'Level '+min+'–'+max,minLevel:min,maxLevel:max,total:set.length,correct,accuracy:set.length?Math.round(correct/set.length*100):0};
  });
  const levels=Array.from({length:20},(_,i)=>{
    const level=i+1,set=questions.filter(q=>q.level===level),correct=set.filter(q=>q.isCorrect).length;
    return {level,total:set.length,correct,accuracy:set.length?Math.round(correct/set.length*100):0};
  });
  const chapters=Array.from({length:7},(_,i)=>{
    const chapterId=i+1,set=questions.filter(q=>q.chapterId===chapterId),correct=set.filter(q=>q.isCorrect).length;
    return {chapterId,total:set.length,correct,incorrect:set.length-correct,accuracy:set.length?Math.round(correct/set.length*100):0};
  }).filter(x=>x.total);
  return {bands,levels,chapters};
}
function publicExam(exam) {
  return {
    id:String(exam._id),examLevel:exam.examLevel,totalQuestions:exam.totalQuestions,
    deadlineAt:exam.deadlineAt,durationSeconds:Math.max(0,Math.floor((exam.deadlineAt.getTime()-Date.now())/1000)),
    status:exam.status,answers:exam.answers||{},flagged:exam.flagged||[],
    questions:exam.questions.map((q,i)=>({questionId:q.questionId,questionNumber:i+1,stem:q.stem,options:q.options,topic:q.topic}))
  };
}
function attachPlatformRoutes({app,users,db,authenticate,appDir,ObjectId}) {
  const questions=db.collection('questions'), exams=db.collection('exams');

  async function createIndexes() {
    await Promise.all([
      questions.createIndex({id:1},{unique:true}),
      questions.createIndex({chapterId:1,level:1,reviewStatus:1,corePractice:1}),
      questions.createIndex({normalizedStem:1}),
      exams.createIndex({userId:1,createdAt:-1}),
      exams.createIndex({status:1,deadlineAt:1})
    ]);
  }
  async function seedQuestionBank() {
    const existing=await questions.countDocuments();
    if(existing>=1000) return {seeded:false,count:existing};
    const file=path.join(appDir,'questions.js');
    if(!fs.existsSync(file)) throw new Error('Không tìm thấy ngân hàng V4 để khởi tạo MongoDB.');
    const context={window:{}};
    vm.runInNewContext(fs.readFileSync(file,'utf8'),context,{timeout:15000,filename:'questions.js'});
    const bank=context.window.CNXH_QUESTION_BANK;
    if(!Array.isArray(bank)||bank.length!==1000) throw new Error('Ngân hàng V4 phải có đúng 1.000 câu.');
    const now=new Date();
    const present=await questions.find({id:{$in:bank.map(q=>q.id)}},{projection:{id:1}}).toArray();
    const presentIds=new Set(present.map(q=>q.id));
    const records=bank.filter(q=>!presentIds.has(q.id)).map(q=>({...q,questionLevel:Number(q.level),normalizedStem:normalizeText(q.stem),
      reviewStatus:q.reviewStatus||'automated-validation-passed',createdAt:now,updatedAt:now,importedFrom:'CNXHKH_UTE_Offline_V4'}));
    if(records.length) await questions.insertMany(records,{ordered:false});
    const count=await questions.countDocuments();
    if(count<1000) throw new Error('Khởi tạo ngân hàng chưa hoàn tất: '+count+'/1.000 câu.');
    console.log('V4 bank ready; inserted '+records.length+' missing records, total '+count+'.');
    return {seeded:records.length>0,count};
  }
  const requireAdmin=asyncRoute(async(req,res,next)=>{
    const user=await users.findOne({_id:req.userId},{projection:{role:1}});
    if(!user||user.role!=='admin') return res.status(403).json({error:'Chức năng này chỉ dành cho quản trị viên.'});
    req.adminId=req.userId; next();
  });

  const setupLimiter=rateLimit({windowMs:60*60*1000,limit:8,standardHeaders:true,legacyHeaders:false});
  app.post('/api/admin/bootstrap',setupLimiter,authenticate,asyncRoute(async(req,res)=>{
    const setup=process.env.ADMIN_SETUP_TOKEN;
    if(!setup||setup.length<32) return res.status(503).json({error:'Chức năng thiết lập Admin chưa được cấu hình trên máy chủ.'});
    if(!constantTimeEqual(req.body&&req.body.setupToken,setup)) return res.status(403).json({error:'Mã thiết lập Admin không chính xác.'});
    if(await users.findOne({role:'admin'},{projection:{_id:1}})) return res.status(409).json({error:'Hệ thống đã có Admin. Không thể thiết lập lại.'});
    const user=await users.findOne({_id:req.userId});
    if(!user) return res.status(404).json({error:'Không tìm thấy tài khoản.'});
    try {
      const result=await users.updateOne({_id:req.userId,role:{$ne:'admin'}},{$set:{role:'admin',updatedAt:new Date()}});
      if(!result.modifiedCount) return res.status(409).json({error:'Không thể thiết lập Admin do tài khoản đã thay đổi.'});
    } catch(error) {
      if(error.code===11000) return res.status(409).json({error:'Tài khoản Admin đã được thiết lập ở một phiên khác.'});
      throw error;
    }
    res.json({success:true,message:'Đã cấp quyền Admin cho tài khoản. Hãy đăng nhập lại nếu giao diện chưa cập nhật quyền.'});
  }));

  app.get('/api/admin/overview',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const [total,byChapter,byLevel,byStatus,bySource,approved]=await Promise.all([
      questions.countDocuments(),
      questions.aggregate([{$group:{_id:'$chapterId',count:{$sum:1}}},{$sort:{_id:1}}]).toArray(),
      questions.aggregate([{$group:{_id:'$level',count:{$sum:1}}},{$sort:{_id:1}}]).toArray(),
      questions.aggregate([{$group:{_id:'$reviewStatus',count:{$sum:1}}}]).toArray(),
      questions.aggregate([{$group:{_id:'$sourceType',count:{$sum:1}}}]).toArray(),
      questions.countDocuments({reviewStatus:'approved'})
    ]);
    res.json({total,approved,chapters:byChapter.map(x=>({chapterId:x._id,count:x.count})),
      levels:byLevel.map(x=>({level:x._id,count:x.count})),reviewStatuses:byStatus,sources:bySource});
  }));
  app.get('/api/admin/questions',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||30)),filter={};
    if(req.query.chapter)filter.chapterId=Number(req.query.chapter);
    if(req.query.level)filter.level=Number(req.query.level);
    if(req.query.status)filter.reviewStatus=String(req.query.status);
    if(req.query.source)filter.sourceType=String(req.query.source);
    if(req.query.search){const pattern=safeRegex(String(req.query.search).slice(0,120));filter.$or=[{stem:{$regex:pattern,$options:'i'}},{topic:{$regex:pattern,$options:'i'}},{id:{$regex:pattern,$options:'i'}}];}
    const [items,total]=await Promise.all([
      questions.find(filter,{projection:{normalizedStem:0}}).sort({chapterId:1,sequence:1,id:1}).skip((page-1)*limit).limit(limit).toArray(),
      questions.countDocuments(filter)
    ]);
    res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
  }));
  app.get('/api/admin/questions/export',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const filter={};if(req.query.chapter)filter.chapterId=Number(req.query.chapter);if(req.query.status)filter.reviewStatus=String(req.query.status);
    const rows=await questions.find(filter).sort({chapterId:1,sequence:1}).toArray(),format=String(req.query.format||'json').toLowerCase();
    if(format==='csv')res.type('text/csv; charset=utf-8').attachment('cnxkh-question-bank.csv').send('\uFEFF'+toCsv(rows));
    else res.type('application/json').attachment('cnxkh-question-bank.json').send(JSON.stringify(rows.map(({_id,normalizedStem,...q})=>q),null,2));
  }));
  app.get('/api/admin/questions/duplicates',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const duplicates=await questions.aggregate([
      {$group:{_id:'$normalizedStem',count:{$sum:1},ids:{$push:'$id'},stems:{$push:'$stem'}}},
      {$match:{count:{$gt:1}}},{$sort:{count:-1}},{$limit:200}
    ]).toArray();
    res.json({totalGroups:duplicates.length,duplicates});
  }));
  app.post('/api/admin/questions/import',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const raw=typeof req.body.content==='string'?req.body.content:'';
    if(!raw||Buffer.byteLength(raw,'utf8')>MAX_IMPORT_BYTES)return res.status(413).json({error:'Tệp nhập phải có nội dung và không vượt quá 2 MB.'});
    let batch;try{if(String(req.body.format||'json')==='csv')batch=parseCsv(raw);else{const value=JSON.parse(raw);batch=Array.isArray(value)?value:value.questions;}}
    catch{return res.status(400).json({error:'Không thể đọc dữ liệu JSON/CSV.'});}
    if(!Array.isArray(batch)||batch.length>1000)return res.status(400).json({error:'Dữ liệu nhập phải là mảng câu hỏi và tối đa 1.000 câu.'});
    const records=[],errors=[],ids=new Set(),stems=new Set(),valid=[];
    for(let i=0;i<batch.length;i++){
      const validation=validateQuestion(batch[i]);if(validation.error){errors.push({index:i+1,error:validation.error});continue;}
      const q=validation.data;q.id=q.id||makeId();const normalizedStem=normalizeText(q.stem);
      if(ids.has(q.id)||stems.has(normalizedStem)){errors.push({index:i+1,error:'Trùng mã hoặc nội dung trong tệp nhập.'});continue;}
      ids.add(q.id);stems.add(normalizedStem);valid.push({index:i+1,q,normalizedStem});
    }
    const matches=valid.length?await questions.find({$or:[{id:{$in:valid.map(x=>x.q.id)}},{normalizedStem:{$in:valid.map(x=>x.normalizedStem)}}]},{projection:{id:1,normalizedStem:1}}).toArray():[];
    const existingIds=new Set(matches.map(x=>x.id)),existingStems=new Set(matches.map(x=>x.normalizedStem));
    for(const item of valid){
      if(existingIds.has(item.q.id)||existingStems.has(item.normalizedStem)){errors.push({index:item.index,error:'Câu hỏi đã tồn tại trong ngân hàng.'});continue;}
      const now=new Date();records.push({...item.q,normalizedStem:item.normalizedStem,createdAt:now,updatedAt:now,createdBy:String(req.adminId)});
    }
    if(records.length)await questions.insertMany(records,{ordered:false});
    res.status(201).json({inserted:records.length,rejected:errors.length,errors:errors.slice(0,100)});
  }));
  app.post('/api/admin/questions',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const validation=validateQuestion(req.body);if(validation.error)return res.status(400).json({error:validation.error});
    const q=validation.data;q.id=q.id||makeId();const normalizedStem=normalizeText(q.stem);
    const duplicate=await questions.findOne({$or:[{id:q.id},{normalizedStem}]},{projection:{id:1}});
    if(duplicate)return res.status(409).json({error:'Mã câu hoặc nội dung đã tồn tại.',duplicateId:duplicate.id});
    const now=new Date(),record={...q,normalizedStem,createdAt:now,updatedAt:now,createdBy:String(req.adminId)};
    await questions.insertOne(record);res.status(201).json({question:record});
  }));
  app.put('/api/admin/questions/:id',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const validation=validateQuestion({...req.body,id:req.params.id},{requireId:true});if(validation.error)return res.status(400).json({error:validation.error});
    const q=validation.data,normalizedStem=normalizeText(q.stem);
    const duplicate=await questions.findOne({normalizedStem,id:{$ne:q.id}},{projection:{id:1}});
    if(duplicate)return res.status(409).json({error:'Nội dung trùng với câu hỏi khác.',duplicateId:duplicate.id});
    const changed=await questions.updateOne({id:q.id},{$set:{...q,normalizedStem,updatedAt:new Date(),updatedBy:String(req.adminId)}});
    if(!changed.matchedCount)return res.status(404).json({error:'Không tìm thấy câu hỏi.'});
    res.json({question:await questions.findOne({id:q.id})});
  }));
  app.post('/api/admin/questions/bulk-review',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const ids=Array.isArray(req.body.ids)?[...new Set(req.body.ids.map(String))].slice(0,1000):[],status=String(req.body.reviewStatus||'');
    if(!ids.length)return res.status(400).json({error:'Chọn ít nhất một câu hỏi.'});
    if(!['approved','needs-edit','retired','pending-review'].includes(status))return res.status(400).json({error:'Trạng thái kiểm duyệt không hợp lệ.'});
    const result=await questions.updateMany({id:{$in:ids}},{$set:{reviewStatus:status,reviewedBy:String(req.adminId),reviewedAt:new Date(),updatedAt:new Date()}});
    res.json({matched:result.matchedCount,modified:result.modifiedCount,reviewStatus:status});
  }));
  app.delete('/api/admin/questions/:id',authenticate,requireAdmin,asyncRoute(async(req,res)=>{
    const result=await questions.updateOne({id:req.params.id},{$set:{reviewStatus:'retired',retiredAt:new Date(),updatedAt:new Date(),updatedBy:String(req.adminId)}});
    if(!result.matchedCount)return res.status(404).json({error:'Không tìm thấy câu hỏi.'});res.json({retired:true});
  }));

  app.post('/api/exams',authenticate,asyncRoute(async(req,res)=>{
    const examLevel=Number(req.body.examLevel);
    if(!Number.isInteger(examLevel)||examLevel<1||examLevel>10)return res.status(400).json({error:'Level đề thi phải từ 1 đến 10.'});
    let chapterIds=Array.isArray(req.body.chapters)?[...new Set(req.body.chapters.map(Number))]:[1,2,3,4,5,6,7];
    if(!chapterIds.length||chapterIds.some(x=>!Number.isInteger(x)||x<1||x>7))return res.status(400).json({error:'Phạm vi chương phải từ 1 đến 7.'});
    chapterIds.sort((a,b)=>a-b);
    const available=await questions.countDocuments({chapterId:{$in:chapterIds},reviewStatus:'approved'});
    if(available<TOTAL)return res.status(409).json({error:'Phạm vi hiện có '+available+' câu đã được Admin duyệt; cần tối thiểu 40 câu.',availableCount:available,requiredCount:TOTAL});
    const recent=await exams.find({userId:req.userId,status:'submitted'},{projection:{questionIds:1}}).sort({submittedAt:-1}).limit(3).toArray();
    const recentIds=recent.flatMap(x=>x.questionIds||[]);
    const bank=await questions.find({chapterId:{$in:chapterIds},reviewStatus:'approved'}).toArray();
    const selection=buildExamQuestions(bank,examLevel,chapterIds,recentIds);
    if(selection.error)return res.status(409).json(selection);
    const picked=selection.questions.map(q=>{
      const order=shuffle([0,1,2,3]);
      return {questionId:q.id,chapterId:q.chapterId,topic:q.topic,level:q.level,stem:q.stem,
        options:order.map(i=>q.options[i]),correctOptionIndex:order.indexOf(q.correctIndex),
        explanation:q.explanation,sourceReference:q.sourceReference};
    });
    const now=new Date(),document={
      userId:req.userId,examLevel,chapterScope:chapterIds,totalQuestions:TOTAL,durationSeconds:DURATION_MS/1000,
      questions:picked,questionIds:picked.map(q=>q.questionId),levelDistribution:selection.bandCounts,
      answers:{},flagged:[],status:'in-progress',startedAt:now,deadlineAt:new Date(now.getTime()+DURATION_MS),createdAt:now
    };
    const inserted=await exams.insertOne(document);document._id=inserted.insertedId;
    res.status(201).json({exam:publicExam(document)});
  }));
  async function finalizeExam(exam) {
    if(exam.status==='submitted')return exam;
    const answers=exam.answers||{};
    const detail=exam.questions.map(q=>{
      const selected=Number.isInteger(answers[q.questionId])?answers[q.questionId]:null;
      return {...q,selectedOptionIndex:selected,isCorrect:selected===q.correctOptionIndex};
    });
    const correctCount=detail.filter(q=>q.isCorrect).length;
    const incorrectCount=detail.filter(q=>q.selectedOptionIndex!==null&&!q.isCorrect).length;
    const unansweredCount=detail.filter(q=>q.selectedOptionIndex===null).length;
    const score=Math.round(correctCount/TOTAL*1000)/100;
    const now=new Date(),usedSeconds=Math.min(DURATION_MS/1000,Math.max(0,Math.floor((now-exam.startedAt)/1000)));
    const result={
      score,correctCount,incorrectCount,unansweredCount,accuracy:Math.round(correctCount/TOTAL*100),
      usedSeconds,examLevel:exam.examLevel,analysis:analyzeResult(detail),
      questions:detail.map((q,i)=>({questionNumber:i+1,questionId:q.questionId,chapterId:q.chapterId,topic:q.topic,
        level:q.level,stem:q.stem,options:q.options,selectedOptionIndex:q.selectedOptionIndex,
        correctOptionIndex:q.correctOptionIndex,isCorrect:q.isCorrect,explanation:q.explanation,sourceReference:q.sourceReference}))
    };
    await exams.updateOne({_id:exam._id,status:'in-progress'},{$set:{status:'submitted',submittedAt:now,result}});
    return await exams.findOne({_id:exam._id});
  }
  app.get('/api/exams/history',authenticate,asyncRoute(async(req,res)=>{
    const items=await exams.find({userId:req.userId,status:'submitted'},{projection:{examLevel:1,totalQuestions:1,startedAt:1,submittedAt:1,result:1}}).sort({submittedAt:-1}).limit(30).toArray();
    res.json({items:items.map(x=>({id:String(x._id),examLevel:x.examLevel,startedAt:x.startedAt,submittedAt:x.submittedAt,score:x.result&&x.result.score,correctCount:x.result&&x.result.correctCount,accuracy:x.result&&x.result.accuracy,usedSeconds:x.result&&x.result.usedSeconds}))});
  }));
  app.get('/api/exams/:id',authenticate,asyncRoute(async(req,res)=>{
    if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.status(400).json({error:'Mã đề thi không hợp lệ.'});
    let exam=await exams.findOne({_id:new ObjectId(req.params.id),userId:req.userId});
    if(!exam)return res.status(404).json({error:'Không tìm thấy bài thi.'});
    if(exam.status==='in-progress'&&Date.now()>=exam.deadlineAt.getTime())exam=await finalizeExam(exam);
    if(exam.status==='submitted')return res.json({submitted:true,result:exam.result});
    res.json({exam:publicExam(exam)});
  }));
  app.put('/api/exams/:id/answers',authenticate,asyncRoute(async(req,res)=>{
    if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.status(400).json({error:'Mã đề thi không hợp lệ.'});
    const exam=await exams.findOne({_id:new ObjectId(req.params.id),userId:req.userId});
    if(!exam)return res.status(404).json({error:'Không tìm thấy bài thi.'});
    if(exam.status!=='in-progress')return res.status(409).json({error:'Bài thi đã nộp.'});
    if(Date.now()>=exam.deadlineAt.getTime()){const done=await finalizeExam(exam);return res.status(410).json({error:'Đã hết giờ; bài thi tự động nộp.',result:done.result});}
    const input=req.body.answers;if(!input||typeof input!=='object'||Array.isArray(input))return res.status(400).json({error:'Dữ liệu đáp án không hợp lệ.'});
    const allowed=new Set(exam.questionIds),answers={};
    for(const [id,value] of Object.entries(input)){const n=Number(value);if(allowed.has(id)&&Number.isInteger(n)&&n>=0&&n<=3)answers[id]=n;}
    const flagged=Array.isArray(req.body.flagged)?[...new Set(req.body.flagged.map(String))].filter(id=>allowed.has(id)):exam.flagged;
    const saved=await exams.updateOne({_id:exam._id,userId:req.userId,status:'in-progress',deadlineAt:{$gt:new Date()}},{$set:{answers,flagged,updatedAt:new Date()}});
    if(!saved.matchedCount){const done=await finalizeExam(exam);return res.status(410).json({error:'Đã hết giờ; bài thi tự động nộp.',result:done.result});}
    res.json({saved:true,answeredCount:Object.keys(answers).length,remainingSeconds:Math.max(0,Math.floor((exam.deadlineAt-Date.now())/1000))});
  }));
  app.post('/api/exams/:id/submit',authenticate,asyncRoute(async(req,res)=>{
    if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.status(400).json({error:'Mã đề thi không hợp lệ.'});
    let exam=await exams.findOne({_id:new ObjectId(req.params.id),userId:req.userId});
    if(!exam)return res.status(404).json({error:'Không tìm thấy bài thi.'});
    if(exam.status==='submitted')return res.json({result:exam.result,alreadySubmitted:true});
    if(req.body.answers&&Date.now()<exam.deadlineAt.getTime()){
      const allowed=new Set(exam.questionIds),answers={...(exam.answers||{})};
      for(const [id,value] of Object.entries(req.body.answers)){const n=Number(value);if(allowed.has(id)&&Number.isInteger(n)&&n>=0&&n<=3)answers[id]=n;}
      const saved=await exams.updateOne({_id:exam._id,status:'in-progress',deadlineAt:{$gt:new Date()}},{$set:{answers,updatedAt:new Date()}});
      if(saved.matchedCount)exam.answers=answers;
    }
    exam=await finalizeExam(exam);res.json({result:exam.result});
  }));

  return {questions,exams,createIndexes,seedQuestionBank};
}
module.exports={attachPlatformRoutes,buildExamQuestions,analyzeResult,allocateByChapter};
