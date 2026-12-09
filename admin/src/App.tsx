import { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Compass, Flag, LayoutDashboard, LogOut, MapPin, ShieldCheck } from 'lucide-react';
import { apiFetch } from './lib/api';

const queryClient = new QueryClient();

interface DashboardStats {
  total_users: number;
  total_places: number;
  pending_places: number;
  total_posts: number;
  total_reviews: number;
  pending_reports: number;
}

interface PlaceItem {
  id: string;
  name: string;
  district: { name: string };
  category: { name: string };
  verification_status: string;
  rating_avg: number;
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<'dashboard' | 'places' | 'reports'>('dashboard');

  const { data: stats } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<DashboardStats>('/admin/dashboard'),
  });

  const { data: placesData } = useQuery({
    queryKey: ['admin-places'],
    queryFn: () => apiFetch<{ items: PlaceItem[] }>('/places?page_size=50'),
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F5F0E6', color: '#252A27', fontFamily: 'Inter, sans-serif' }}>
      <aside style={{ width: 240, backgroundColor: '#183C32', color: '#FFFFFF', padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <Compass size={24} color="#DDA66C" />
            <span style={{ fontSize: 20, fontWeight: 700, fontFamily: 'Georgia, serif' }}>HiddenLima</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button onClick={() => setTab('dashboard')} style={navBtnStyle(tab === 'dashboard')}>
              <LayoutDashboard size={18} /> Dashboard
            </button>
            <button onClick={() => setTab('places')} style={navBtnStyle(tab === 'places')}>
              <MapPin size={18} /> Lugares
            </button>
            <button onClick={() => setTab('reports')} style={navBtnStyle(tab === 'reports')}>
              <Flag size={18} /> Moderación
            </button>
          </nav>
        </div>
        <button onClick={onLogout} style={{ ...navBtnStyle(false), color: '#DDA66C' }}>
          <LogOut size={18} /> Cerrar sesión
        </button>
      </aside>

      <main style={{ flex: 1, padding: 32 }}>
        {tab === 'dashboard' && (
          <div>
            <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 28, marginBottom: 24 }}>Panel de Control</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
              <StatCard label="Usuarios" value={stats?.total_users ?? 0} />
              <StatCard label="Lugares" value={stats?.total_places ?? 0} />
              <StatCard label="Publicaciones" value={stats?.total_posts ?? 0} />
              <StatCard label="Reseñas" value={stats?.total_reviews ?? 0} />
              <StatCard label="Reportes pendientes" value={stats?.pending_reports ?? 0} highlight />
            </div>
          </div>
        )}

        {tab === 'places' && (
          <div>
            <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 28, marginBottom: 24 }}>Catálogo de Lugares</h1>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: '1px solid #E4DDD0', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E4DDD0', backgroundColor: '#FAF7F2' }}>
                    <th style={{ padding: 14 }}>Nombre</th>
                    <th style={{ padding: 14 }}>Distrito</th>
                    <th style={{ padding: 14 }}>Categoría</th>
                    <th style={{ padding: 14 }}>Estado</th>
                    <th style={{ padding: 14 }}>Valoración</th>
                  </tr>
                </thead>
                <tbody>
                  {(placesData?.items ?? []).map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #F0EAE0' }}>
                      <td style={{ padding: 14, fontWeight: 600 }}>{p.name}</td>
                      <td style={{ padding: 14 }}>{p.district.name}</td>
                      <td style={{ padding: 14 }}>{p.category.name}</td>
                      <td style={{ padding: 14 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#183C32', fontSize: 13 }}>
                          <ShieldCheck size={14} /> {p.verification_status}
                        </span>
                      </td>
                      <td style={{ padding: 14 }}>{p.rating_avg.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div>
            <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 28, marginBottom: 12 }}>Cola de Moderación</h1>
            <p style={{ color: '#555' }}>Los reportes de lugares, publicaciones y reseñas aparecerán aquí para su revisión.</p>
          </div>
        )}
      </main>
    </div>
  );
}

function navBtnStyle(active: boolean): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 14px',
    borderRadius: 10,
    border: 'none',
    cursor: 'pointer',
    backgroundColor: active ? 'rgba(221, 166, 108, 0.2)' : 'transparent',
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: active ? 600 : 400,
    textAlign: 'left',
  };
}

function StatCard({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 14, border: `1px solid ${highlight ? '#DDA66C' : '#E4DDD0'}` }}>
      <div style={{ fontSize: 13, color: '#666', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: highlight ? '#B33A3A' : '#183C32' }}>{value}</div>
    </div>
  );
}

function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ access_token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('admin_token', res.access_token);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación');
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F0E6', fontFamily: 'Inter, sans-serif' }}>
      <form onSubmit={handleSubmit} style={{ width: 380, backgroundColor: '#FFFFFF', padding: 32, borderRadius: 16, border: '1px solid #E4DDD0' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', color: '#183C32', marginBottom: 6 }}>HiddenLima Admin</h1>
        <p style={{ color: '#666', fontSize: 14, marginBottom: 24 }}>Acceso exclusivo para administradores</p>
        <input
          type="email"
          placeholder="Correo electrónico"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ width: '100%', padding: 12, marginBottom: 12, borderRadius: 10, border: '1px solid #E4DDD0', boxSizing: 'border-box' }}
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ width: '100%', padding: 12, marginBottom: 16, borderRadius: 10, border: '1px solid #E4DDD0', boxSizing: 'border-box' }}
        />
        {error && <div style={{ color: '#B33A3A', fontSize: 13, marginBottom: 12 }}>{error}</div>}
        <button type="submit" style={{ width: '100%', padding: 12, borderRadius: 10, border: 'none', backgroundColor: '#183C32', color: '#FFFFFF', fontWeight: 600, cursor: 'pointer' }}>
          Ingresar
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(Boolean(localStorage.getItem('admin_token')));

  return (
    <QueryClientProvider client={queryClient}>
      {authed ? (
        <AdminDashboard
          onLogout={() => {
            localStorage.removeItem('admin_token');
            setAuthed(false);
          }}
        />
      ) : (
        <LoginScreen onSuccess={() => setAuthed(true)} />
      )}
    </QueryClientProvider>
  );
}
