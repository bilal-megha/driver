import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

export default function LoginScreen({ onLogin }) {
  const [phone,    setPhone]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const handle = async () => {
    if (!phone || !password) { setError('أدخل رقم الهاتف وكلمة المرور'); return }
    setLoading(true); setError('')
    try {
      const { data, error: e } = await supabase.rpc('verify_driver_login', {
        p_phone: phone, p_password: password
      })
      if (e || !data?.length) { setError('رقم الهاتف أو كلمة المرور غير صحيحة'); return }
      const d = data[0]
      onLogin({ id: d.drv_id, name: d.drv_name, phone: d.drv_phone })
    } catch { setError('حدث خطأ، حاول مجدداً')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#1E293B,#334155)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Tajawal',sans-serif", direction: 'rtl', padding: 20 }}>
      <div style={{ background: 'white', borderRadius: 24, padding: 32,
        width: '100%', maxWidth: 360, boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 56, marginBottom: 8 }}>🚚</div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: '#F97316', margin: 0 }}>صفاء</h1>
          <p style={{ fontSize: 13, color: '#64748B', margin: '4px 0 0' }}>تطبيق السائق</p>
        </div>
        {error && (
          <div style={{ background: '#FEE2E2', color: '#DC2626', borderRadius: 10,
            padding: '10px 14px', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
            ❌ {error}
          </div>
        )}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 5 }}>
            رقم الهاتف
          </label>
          <input value={phone} onChange={e => setPhone(e.target.value)}
            style={{ width: '100%', padding: '12px 14px', borderRadius: 12,
              border: '1.5px solid #E2E8F0', fontSize: 14, fontFamily: 'inherit',
              outline: 'none', boxSizing: 'border-box', direction: 'ltr', textAlign: 'right' }}
            placeholder="0XXXXXXXXX" />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 5 }}>
            كلمة المرور
          </label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handle()}
            style={{ width: '100%', padding: '12px 14px', borderRadius: 12,
              border: '1.5px solid #E2E8F0', fontSize: 14, fontFamily: 'inherit',
              outline: 'none', boxSizing: 'border-box' }}
            placeholder="••••••" />
        </div>
        <button onClick={handle} disabled={loading}
          style={{ width: '100%', padding: '13px', fontSize: 15, fontWeight: 900,
            background: loading ? '#94A3B8' : '#F97316', color: 'white',
            border: 'none', borderRadius: 12, cursor: loading ? 'default' : 'pointer',
            fontFamily: 'inherit' }}>
          {loading ? '⏳ جاري الدخول...' : '🚚 دخول'}
        </button>
      </div>
    </div>
  )
}
