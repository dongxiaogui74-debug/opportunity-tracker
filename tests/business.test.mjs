import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'opportunity-tests-'))
after(()=>rmSync(dir,{recursive:true,force:true}))
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--ignoreConfig','--target','es2023','--module','esnext','--moduleResolution','bundler','--skipLibCheck','--outDir',dir,'src/types/opportunity.ts','src/lib/opportunityRules.ts','src/lib/opportunityStorage.ts','src/hooks/useLocalToday.ts'])
writeFileSync(join(dir,'package.json'),'{"type":"module"}')
for(const name of ['lib/opportunityRules.js','lib/opportunityStorage.js']){const p=join(dir,name);writeFileSync(p,readFileSync(p,'utf8').replaceAll("'../types/opportunity'","'../types/opportunity.js'").replaceAll("'./opportunityRules'","'./opportunityRules.js'"))}
const {emptyDraft}=await import(pathToFileURL(join(dir,'types/opportunity.js')))
const {validate,upsert,remove,select,statistics,localToday,overdueDays,overdueCount}=await import(pathToFileURL(join(dir,'lib/opportunityRules.js')))
const {load,persist,KEY}=await import(pathToFileURL(join(dir,'lib/opportunityStorage.js')))
const draft={...emptyDraft,companyName:'  虚构星海科技  ',opportunityName:'虚构采购项目'}
const time='2026-01-01T00:00:00.000Z'
const create=(d=draft,id='a')=>upsert([],d,undefined,time,id)
function memory(){const data=new Map();return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}}
// Execute the actual compiled hook effect with a controlled clock and scheduler.
writeFileSync(join(dir,'react-test-double.js'), `export const state = { effects: [], values: [] };
export function useState(initial) { return [typeof initial === 'function' ? initial() : initial, value => state.values.push(value)] }
export function useEffect(effect) { state.effects.push(effect) }`)
const hookPath=join(dir,'hooks/useLocalToday.js')
writeFileSync(hookPath,readFileSync(hookPath,'utf8').replace("'react'","'../react-test-double.js'").replace("'../lib/opportunityRules'","'../lib/opportunityRules.js'"))
const {useLocalToday:runHook}=await import(pathToFileURL(hookPath))
const {state:hookState}=await import(pathToFileURL(join(dir,'react-test-double.js')))
function clockHarness(run) {
 const NativeDate=globalThis.Date
 const originals={Date:globalThis.Date,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout,window:globalThis.window,document:globalThis.document}
 let now=new NativeDate(2026,0,1,23,59,59,999).getTime();let reads=0;let nextRead
 const timers=new Map();let id=0
 globalThis.Date=class extends NativeDate { constructor(...args){if(args.length)super(...args);else{super(now);reads++;if(nextRead!==undefined){now=nextRead;nextRead=undefined}}} }
 globalThis.setTimeout=(callback,delay)=>{timers.set(++id,{callback,delay});return id}
 globalThis.clearTimeout=key=>timers.delete(key)
 globalThis.window=new EventTarget();globalThis.document=new EventTarget()
 hookState.effects.length=0;hookState.values.length=0
 let cleanup
 try {runHook();cleanup=hookState.effects[0]();run({timers,values:hookState.values,setNow:value=>{now=value},advanceAfterRead:value=>{nextRead=value},reads:()=>reads,fire:()=>{const [key,timer]=timers.entries().next().value;timers.delete(key);timer.callback()},NativeDate,cleanup:()=>{cleanup();cleanup=undefined}})}
 finally {cleanup?.();Object.assign(globalThis,originals)}
}
test('新增：仅两个名称必填，可空字段保留，名称去空格，允许重复',()=>{const a=create();assert.equal(a[0].companyName,'虚构星海科技');assert.equal(a[0].followUpDate,'');assert.equal(upsert(a,draft,undefined,time,'b').length,2);assert.deepEqual(validate({...draft,companyName:' '}),{companyName:'请填写此项'})})
test('字段边界、状态与日历日期校验',()=>{assert.ok(validate({...draft,companyName:'名'.repeat(101)}).companyName);assert.ok(validate({...draft,contactName:'名'.repeat(51)}).contactName);assert.ok(validate({...draft,notes:'字'.repeat(2001)}).notes);assert.ok(validate({...draft,followUpDate:'2025-02-29'}).followUpDate);assert.deepEqual(validate({...draft,followUpDate:'2024-02-29'}),{});assert.ok(validate({...draft,status:'invalid'}).status)})
test('编辑全部业务字段，保留 ID/创建时间，三状态往返',()=>{let items=create();for(const status of ['in_progress','completed','pending']){items=upsert(items,{...draft,status,companyName:'虚构新企业',opportunityName:'新项目',contactName:'虚构联系人',contactInfo:'虚构联系方式',notes:'备注',followUpDate:'2020-01-01'},'a','2026-02-01T00:00:00.000Z');assert.equal(items[0].status,status);assert.equal(items[0].id,'a');assert.equal(items[0].createdAt,time);assert.equal(items[0].updatedAt,'2026-02-01T00:00:00.000Z')}assert.throws(()=>upsert(items,draft,'missing'));assert.equal(items[0].contactName,'虚构联系人')})
test('删除仅目标记录，不修改原数组',()=>{const original=[...create(),...create(draft,'b')];assert.deepEqual(remove(original,'a').map(x=>x.id),['b']);assert.equal(original.length,2)})
test('组合搜索、大小写、空格、状态过滤与全量统计',()=>{const items=[...create({...draft,companyName:'Fiction ACME'},'a'),...create({...draft,status:'in_progress'},'b'),...create({...draft,status:'completed'},'c')];assert.equal(select(items,' acme ','pending').length,1);assert.equal(select(items,'虚构采购','completed').length,1);assert.equal(select(items,'unknown','all').length,0);assert.deepEqual(statistics(items),[3,1,1]);select(items,'acme','all');assert.deepEqual(statistics(items),[3,1,1])})
test('日期升序、空日期最后、同日期稳定排序',()=>{const items=[...create(draft,'z'),...create({...draft,followUpDate:'2020-01-01'},'b'),...create({...draft,followUpDate:'2020-01-01'},'a')];assert.deepEqual(select(items,'','all').map(x=>x.id),['a','b','z'])})
test('持久化新增、编辑、删除并重新读取',()=>{const s=memory();assert.deepEqual(load(s),[]);let items=create();persist(s,items);assert.deepEqual(load(s),items);items=upsert(items,{...draft,notes:'虚构更新'},'a');persist(s,items);assert.equal(load(s)[0].notes,'虚构更新');persist(s,remove(items,'a'));assert.deepEqual(load(s),[])})
test('损坏、未知版本、非法字段、重复ID整体拒绝且不覆盖原值',()=>{const s=memory();for(const raw of ['{bad',JSON.stringify({version:2,opportunities:[]}),JSON.stringify({version:1,opportunities:[{}]}),JSON.stringify({version:1,opportunities:[...create(),...create()]})]){s.setItem(KEY,raw);assert.throws(()=>load(s));assert.equal(s.getItem(KEY),raw)}})
test('读取权限失败与写入失败明确报错，旧数据保持',()=>{assert.throws(()=>load({getItem(){throw Error()},setItem(){}}),/无法访问/);const s=memory();persist(s,create());const previous=s.getItem(KEY);assert.throws(()=>persist({...s,setItem(){throw Error()}},[]),/保存失败/);assert.equal(s.getItem(KEY),previous)})

