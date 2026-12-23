import { useLocalToday } from './hooks/useLocalToday'
import { useState } from 'react'
import { statuses, type Opportunity } from './types/opportunity'
import { select } from './lib/opportunityRules'
import { useOpportunities } from './hooks/useOpportunities'
import { Dashboard } from './components/Dashboard'
import { OpportunityList } from './components/OpportunityList'
import { OpportunityForm } from './components/OpportunityForm'
import { Modal } from './components/Modal'
import './App.css'
export default function App(){
 const {items,blocked,save,erase}=useOpportunities();const [query,setQuery]=useState('');const [status,setStatus]=useState('all');const [form,setForm]=useState<Opportunity|'new'|null>(null);const [deleting,setDeleting]=useState<Opportunity|null>(null);const [error,setError]=useState('');const [notice,setNotice]=useState('')
 const today=useLocalToday();const [overdueOnly,setOverdueOnly]=useState(false)
 const visible=select(items,query,status,overdueOnly,today)
 return <><nav className="topbar"><div className="brand"><span className="brand-mark">◈</span>商机助手<span className="version">WORKSPACE</span></div><span className="local-tag"><i/> 本地工作空间</span></nav><main><header className="page-header"><div><div className="eyebrow">OPPORTUNITY MANAGEMENT</div><h1>企业商机跟进助手</h1><p>每一个机会，都值得认真跟进。</p></div><button className="primary" disabled={!!blocked} onClick={()=>{setNotice('');setForm('new')}}>＋ 新增商机</button></header>
 {blocked&&<div className="error blocking" role="alert">{blocked}</div>}<Dashboard items={items} today={today} overdueOnly={overdueOnly} onToggleOverdue={()=>setOverdueOnly(value=>!value)}/><section className="list-panel"><div className="panel-title"><h2>商机列表 <span>{items.length}</span></h2><span className="subtle">集中管理，有序推进</span></div><div className="toolbar"><label className="search"><span aria-hidden="true">⌕</span><input aria-label="搜索企业或商机名称" placeholder="搜索企业名称、商机名称…" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="筛选跟进状态" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">全部状态</option>{Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>{overdueOnly&&<button className="overdue-filter" onClick={()=>setOverdueOnly(false)}>仅逾期 ×</button>}{(query||status!=='all'||overdueOnly)&&<button onClick={()=>{setQuery('');setStatus('all');setOverdueOnly(false)}}>清空筛选</button>}</div>
 {visible.length?<OpportunityList today={today} items={visible} disabled={!!blocked} onEdit={setForm} onDelete={x=>{setError('');setDeleting(x)}}/>:<div className="empty"><div className="empty-icon">▤</div><h3>{blocked?'数据暂不可用':items.length?'没有找到匹配的商机':'从第一个商机开始'}</h3><p>{blocked?'请先处理上方存储提示':items.length?'试试其他关键词，或清空筛选条件':'记录机会，让每一次跟进都有迹可循。'}</p>{!items.length&&!blocked&&<button className="primary" onClick={()=>setForm('new')}>＋ 新增商机</button>}</div>}<footer className="list-footer">共 {visible.length} 条商机<span>数据仅保存在当前浏览器</span></footer></section><div className="notice" role="status">{notice}</div></main>
 {form&&<OpportunityForm item={form==='new'?undefined:form} onClose={()=>setForm(null)} onSave={(d,id)=>{save(d,id);setNotice(id?'商机已更新':'商机已创建')}}/>}
 {deleting&&<Modal title="删除商机" onClose={()=>setDeleting(null)}><div className="delete-body"><div className="delete-symbol">!</div><h3>确定删除这条商机？</h3><p className="delete-name">{deleting.companyName} · {deleting.opportunityName}</p><p>删除后无法恢复。</p>{error&&<p className="error" role="alert">{error}</p>}</div><footer className="modal-footer"><button onClick={()=>setDeleting(null)}>取消</button><button className="danger" onClick={()=>{try{erase(deleting.id);setDeleting(null);setNotice('商机已删除')}catch(e){setError(e instanceof Error?e.message:'删除失败')}}}>确认删除</button></footer></Modal>}</>
}
