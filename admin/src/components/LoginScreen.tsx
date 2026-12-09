import { useState } from 'react';
import { Compass } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { COLORS, inputStyle } from '../styles';

export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const data = await apiFetch<{ access_token: string; user?: { role: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.user && data.user.role !== 'admin') {
        setError('Acceso restringido solo a administradores.');
        return;
      }
      localStorage.setItem('admin_token', data.access_token);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.ivory }}>
      <form onSubmit={handleSubmit} style={{ width: 380, backgroundColor: COLORS.white, padding: 32, borderRadius: 16, border: `1px solid ${COLORS.border}`, boxShadow: '0 4px 12px rgba(31, 61, 47, 0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <Compass size={24} color={COLORS.sand} />
          <span style={{ fontSize: 22, fontWeight: 700, color: COLORS.forestGreen }}>HiddenLima Admin</span>
        </div>
        <input
          type="email"
          placeholder="Correo de administrador"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={inputStyle}
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={inputStyle}
        />
        {error && <p style={{ color: COLORS.error, fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button type="submit" style={{ width: '100%', padding: 12, borderRadius: 10, border: 'none', backgroundColor: COLORS.forestGreen, color: COLORS.white, fontWeight: 600, cursor: 'pointer' }}>
          Ingresar
        </button>
      </form>
    </div>
  );
}
