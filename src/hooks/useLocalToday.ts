import { useEffect, useState } from 'react'
import { localToday } from '../lib/opportunityRules'

export function useLocalToday() {
 const [today, setToday] = useState(localToday)
 useEffect(() => {
  let timer: ReturnType<typeof setTimeout>
  function refresh() {
   clearTimeout(timer)
   const now = new Date()
   setToday(localToday(now))
   const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1)
   timer = setTimeout(refresh, Math.max(1, midnight.getTime()-now.getTime()))
  }
  refresh()
  window.addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', refresh)
  return () => { clearTimeout(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh) }
 }, [])
 return today
}
