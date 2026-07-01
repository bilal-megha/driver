import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

const STATUS = {
  processing: { label: 'قيد المعالجة', color: '#F59E0B', bg: '#FEF3C7' },
  confirmed:  { label: 'مؤكدة',        color: '#3B82F6', bg: '#DBEAFE' },
  shipped:    { label: 'في الطريق',    color: '#8B5CF6', bg: '#EDE9FE' },
  delivered:  { label: 'تم التسليم',   color: '#10B981', bg: '#D1FAE5' },
  cancelled:  { label: 'ملغاة',        color: '#EF4444', bg: '#FEE2E2' },
}

export default function OrdersScreen({ driver, onOpenOrder }) {
  const [orders,  setOrders]  = useState([])
  const [loading, setLoading] = useState(true)
  const [filter,  setFilter]  = useState('all')

  useEffect(() => {
    supabase.from('orders').select('*').eq('driver_id', driver.id)
      .order('id', { ascending: false }).limit(100)
      .then(({ data }) => { setOrders(data||[]); setLoading(false) })
  }, [driver.id])

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter)

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontWeight: 900, fontSize: 18, color: '#1E293B', marginBottom: 16 }}>
        📦 طلبياتي
      </div>

      {/* فلترة */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 16, paddingBottom: 4 }}>
        {[
          { key: 'all',       label: 'الكل' },
          { key: 'confirmed', label: '🔵 مؤكدة' },
          { key: 'shipped',   label: '🟣 في الطريق' },
          { key: 'delivered', label: '🟢 مُسلَّمة' },
          { key: 'cancelled', label: '🔴 ملغاة' },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ flexShrink: 0, padding: '7px 14px', borderRadius: 20, border: '2px solid',
              fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
              background: filter===f.key ? '#F97316' : 'white',
              borderColor: filter===f.key ? '#F97316' : '#E2E8F0',
              color: filter===f.key ? 'white' : '#64748B' }}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>⏳ جاري التحميل...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>
          <div style={{ fontSize: 48 }}>📭</div>
          <div style={{ fontWeight: 700, marginTop: 8 }}>لا توجد طلبيات</div>
        </div>
      ) : (
        filtered.map(o => {
          const st = STATUS[o.status] || STATUS.processing
          return (
            <div key={o.id} onClick={() => onOpenOrder(o)}
              style={{ background: 'white', borderRadius: 16, padding: 14,
                marginBottom: 10, boxShadow: '0 2px 10px rgba(0,0,0,.06)',
                border: '1px solid #F1F5F9', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontWeight: 800, color: '#1E293B' }}>طلبية #{o.id}</div>
                <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11,
                  fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
              </div>
              <div style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>
                👤 {o.customer_name}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#94A3B8' }}>
                  {new Date(o.created_at).toLocaleDateString('ar-DZ')}
                </span>
                <span style={{ fontWeight: 900, color: '#F97316' }}>{o.total} دج</span>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
