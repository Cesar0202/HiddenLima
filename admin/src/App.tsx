import { useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flag, LayoutDashboard, LogOut, MapPin } from 'lucide-react';
import { DashboardTab } from './components/DashboardTab';
import { LoginScreen } from './components/LoginScreen';
import { PlaceFormModal } from './components/PlaceFormModal';
import { PlacesTab } from './components/PlacesTab';
import { ReportsTab } from './components/ReportsTab';
import { apiFetch } from './lib/api';
import { COLORS, badgeStyle, navBtnStyle } from './styles';
import type { AdminPlaceItem, DashboardStats, OptionItem, PlaceItem, ReportItem } from './types';

const queryClient = new QueryClient();

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'dashboard' | 'places' | 'reports'>('dashboard');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);

  const { data: stats } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<DashboardStats>('/admin/dashboard'),
  });

  const { data: placesData, isLoading: loadingPlaces } = useQuery({
    queryKey: ['admin-places'],
    queryFn: () => apiFetch<{ items: PlaceItem[] }>('/places?page_size=100'),
  });

  const { data: adminPlaces } = useQuery({
    queryKey: ['admin-places-raw'],
    queryFn: () => apiFetch<AdminPlaceItem[]>('/admin/places'),
  });

  const { data: reports = [], isLoading: loadingReports } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => apiFetch<ReportItem[]>('/admin/reports'),
  });

  const { data: districts = [] } = useQuery({
    queryKey: ['districts'],
    queryFn: () => apiFetch<OptionItem[]>('/districts'),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<OptionItem[]>('/categories'),
  });

  const resolveReportMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'resolved' | 'dismissed' }) =>
      apiFetch(`/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-reports'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const deletePlaceMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/admin/places/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-places'] });
      qc.invalidateQueries({ queryKey: ['admin-places-raw'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const filteredPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = adminPlaces ?? [];
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.district_name ?? '').toLowerCase().includes(q) ||
        (p.category_name ?? '').toLowerCase().includes(q)
    );
  }, [adminPlaces, search]);

  const placeDetailMap = useMemo(() => {
    const map = new Map<string, PlaceItem>();
    (placesData?.items ?? []).forEach((p) => map.set(p.id, p));
    return map;
  }, [placesData]);

  const topPlaces = useMemo(() => {
    return [...(placesData?.items ?? [])]
      .sort((a, b) => b.rating_avg - a.rating_avg || b.review_count - a.review_count)
      .slice(0, 5);
  }, [placesData]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: COLORS.ivory, color: COLORS.charcoal, fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      <aside
        style={{
          width: 260,
          backgroundColor: COLORS.forestGreen,
          color: COLORS.ivory,
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0,
          borderRight: `1px solid ${COLORS.forestGreenBorder}`,
        }}
      >
        <div>
          <div style={{ padding: '0 10px', marginBottom: 32 }}>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>HiddenLima</div>
            <div style={{ fontSize: 11, color: COLORS.sage, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Admin Panel</div>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button onClick={() => setTab('dashboard')} style={navBtnStyle(tab === 'dashboard')}>
              <LayoutDashboard size={18} /> Dashboard
            </button>
            <button onClick={() => setTab('places')} style={navBtnStyle(tab === 'places')}>
              <MapPin size={18} /> Lugares
              <span style={badgeStyle}>{stats?.total_places ?? 0}</span>
            </button>
            <button onClick={() => setTab('reports')} style={navBtnStyle(tab === 'reports')}>
              <Flag size={18} /> Moderación
              {(stats?.pending_reports ?? 0) > 0 && (
                <span style={{ ...badgeStyle, backgroundColor: COLORS.error, color: COLORS.white }}>{stats?.pending_reports}</span>
              )}
            </button>
          </nav>
        </div>

        <button onClick={onLogout} style={{ ...navBtnStyle(false), color: COLORS.sage }}>
          <LogOut size={18} /> Cerrar sesión
        </button>
      </aside>

      <main style={{ flex: 1, padding: '32px 40px', maxWidth: 1320, margin: '0 auto', width: '100%' }}>
        {tab === 'dashboard' && (
          <DashboardTab
            stats={stats}
            topPlaces={topPlaces}
            onNewPlace={() => {
              setTab('places');
              setShowCreateModal(true);
            }}
            onGoPlaces={() => setTab('places')}
            onGoReports={() => setTab('reports')}
          />
        )}

        {tab === 'places' && (
          <PlacesTab
            search={search}
            onSearchChange={setSearch}
            loading={loadingPlaces}
            places={filteredPlaces}
            placeDetailMap={placeDetailMap}
            onNewPlace={() => setShowCreateModal(true)}
            onEditPlace={setEditingPlace}
            onDeletePlace={(id) => deletePlaceMutation.mutate(id)}
          />
        )}

        {tab === 'reports' && (
          <ReportsTab
            loading={loadingReports}
            reports={reports}
            onResolve={(id, status) => resolveReportMutation.mutate({ id, status })}
          />
        )}
      </main>

      {showCreateModal && (
        <PlaceFormModal
          title="Nuevo Lugar"
          districts={districts}
          categories={categories}
          onClose={() => setShowCreateModal(false)}
          onSaved={() => {
            setShowCreateModal(false);
            qc.invalidateQueries({ queryKey: ['admin-places'] });
            qc.invalidateQueries({ queryKey: ['admin-places-raw'] });
            qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
          }}
        />
      )}

      {editingPlace && (
        <PlaceFormModal
          title={`Editar: ${editingPlace.name}`}
          place={editingPlace}
          districts={districts}
          categories={categories}
          onClose={() => setEditingPlace(null)}
          onSaved={() => {
            setEditingPlace(null);
            qc.invalidateQueries({ queryKey: ['admin-places'] });
            qc.invalidateQueries({ queryKey: ['admin-places-raw'] });
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(Boolean(localStorage.getItem('admin_token')));

  function handleLogout() {
    localStorage.removeItem('admin_token');
    setAuthed(false);
  }

  return (
    <QueryClientProvider client={queryClient}>
      {authed ? <AdminDashboard onLogout={handleLogout} /> : <LoginScreen onSuccess={() => setAuthed(true)} />}
    </QueryClientProvider>
  );
}
