import { useRef, useState } from 'react'
import type { Draft } from '../types/opportunity'
import { load, persist } from '../lib/opportunityStorage'
import { upsert, remove } from '../lib/opportunityRules'
export function useOpportunities() {
 const [initial] = useState(()=>{try{return {items:load(window.localStorage),error:''}}catch(e){return {items:[],error:e instanceof Error?e.message:'读取失败'}}})
 const [items,setItems]=useState(initial.items); const current=useRef(items)
 function commit(next: typeof items) { if(initial.error) throw Error(initial.error); persist(window.localStorage,next); current.current=next; setItems(next) }
 return {items, blocked:initial.error, save:(d:Draft,id?:string)=>commit(upsert(current.current,d,id)), erase:(id:string)=>commit(remove(current.current,id))}
}