test('逾期：未完成的过去日期计入，今天/未来/空日期/完成不计入',()=>{
 for(const status of ['pending','in_progress'])assert.equal(overdueDays({status,followUpDate:'2026-03-01'},'2026-03-02'),1)
 for(const followUpDate of ['','2026-03-02','2026-03-03','invalid'])assert.equal(overdueDays({status:'pending',followUpDate},'2026-03-02'),0)
 assert.equal(overdueDays({status:'completed',followUpDate:'2020-01-01'},'2026-03-02'),0)
})
test('自然日边界：跨月、跨年、闰年、夏令时切换日期',()=>{
 for(const [from,to,days] of [['2025-12-31','2026-01-01',1],['2024-02-28','2024-03-01',2],['2025-02-28','2025-03-01',1],['2026-03-07','2026-03-09',2],['2026-10-31','2026-11-02',2]]) assert.equal(overdueDays({status:'pending',followUpDate:from},to),days)
 assert.equal(overdueDays({status:'pending',followUpDate:'2025-02-29'},'2025-03-01'),0)
 assert.equal(localToday(new Date(2026,0,1,0,1)), '2026-01-01')
 assert.equal(localToday(new Date(2026,11,31,23,59)), '2026-12-31')
})
test('逾期筛选与搜索/状态取交集，取消恢复，统计仍为全量',()=>{
 const items=[...create({...draft,companyName:'Fiction A',followUpDate:'2026-01-01'},'a'),...create({...draft,status:'in_progress',followUpDate:'2026-01-02'},'b'),...create({...draft,status:'completed',followUpDate:'2026-01-01'},'c'),...create(draft,'d')]
 assert.equal(overdueCount(items,'2026-01-03'),2)
 assert.deepEqual(select(items,'fiction','pending',true,'2026-01-03').map(x=>x.id),['a'])
 assert.equal(select(items,'','completed',true,'2026-01-03').length,0)
 assert.equal(select(items,'','all',false,'2026-01-03').length,4)
 assert.equal(overdueCount(items,'2026-01-03'),2)
})
test('新增/编辑日期/完成与重新打开/删除后派生逾期统计正确',()=>{
 const today='2026-01-03';let items=create({...draft,followUpDate:'2026-01-01'})
 assert.equal(overdueCount(items,today),1)
 items=upsert(items,{...draft,followUpDate:today},'a');assert.equal(overdueCount(items,today),0)
 items=upsert(items,{...draft,status:'completed',followUpDate:'2026-01-01'},'a');assert.equal(overdueCount(items,today),0)
 items=upsert(items,{...draft,status:'in_progress',followUpDate:'2026-01-01'},'a');assert.equal(overdueCount(items,today),1)
 assert.equal(overdueCount(remove(items,'a'),today),0)
})
test('V1.0 存储兼容：读取与逾期派生不写入、不迁移、不修改历史字段',()=>{
 const s=memory();const old=create({...draft,followUpDate:'2026-01-01'});const raw=JSON.stringify({version:1,opportunities:old});s.setItem(KEY,raw)
 const loaded=load({...s,setItem(){assert.fail('读取不得写入')}})
 assert.deepEqual(loaded,old);assert.equal(overdueCount(loaded,'2026-01-03'),1);select(loaded,'','all',true,'2026-01-03');assert.equal(s.getItem(KEY),raw)
 persist(s,loaded);assert.equal(JSON.parse(s.getItem(KEY)).version,1);assert.deepEqual(load(s),old)
})

