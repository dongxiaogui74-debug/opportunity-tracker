import type { Opportunity } from '../types/opportunity'
import { validate } from './opportunityRules'
export const KEY = 'opportunity-tracker:v1'
export interface StoragePort { getItem(key: string): string | null; setItem(key: string, value: string): void }
function valid(value: unknown): value is Opportunity {
 if (!value || typeof value !== 'object') return false
 const x = value as Record<string, unknown>
 if (!['id','companyName','opportunityName','contactName','contactInfo','followUpDate','notes','status','createdAt','updatedAt'].every(k=>typeof x[k]==='string')) return false
 const item = value as Opportunity
 return !!item.id && [item.createdAt,item.updatedAt].every(t=>Number.isFinite(Date.parse(t)) && new Date(t).toISOString()===t) && !Object.keys(validate(item)).length
}
export function load(storage: StoragePort): Opportunity[] {
 let raw: string | null
 try { raw=storage.getItem(KEY) } catch { throw new Error('无法访问本地存储，已禁用修改。请检查浏览器权限后刷新。') }
 if (raw===null) return []
 try { const data: unknown=JSON.parse(raw); if (!data || typeof data!=='object') throw Error(); const d=data as Record<string,unknown>; if(d.version!==1 || !Array.isArray(d.opportunities) || !d.opportunities.every(valid) || new Set(d.opportunities.map(x=>x.id)).size!==d.opportunities.length) throw Error(); return d.opportunities }
 catch { throw new Error('本地数据损坏或版本不兼容，已保留原数据并阻止写入。请修复或备份后清理浏览器数据，再刷新。') }
}
export function persist(storage: StoragePort, items: Opportunity[]) { try { storage.setItem(KEY,JSON.stringify({version:1,opportunities:items})) } catch { throw new Error('保存失败：本地存储空间不足或访问被拒绝。原数据未更改，请重试。') } }
