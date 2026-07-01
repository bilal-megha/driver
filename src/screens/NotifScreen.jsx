import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

export default function NotifScreen({ driver, onMarkRead }) {
  const [notifs,  setNotifs]  = useState([])
  const [loading, setLoading] = useState(true)
  const [readIds, setReadIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('safaa_driver_read') || '[]') } catch { return [] }
  })

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase.from('notifications')
        .select('*').eq('target', 'driver')
        .or(`driver_id.is.null,driver_id.eq.${driver.id}`)
        .order('id', { ascending: false }).limit(50)
      if (data) {
        setNotifs(data)
        const dbRead = data.filter(n=>n.is_read).map(n=>String(n.id))
        setReadIds(prev => {
          const merged = [...new Set([...prev,...dbRead])]
          localStorage.setItem('safaa_driver_read', JSON.stringify(merged))
          return merged
        })
      }
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [driver.id])

  const markAll = async () => {
    const ids = notifs.map(n=>String(n.id))
    setReadIds(ids)
    localStorage.setItem('safaa_driver_read', JSON.stringify(ids))
    if (notifs.length>0) {
      await supabase.from('notifications').update({ is_read: true })
        .in('id', notifs.map(n=>n.id)).catch(()=>{})
    }
    onMarkRead()
  }

  const markOne = async (id) => {
    const newIds = [...new Set([...readIds, String(id)])]
    setReadIds(newIds)
    localStorage.setItem('safaa_driver_read', JSON.stringify(newIds))
    await supabase.from('notifications').update({ is_read: true }).eq('id', id).catch(()=>{})
  }

  const unread = notifs.filter(n => !readIds.includes(String(n.id))).length

  const timeAgo = (d) => {
    if (!d) return ''
    try {
      const diff = (Date.now()-new Date(d).getTime())/1000
      if (diff<60)    return 'الآن'
      if (diff<3600)  return `${Math.floor(diff/60)} دقيقة`
      if (diff<86400) return `${Math.floor(diff/3600)} ساعة`
      return `${Math.floor(diff/86400)} يوم`
    } catch { return '' }
  }

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 900, color: '#1E293B', margin: 0 }}>
          🔔 الإشعارات {unread>0 && `(${unread})`}
        </h2>
        {unread>0 && (
          <button onClick={markAll}
            style={{ background: '#DBEAFE', color: '#1D4ED8', border: 'none',
              borderRadius: 20, padding: '6px 14px', fontWeight: 700,
              fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
            قراءة الكل
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>⏳ جاري التحميل...</div>
      ) : notifs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#64748B' }}>
          <div style={{ fontSize: 48 }}>🔕</div>
          <div style={{ fontWeight: 700, marginTop: 8 }}>لا توجد إشعارات</div>
        </div>
      ) : (
        notifs.map(n => {
          const isUnread = !readIds.includes(String(n.id))
          return (
            <div key={n.id} onClick={() => markOne(n.id)}
              style={{ background: isUnread ? '#F0F7FF' : 'white',
                borderRadius: 14, padding: 14, marginBottom: 10,
                boxShadow: '0 2px 8px rgba(0,0,0,.06)',
                border: `1.5px solid ${isUnread ? '#BFDBFE' : '#F1F5F9'}`,
                cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', marginTop: 4, flexShrink: 0,
                background: isUnread ? '#3B82F6' : '#E2E8F0' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: isUnread ? 900 : 700, fontSize: 14, color: '#1E293B', marginBottom: 4 }}>
                  {n.title}
                </div>
                {n.body && <div style={{ fontSize: 12, color: '#64748B', marginBottom: 6 }}>{n.body}</div>}
                <div style={{ fontSize: 11, color: '#94A3B8' }}>{timeAgo(n.created_at)}</div>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
