import { statistics } from '../lib/opportunityRules'
import type { Opportunity } from '../types/opportunity'
export function Dashboard({items}:{items:Opportunity[]}) {const counts=statistics(items);return <section className="stats" aria-label="商机统计">{['全部商机','待跟进商机','已完成商机'].map((label,i)=><article className={`stat stat-${i}`} key={label}><div><span>{label}</span><strong>{counts[i]}<small>个</small></strong></div><span className="stat-icon" aria-hidden="true">{['▦','◷','✓'][i]}</span></article>)}</section>}
