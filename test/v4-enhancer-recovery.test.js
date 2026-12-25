'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const AdmZip=require('adm-zip');
const {enhanceV4IndexHtml}=require('../lib/v4-html-enhancer');
const root=path.resolve(__dirname,'..'),assets=path.join(root,'assets');
const names=fs.readdirSync(assets).filter(x=>/^v4\.zip\.b64\.\d{2}(?:[ab]\d?)?$/.test(x)).sort();
const zip=Buffer.from(names.map(n=>fs.readFileSync(path.join(assets,n),'utf8').trim()).join(''),'base64');
const enhanced=enhanceV4IndexHtml(new AdmZip(zip).readAsText('CNXHKH_UTE_Offline_V4/index.html'));
test('review and analytics modules load before app initialization',()=>{
 const names=['/ute-question-review-round1.js','/learning-quality-layer.js','/learning-insights.js','/cloud-client.js'];let previous=-1;
 for(const name of names){const at=enhanced.indexOf(name);assert.ok(at>previous,name);previous=at;}
 assert.ok(previous<enhanced.indexOf('const BANK=window.CNXH_QUESTION_BANK'));
});
test('statistics view exposes weak topics, chapters and exact Level review actions',()=>{
 assert.match(enhanced,/buildLearningInsights\(BANK,questionStats/);assert.match(enhanced,/data-review-topic/);
 assert.match(enhanced,/data-review-chapter/);assert.match(enhanced,/data-review-level/);assert.match(enhanced,/sampleTargetedQuestions/);
});
test('practice sessions autosave IDs and restore question position, options and answers',()=>{
 assert.match(enhanced,/function savePracticeDraft\(\)/);assert.match(enhanced,/function loadPracticeDraft\(\)/);
 assert.match(enhanced,/questionIds:state\.questions\.map/);assert.match(enhanced,/state\.answers=d\.answers/);assert.match(enhanced,/resume\.id='resumePractice'/);
});
test('exam startup waits for asynchronous server recovery before rendering or restarting timer',()=>{
 assert.match(enhanced,/async function boot\(\)/);assert.match(enhanced,/resumed=await loadExamDraft\(\)/);
 assert.match(enhanced,/if\(resumed&&state\.page==='exam'\)/);
});
