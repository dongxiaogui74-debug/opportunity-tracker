import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'opportunity-tests-'))
after(()=>rmSync(dir,{recursive:true,force:true}))
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--ignoreConfig','--target','es2023','--module','esnext','--moduleResolution','bundler','--skipLibCheck','--outDir',dir,'src/types/opportunity.ts','src/lib/opportunityRules.ts','src/lib/opportunityStorage.ts'])
writeFileSync(join(dir,'package.json'),'{"type":"module"}')
for(const name of ['lib/opportunityRules.js','lib/opportunityStorage.js']){const p=join(dir,name);writeFileSync(p,readFileSync(p,'utf8').replaceAll("'../types/opportunity'","'../types/opportunity.js'").replaceAll("'./opportunityRules'","'./opportunityRules.js'"))}
const {emptyDraft}=await import(pathToFileURL(join(dir,'types/opportunity.js')))
const {validate,upsert,remove,select,statistics}=await import(pathToFileURL(join(dir,'lib/opportunityRules.js')))
const {load,persist,KEY}=await import(pathToFileURL(join(dir,'lib/opportunityStorage.js')))
const draft={...emptyDraft,companyName:'  虚构星海科技  ',opportunityName:'虚构采购项目'}
const time='2026-01-01T00:00:00.000Z'
const create=(d=draft,id='a')=>upsert([],d,undefined,time,id)
function memory(){const data=new Map();return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}}
test('新增：仅两个名称必填，可空字段保留，名称去空格，允许重复',()=>{const a=create();assert.equal(a[0].companyName,'虚构星海科技');assert.equal(a[0].followUpDate,'');assert.equal(upsert(a,draft,undefined,time,'b').length,2);assert.deepEqual(validate({...draft,companyName:' '}),{companyName:'请填写此项'})})
test('字段边界、状态与日历日期校验',()=>{assert.ok(validate({...draft,companyName:'名'.repeat(101)}).companyName);assert.ok(validate({...draft,contactName:'名'.repeat(51)}).contactName);assert.ok(validate({...draft,notes:'字'.repeat(2001)}).notes);assert.ok(validate({...draft,followUpDate:'2025-02-29'}).followUpDate);assert.deepEqual(validate({...draft,followUpDate:'2024-02-29'}),{});assert.ok(validate({...draft,status:'invalid'}).status)})
test('编辑全部业务字段，保留 ID/创建时间，三状态往返',()=>{let items=create();for(const status of ['in_progress','completed','pending']){items=upsert(items,{...draft,status,companyName:'虚构新企业',opportunityName:'新项目',contactName:'虚构联系人',contactInfo:'虚构联系方式',notes:'备注',followUpDate:'2020-01-01'},'a','2026-02-01T00:00:00.000Z');assert.equal(items[0].status,status);assert.equal(items[0].id,'a');assert.equal(items[0].createdAt,time);assert.equal(items[0].updatedAt,'2026-02-01T00:00:00.000Z')}assert.throws(()=>upsert(items,draft,'missing'));assert.equal(items[0].contactName,'虚构联系人')})
test('删除仅目标记录，不修改原数组',()=>{const original=[...create(),...create(draft,'b')];assert.deepEqual(remove(original,'a').map(x=>x.id),['b']);assert.equal(original.length,2)})
test('组合搜索、大小写、空格、状态过滤与全量统计',()=>{const items=[...create({...draft,companyName:'Fiction ACME'},'a'),...create({...draft,status:'in_progress'},'b'),...create({...draft,status:'completed'},'c')];assert.equal(select(items,' acme ','pending').length,1);assert.equal(select(items,'虚构采购','completed').length,1);assert.equal(select(items,'unknown','all').length,0);assert.deepEqual(statistics(items),[3,1,1]);select(items,'acme','all');assert.deepEqual(statistics(items),[3,1,1])})
test('日期升序、空日期最后、同日期稳定排序',()=>{const items=[...create(draft,'z'),...create({...draft,followUpDate:'2020-01-01'},'b'),...create({...draft,followUpDate:'2020-01-01'},'a')];assert.deepEqual(select(items,'','all').map(x=>x.id),['a','b','z'])})
test('持久化新增、编辑、删除并重新读取',()=>{const s=memory();assert.deepEqual(load(s),[]);let items=create();persist(s,items);assert.deepEqual(load(s),items);items=upsert(items,{...draft,notes:'虚构更新'},'a');persist(s,items);assert.equal(load(s)[0].notes,'虚构更新');persist(s,remove(items,'a'));assert.deepEqual(load(s),[])})
test('损坏、未知版本、非法字段、重复ID整体拒绝且不覆盖原值',()=>{const s=memory();for(const raw of ['{bad',JSON.stringify({version:2,opportunities:[]}),JSON.stringify({version:1,opportunities:[{}]}),JSON.stringify({version:1,opportunities:[...create(),...create()]})]){s.setItem(KEY,raw);assert.throws(()=>load(s));assert.equal(s.getItem(KEY),raw)}})
test('读取权限失败与写入失败明确报错，旧数据保持',()=>{assert.throws(()=>load({getItem(){throw Error()},setItem(){}}),/无法访问/);const s=memory();persist(s,create());const previous=s.getItem(KEY);assert.throws(()=>persist({...s,setItem(){throw Error()}},[]),/保存失败/);assert.equal(s.getItem(KEY),previous)})
