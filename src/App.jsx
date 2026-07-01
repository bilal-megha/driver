import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase.js'
import LoginScreen   from './screens/LoginScreen.jsx'
import HomeScreen    from './screens/HomeScreen.jsx'
import OrdersScreen  from './screens/OrdersScreen.jsx'
import OrderDetail   from './screens/OrderDetail.jsx'
import NotifScreen   from './screens/NotifScreen.jsx'

export default function App() {
  const [driver, setDriver] = useState(() => {
    try { return JSON.parse(localStorage.getItem('safaa_driver')) } catch { return null }
  })
  const [screen, setScreen] = useState('home')
  const [selOrder, setSelOrder] = useState(null)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (driver) localStorage.setItem('safaa_driver', JSON.stringify(driver))
  }, [driver])

  // عداد الإشعارات غير المقروءة
  useEffect(() => {
    if (!driver?.id) return
    const loadUnread = async () => {
      const { data } = await supabase.from('notifications')
        .select('id').eq('target', 'driver').eq('is_read', false)
        .or(`driver_id.is.null,driver_id.eq.${driver.id}`)
      setUnread(data?.length || 0)
    }
    loadUnread()
    const ch = supabase.channel('driver-notif-badge')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, p => {
        const n = p.new
        if (n?.target !== 'driver') return
        if (n.driver_id && n.driver_id !== driver.id) return
        setUnread(u => u + 1)
      }).subscribe()
    return () => supabase.removeChannel(ch)
  }, [driver?.id])

  if (!driver) return <LoginScreen onLogin={d => { setDriver(d); setScreen('home') }} />

  const openOrder = (order) => { setSelOrder(order); setScreen('detail') }
  const goBack    = () => { setSelOrder(null); setScreen('orders') }

  return (
    <div style={{ fontFamily:"'Tajawal','Cairo',sans-serif", direction:'rtl',
      maxWidth: 480, margin: '0 auto', minHeight: '100vh',
      background: '#F8FAFC', display: 'flex', flexDirection: 'column' }}>

      {/* المحتوى */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 80 }}>
        {screen === 'home'    && <HomeScreen   driver={driver} onNavigate={setScreen} onOpenOrder={openOrder} />}
        {screen === 'orders'  && <OrdersScreen driver={driver} onOpenOrder={openOrder} />}
        {screen === 'detail'  && <OrderDetail  driver={driver} order={selOrder} onBack={goBack} />}
        {screen === 'notifs'  && <NotifScreen  driver={driver} onMarkRead={() => setUnread(0)} />}
      </div>

      {/* Bottom Nav */}
      <nav style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 480, background: 'white',
        borderTop: '1px solid #E2E8F0', display: 'flex', zIndex: 100,
        boxShadow: '0 -4px 20px rgba(0,0,0,.08)' }}>
        {[
          { id: 'home',   icon: '🏠', label: 'الرئيسية' },
          { id: 'orders', icon: '📦', label: 'الطلبيات' },
          { id: 'notifs', icon: '🔔', label: 'الإشعارات', badge: unread },
        ].map(t => (
          <button key={t.id} onClick={() => { setScreen(t.id); if(t.id==='notifs') setUnread(0) }}
            style={{ flex: 1, padding: '10px 0', background: 'none', border: 'none',
              cursor: 'pointer', fontFamily: 'inherit',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
              color: screen === t.id ? '#F97316' : '#94A3B8',
              position: 'relative' }}>
            <span style={{ fontSize: 22 }}>{t.icon}</span>
            <span style={{ fontSize: 10, fontWeight: 700 }}>{t.label}</span>
            {t.badge > 0 && (
              <span style={{ position: 'absolute', top: 6, right: '50%', marginRight: -20,
                background: '#EF4444', color: 'white', borderRadius: '50%',
                width: 18, height: 18, fontSize: 10, fontWeight: 900,
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {t.badge > 9 ? '9+' : t.badge}
              </span>
            )}
          </button>
        ))}
        {/* تسجيل خروج */}
        <button onClick={() => { localStorage.removeItem('safaa_driver'); setDriver(null) }}
          style={{ flex: 1, padding: '10px 0', background: 'none', border: 'none',
            cursor: 'pointer', fontFamily: 'inherit',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            color: '#94A3B8' }}>
          <span style={{ fontSize: 22 }}>🚪</span>
          <span style={{ fontSize: 10, fontWeight: 700 }}>خروج</span>
        </button>
      </nav>
    </div>
  )
}
