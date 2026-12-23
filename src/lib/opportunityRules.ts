import { statuses, type Draft, type Opportunity } from '../types/opportunity'
export function normalize(d: Draft): Draft { return { companyName: d.companyName.trim(), opportunityName: d.opportunityName.trim(), contactName: d.contactName.trim(), contactInfo: d.contactInfo.trim(), followUpDate: d.followUpDate, notes: d.notes.trim(), status: d.status } }
export function validate(d: Draft): Partial<Record<keyof Draft, string>> {
 const errors: Partial<Record<keyof Draft, string>> = {}
 for (const [key, limit] of Object.entries({companyName:100, opportunityName:100, contactName:50, contactInfo:100, notes:2000})) {
 const k = key as keyof Draft; const value = d[k].trim()
 if ((k === 'companyName' || k === 'opportunityName') && !value) errors[k] = '请填写此项'
 else if (value.length > limit) errors[k] = `最多 ${limit} 个字符`
 }
 if (!(Object.hasOwn(statuses, d.status))) errors.status = '请选择有效状态'
 if (d.followUpDate && (!/^\d{4}-\d{2}-\d{2}$/.test(d.followUpDate) || !Number.isFinite(Date.parse(d.followUpDate)) || new Date(d.followUpDate).toISOString().slice(0,10) !== d.followUpDate)) errors.followUpDate = '请选择有效日期'
 return errors
}
export function select(items: Opportunity[], query: string, status: string, overdueOnly = false, today = localToday()) { const q = query.trim().toLowerCase(); return items.filter(x => (!overdueOnly || overdueDays(x, today) > 0) && (status === 'all' || x.status === status) && (x.companyName.toLowerCase().includes(q) || x.opportunityName.toLowerCase().includes(q))).sort((a,b) => (a.followUpDate || '9999-99-99').localeCompare(b.followUpDate || '9999-99-99') || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)) }
export function statistics(items: Opportunity[]) { return [items.length, items.filter(x=>x.status==='pending').length, items.filter(x=>x.status==='completed').length] }
export function upsert(items: Opportunity[], draft: Draft, id?: string, now = new Date().toISOString(), newId = crypto.randomUUID()): Opportunity[] {
 const d = normalize(draft); if (Object.keys(validate(d)).length) throw new Error('请检查表单内容')
 if (id) { if (!items.some(x=>x.id===id)) throw new Error('商机不存在'); return items.map(x=>x.id===id?{...x,...d,updatedAt:now}:x) }
 return [...items,{...d,id:newId,createdAt:now,updatedAt:now}]
}
export function remove(items: Opportunity[], id: string) { return items.filter(x=>x.id!==id) }

// Read local calendar fields rather than the UTC date of the current instant.
export function localToday(now = new Date()): string {
 return `${now.getFullYear().toString().padStart(4, '0')}-${(now.getMonth()+1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`
}
function calendarDay(value: string): number {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
 const date = new Date(`${value}T00:00:00.000Z`)
 return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value ? date.getTime()/86400000 : NaN
}
export function overdueDays(item: Pick<Opportunity, 'status' | 'followUpDate'>, today = localToday()): number {
 if(item.status === 'completed' || !item.followUpDate) return 0
 const days = calendarDay(today) - calendarDay(item.followUpDate)
 return Number.isFinite(days) && days > 0 ? days : 0
}
export function overdueCount(items: Opportunity[], today = localToday()): number {
 return items.filter(item => overdueDays(item, today) > 0).length
}