test('实际 hook：跨午夜使用单次快照，1ms 后切换日期并重新安排次日刷新',()=>clockHarness(({timers,values,setNow,advanceAfterRead,reads,fire,NativeDate})=>{
 assert.equal(values.at(-1),'2026-01-01');assert.equal([...timers.values()][0].delay,1)
 const before=reads();advanceAfterRead(new NativeDate(2026,0,2,0,0).getTime())
 window.dispatchEvent(new Event('focus'))
 assert.equal(reads()-before,1);assert.equal(values.at(-1),'2026-01-01');assert.equal([...timers.values()][0].delay,1)
 setNow(new NativeDate(2026,0,2,0,0).getTime());fire()
 assert.equal(values.at(-1),'2026-01-02');assert.equal([...timers.values()][0].delay,86400000);assert.equal(timers.size,1)
}))
test('实际 hook：后台恢复、焦点刷新、日期跨年和卸载清理',()=>clockHarness(({timers,values,setNow,NativeDate,cleanup})=>{
 setNow(new NativeDate(2027,0,1,12).getTime());document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(values.at(-1),'2027-01-01');assert.equal([...timers.values()][0].delay,43200000);assert.equal(timers.size,1)
 window.dispatchEvent(new Event('focus'));assert.equal(timers.size,1)
 cleanup();assert.equal(timers.size,0);const count=values.length
 window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(values.length,count);assert.equal(timers.size,0)
}))
