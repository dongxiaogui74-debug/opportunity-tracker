import { useState } from 'react'
import { emptyDraft, statuses, type Draft, type Opportunity } from '../types/opportunity'
import { validate } from '../lib/opportunityRules'
import { Modal } from './Modal'
export function OpportunityForm({item,onSave,onClose}:{item?:Opportunity;onSave:(d:Draft,id?:string)=>void;onClose:()=>void}) {
 const [draft,setDraft]=useState<Draft>(item??emptyDraft); const [errors,setErrors]=useState<ReturnType<typeof validate>>({}); const [error,setError]=useState(''); const [busy,setBusy]=useState(false)
 function close(){if(JSON.stringify(draft)===JSON.stringify(item??emptyDraft)||window.confirm('有未保存的修改，确定放弃吗？'))onClose()}
 const fields=[['companyName','企业名称',100],['opportunityName','商机名称',100],['contactName','联系人',50],['contactInfo','联系方式',100],['followUpDate','跟进日期',0]] as const
 return <Modal title={item?'编辑商机':'新增商机'} onClose={close}><form noValidate onSubmit={e=>{e.preventDefault();if(busy)return;const next=validate(draft);setErrors(next);if(Object.keys(next).length)return;setBusy(true);try{onSave(draft,item?.id);onClose()}catch(e){setError(e instanceof Error?e.message:'保存失败');setBusy(false)}}}>
 <div className="form-grid">{fields.map(([key,label,limit])=><label key={key}>{label}{(key==='companyName'||key==='opportunityName')?<span className="required"> *</span>:<span className="optional"> · 选填</span>}<input autoFocus={key==='companyName'} type={key==='followUpDate'?'date':'text'} value={draft[key]} maxLength={limit||undefined} aria-invalid={!!errors[key]} aria-describedby={errors[key]?`${key}-error`:undefined} onChange={e=>setDraft({...draft,[key]:e.target.value})}/>{errors[key]&&<small className="field-error" id={`${key}-error`}>{errors[key]}</small>}</label>)}
 <label>跟进状态<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as Draft['status']})}>{Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
 <label className="full">备注<span className="optional"> · 选填</span><textarea rows={4} maxLength={2000} value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})}/>{errors.notes&&<small className="field-error">{errors.notes}</small>}</label></div>
 {error&&<p className="error" role="alert">{error}</p>}<footer className="modal-footer"><button type="button" onClick={close}>取消</button><button className="primary" disabled={busy} type="submit">{busy?'保存中…':'保存商机'}</button></footer></form></Modal>
}
