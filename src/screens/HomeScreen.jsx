import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

const STATUS = {
  processing: { label: 'قيد المعالجة', color: '#F59E0B', bg: '#FEF3C7' },
  confirmed:  { label: 'مؤكدة',        color: '#3B82F6', bg: '#DBEAFE' },
  shipped:    { label: 'في الطريق',    color: '#8B5CF6', bg: '#EDE9FE' },
  delivered:  { label: 'تم التسليم',   color: '#10B981', bg: '#D1FAE5' },
  cancelled:  { label: 'ملغاة',        color: '#EF4444', bg: '#FEE2E2' },
}

export default function HomeScreen({ driver, onNavigate, onOpenOrder }) {
  const [orders,  setOrders]  = useState([])
  const [loading, setLoading] = useState(true)
  const [toast,   setToast]   = useState(null)

  const showToast = (msg, type='success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase.from('orders')
        .select('*').eq('driver_id', driver.id)
        .not('status', 'eq', 'cancelled')
        .order('id', { ascending: false }).limit(50)
      setOrders(data || [])
    } finally { setLoading(false) }
  }

  useEffect(() => {
    load()
    // Realtime — طلبيات جديدة
    const ch = supabase.channel('driver-orders-home')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders',
        filter: `driver_id=eq.${driver.id}` }, () => load())
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [driver.id])

  const today     = new Date().toDateString()
  const todayOrds = orders.filter(o => new Date(o.created_at).toDateString() === today)
  const pending   = orders.filter(o => ['confirmed','shipped'].includes(o.status))
  const delivered = orders.filter(o => o.status === 'delivered')
  const todayCash = todayOrds.filter(o => o.status==='delivered').reduce((s,o) => s+(parseFloat(o.total)||0), 0)

  const updateStatus = async (order, newStatus) => {
    try {
      await supabase.from('orders').update({
        status: newStatus,
        ...(newStatus === 'delivered' ? { delivered_at: new Date().toISOString(), collected: true } : {})
      }).eq('id', order.id)

      // إشعار للعميل
      if (order.customer_id) {
        const labels = { shipped: 'في الطريق إليك 🚚', delivered: 'تم التسليم بنجاح ✅' }
        await supabase.from('notifications').insert({
          title: `تحديث طلبيتك #${order.id}`,
          body:  labels[newStatus] || newStatus,
          target: 'customer',
          customer_id: order.customer_id,
          order_id: order.id,
          is_read: false,
          created_at: new Date().toISOString(),
        }).catch(() => {})
      }
      showToast('✅ تم تحديث الحالة')
      await load()
    } catch { showToast('❌ خطأ في التحديث', 'error') }
  }

  return (
    <div style={{ padding: 16 }}>
      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 90, left: '50%', transform: 'translateX(-50%)',
          background: toast.type==='error' ? '#EF4444' : '#10B981', color: 'white',
          padding: '12px 24px', borderRadius: 12, fontWeight: 700, zIndex: 999,
          boxShadow: '0 4px 20px rgba(0,0,0,.2)', whiteSpace: 'nowrap' }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>مرحباً،</div>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#1E293B' }}>🚚 {driver.name}</div>
        </div>
        <div style={{ fontSize: 12, color: '#64748B' }}>
          {new Date().toLocaleDateString('ar-DZ', { weekday:'long', day:'numeric', month:'short' })}
        </div>
      </div>

      {/* إحصائيات */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'طلبيات اليوم',   value: todayOrds.length,       icon: '📦', bg: '#EFF6FF', color: '#1D4ED8' },
          { label: 'قيد التسليم',    value: pending.length,          icon: '🚚', bg: '#FEF3C7', color: '#92400E' },
          { label: 'تم التسليم',     value: delivered.length,        icon: '✅', bg: '#F0FDF4', color: '#15803D' },
          { label: 'تحصيل اليوم',    value: `${todayCash.toFixed(0)} دج`, icon: '💰', bg: '#FFF7ED', color: '#C2410C' },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 16, padding: '16px',
            boxShadow: '0 2px 10px rgba(0,0,0,.06)' }}>
            <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* الطلبيات النشطة */}
      <div style={{ fontWeight: 900, fontSize: 16, color: '#1E293B', marginBottom: 12 }}>
        📋 طلبيات نشطة ({pending.length})
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>⏳ جاري التحميل...</div>
      ) : pending.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748B' }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>✅</div>
          <div style={{ fontWeight: 700 }}>لا توجد طلبيات نشطة</div>
        </div>
      ) : (
        pending.map(o => {
          const st = STATUS[o.status] || STATUS.processing
          const items = typeof o.items==='string' ? JSON.parse(o.items||'[]') : (o.items||[])
          return (
            <div key={o.id} style={{ background: 'white', borderRadius: 16, padding: 16,
              marginBottom: 12, boxShadow: '0 2px 12px rgba(0,0,0,.07)',
              border: '1px solid #F1F5F9', cursor: 'pointer' }}
              onClick={() => onOpenOrder(o)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#1E293B' }}>
                  طلبية #{o.id}
                </div>
                <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12,
                  fontWeight: 700, background: st.bg, color: st.color }}>
                  {st.label}
                </span>
              </div>
              <div style={{ fontSize: 13, color: '#64748B', marginBottom: 4 }}>
                👤 {o.customer_name} | 📞 {o.customer_phone}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 10 }}>
                📍 {o.customer_address}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 900, color: '#F97316', fontSize: 16 }}>
                  {o.total} دج
                </span>
                <div style={{ display: 'flex', gap: 8 }} onClick={e => e.stopPropagation()}>
                  {o.status === 'confirmed' && (
                    <button onClick={() => updateStatus(o, 'shipped')}
                      style={{ background: '#8B5CF6', color: 'white', border: 'none',
                        borderRadius: 10, padding: '8px 14px', fontWeight: 800,
                        fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
                      🚚 خرج للتوصيل
                    </button>
                  )}
                  {o.status === 'shipped' && (
                    <button onClick={() => updateStatus(o, 'delivered')}
                      style={{ background: '#10B981', color: 'white', border: 'none',
                        borderRadius: 10, padding: '8px 14px', fontWeight: 800,
                        fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
                      ✅ تم التسليم
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })
      )}

      {/* زر عرض كل الطلبيات */}
      <button onClick={() => onNavigate('orders')}
        style={{ width: '100%', padding: '13px', background: '#1E293B', color: 'white',
          border: 'none', borderRadius: 14, fontWeight: 800, fontSize: 14,
          cursor: 'pointer', fontFamily: 'inherit', marginTop: 8 }}>
        عرض كل الطلبيات 📦
      </button>
    </div>
  )
}
