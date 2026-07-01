import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

const STATUS = {
  processing: { label: 'قيد المعالجة', color: '#F59E0B', bg: '#FEF3C7', next: null },
  confirmed:  { label: 'مؤكدة',        color: '#3B82F6', bg: '#DBEAFE', next: 'shipped' },
  shipped:    { label: 'في الطريق',    color: '#8B5CF6', bg: '#EDE9FE', next: 'delivered' },
  delivered:  { label: 'تم التسليم',   color: '#10B981', bg: '#D1FAE5', next: null },
  cancelled:  { label: 'ملغاة',        color: '#EF4444', bg: '#FEE2E2', next: null },
}

const NEXT_LABEL = { shipped: '🚚 خرج للتوصيل', delivered: '✅ تم التسليم' }

export default function OrderDetail({ driver, order, onBack }) {
  const [cur,     setCur]     = useState(order)
  const [loading, setLoading] = useState(false)
  const [toast,   setToast]   = useState(null)

  const showToast = (msg, type='success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const items = typeof cur.items==='string' ? JSON.parse(cur.items||'[]') : (cur.items||[])
  const st    = STATUS[cur.status] || STATUS.processing

  const updateStatus = async () => {
    if (!st.next) return
    setLoading(true)
    try {
      const updates = {
        status: st.next,
        ...(st.next==='delivered' ? { delivered_at: new Date().toISOString(), collected: true } : {})
      }
      const { error } = await supabase.from('orders').update(updates).eq('id', cur.id)
      if (error) throw error

      // إشعار للعميل
      if (cur.customer_id) {
        const labels = { shipped: 'في الطريق إليك 🚚', delivered: 'تم التسليم بنجاح ✅' }
        await supabase.from('notifications').insert({
          title: `تحديث طلبيتك #${cur.id}`,
          body: labels[st.next],
          target: 'customer',
          customer_id: cur.customer_id,
          order_id: cur.id,
          is_read: false,
          created_at: new Date().toISOString(),
        }).catch(()=>{})
      }

      setCur(prev => ({ ...prev, ...updates }))
      showToast('✅ تم تحديث حالة الطلبية')
    } catch { showToast('❌ خطأ في التحديث', 'error')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ padding: 16 }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 90, left: '50%', transform: 'translateX(-50%)',
          background: toast.type==='error' ? '#EF4444' : '#10B981', color: 'white',
          padding: '12px 24px', borderRadius: 12, fontWeight: 700, zIndex: 999,
          boxShadow: '0 4px 20px rgba(0,0,0,.2)', whiteSpace: 'nowrap' }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button onClick={onBack}
          style={{ background: '#F1F5F9', border: 'none', borderRadius: 12,
            padding: '8px 14px', cursor: 'pointer', fontWeight: 700, fontSize: 14,
            fontFamily: 'inherit', color: '#1E293B' }}>
          ← رجوع
        </button>
        <h2 style={{ fontSize: 18, fontWeight: 900, color: '#1E293B', margin: 0 }}>
          طلبية #{cur.id}
        </h2>
        <span style={{ marginRight: 'auto', padding: '4px 12px', borderRadius: 20,
          fontSize: 12, fontWeight: 700, background: st.bg, color: st.color }}>
          {st.label}
        </span>
      </div>

      {/* بيانات العميل */}
      <div style={{ background: 'white', borderRadius: 16, padding: 16, marginBottom: 14,
        boxShadow: '0 2px 10px rgba(0,0,0,.06)' }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: '#1E293B', marginBottom: 12 }}>
          👤 بيانات العميل
        </div>
        {[
          { icon: '👤', label: 'الاسم',    value: cur.customer_name },
          { icon: '📞', label: 'الهاتف',   value: cur.customer_phone },
          { icon: '📍', label: 'العنوان',  value: cur.customer_address },
        ].map(r => r.value && (
          <div key={r.label} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>{r.icon}</span>
            <div>
              <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>{r.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#1E293B' }}>{r.value}</div>
            </div>
          </div>
        ))}
        {/* اتصل */}
        {cur.customer_phone && (
          <a href={`tel:${cur.customer_phone}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              background: '#F0FDF4', border: '1.5px solid #BBF7D0', color: '#15803D',
              borderRadius: 12, padding: '10px', fontWeight: 800, fontSize: 14,
              textDecoration: 'none', marginTop: 10 }}>
            📞 اتصل بالعميل
          </a>
        )}
        {/* واتساب */}
        {cur.customer_phone && (
          <a href={`https://wa.me/213${cur.customer_phone.replace(/^0/, '')}`}
            target="_blank" rel="noopener noreferrer"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              background: '#F0FDF4', border: '1.5px solid #BBF7D0', color: '#15803D',
              borderRadius: 12, padding: '10px', fontWeight: 800, fontSize: 14,
              textDecoration: 'none', marginTop: 8 }}>
            💬 واتساب
          </a>
        )}
      </div>

      {/* المنتجات */}
      <div style={{ background: 'white', borderRadius: 16, padding: 16, marginBottom: 14,
        boxShadow: '0 2px 10px rgba(0,0,0,.06)' }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: '#1E293B', marginBottom: 12 }}>
          📦 المنتجات ({items.length})
        </div>
        {items.map((item, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between',
            padding: '10px 0', borderBottom: i<items.length-1 ? '1px solid #F8FAFC' : 'none' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#1E293B' }}>{item.name}</div>
              <div style={{ fontSize: 12, color: '#64748B' }}>× {item.qty || item.quantity}</div>
            </div>
            <div style={{ fontWeight: 800, color: '#F97316', fontSize: 14 }}>
              {((item.price || 0) * (item.qty || item.quantity || 1)).toFixed(0)} دج
            </div>
          </div>
        ))}
      </div>

      {/* ملخص مالي */}
      <div style={{ background: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 16 }}>
        {[
          { label: 'إجمالي الطلبية', value: `${cur.total} دج`, color: 'white' },
          cur.coupon_discount > 0 && { label: 'خصم كوبون', value: `-${cur.coupon_discount} دج`, color: '#34D399' },
          cur.points_used > 0 && { label: 'خصم نقاط', value: `-${cur.points_used} نقطة`, color: '#FCD34D' },
        ].filter(Boolean).map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,.65)' }}>{r.label}</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: r.color }}>{r.value}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px solid rgba(255,255,255,.15)', paddingTop: 10, marginTop: 4,
          display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'rgba(255,255,255,.8)', fontWeight: 700 }}>المبلغ المطلوب</span>
          <span style={{ fontSize: 22, fontWeight: 900, color: '#F97316' }}>{cur.total} دج</span>
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: 'rgba(255,255,255,.5)', textAlign: 'center' }}>
          {cur.pay_mode === 'cash' ? '💵 الدفع نقداً عند الاستلام' : '💳 ' + cur.pay_mode}
        </div>
      </div>

      {/* ملاحظات */}
      {cur.notes && (
        <div style={{ background: '#FEF3C7', borderRadius: 14, padding: 14, marginBottom: 16 }}>
          <div style={{ fontWeight: 800, color: '#92400E', marginBottom: 6 }}>📝 ملاحظات</div>
          <div style={{ fontSize: 13, color: '#92400E' }}>{cur.notes}</div>
        </div>
      )}

      {/* زر تحديث الحالة */}
      {st.next && (
        <button onClick={updateStatus} disabled={loading}
          style={{ width: '100%', padding: '15px', fontSize: 16, fontWeight: 900,
            background: loading ? '#94A3B8' : st.next==='delivered' ? '#10B981' : '#8B5CF6',
            color: 'white', border: 'none', borderRadius: 16,
            cursor: loading ? 'default' : 'pointer', fontFamily: 'inherit',
            boxShadow: '0 4px 16px rgba(0,0,0,.15)' }}>
          {loading ? '⏳ جاري التحديث...' : NEXT_LABEL[st.next]}
        </button>
      )}
    </div>
  )
}
