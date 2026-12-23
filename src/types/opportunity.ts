export const statuses = { pending: '待跟进', in_progress: '跟进中', completed: '已完成' } as const
export type Status = keyof typeof statuses
export interface Draft { companyName: string; opportunityName: string; contactName: string; contactInfo: string; followUpDate: string; notes: string; status: Status }
export interface Opportunity extends Draft { id: string; createdAt: string; updatedAt: string }
export const emptyDraft: Draft = { companyName: '', opportunityName: '', contactName: '', contactInfo: '', followUpDate: '', notes: '', status: 'pending' }
