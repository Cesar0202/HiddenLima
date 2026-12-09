import { useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Edit3,
  FileText,
  Flag,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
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
  slug: string;
  description?: string;
  address?: string;
  latitude: number;
  longitude: number;
  is_featured: boolean;
  is_hidden_gem: boolean;
  is_weekend_pick: boolean;
  district: { id: string; name: string };
  category: { id: string; name: string };
  verification_status: string;
  rating_avg: number;
  review_count: number;
}

interface AdminPlaceItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  category_name: string | null;
  district_name: string | null;
  is_featured: boolean;
  is_hidden_gem: boolean;
  is_weekend_pick: boolean;
}

interface ReportItem {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  status: string;
  created_at: string;
}

interface OptionItem {
  id: string;
  name: string;
}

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
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F3EEE3', color: '#252A27', fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      <aside
        style={{
          width: 260,
          backgroundColor: '#1F3D2F',
          color: '#F3EEE3',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0,
          borderRight: '1px solid #162B21',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 10px', marginBottom: 32 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #B4602F, #D47A46)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Compass size={20} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>HiddenLima</div>
              <div style={{ fontSize: 11, color: '#A7B7A0', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Admin Panel</div>
            </div>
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
                <span style={{ ...badgeStyle, backgroundColor: '#B33A3A', color: '#FFFFFF' }}>{stats?.pending_reports}</span>
              )}
            </button>
          </nav>
        </div>

        <button onClick={onLogout} style={{ ...navBtnStyle(false), color: '#A7B7A0' }}>
          <LogOut size={18} /> Cerrar sesión
        </button>
      </aside>

      <main style={{ flex: 1, padding: '32px 40px', maxWidth: 1320, margin: '0 auto', width: '100%' }}>
        {tab === 'dashboard' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Panel de Control</h1>
                <p style={{ margin: '6px 0 0', color: '#64748B', fontSize: 14 }}>
                  Resumen general de la plataforma, catálogo de lugares y actividad de la comunidad.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => {
                    setTab('places');
                    setShowCreateModal(true);
                  }}
                  style={primaryBtnStyle}
                >
                  <Plus size={16} /> Nuevo Lugar
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
              <StatCard label="Usuarios" value={stats?.total_users ?? 0} icon={<Users size={20} color="#0284C7" />} accent="#E0F2FE" />
              <StatCard label="Lugares" value={stats?.total_places ?? 0} icon={<MapPin size={20} color="#059669" />} accent="#D1FAE5" subtitle={`${stats?.pending_places ?? 0} en borrador`} />
              <StatCard label="Publicaciones" value={stats?.total_posts ?? 0} icon={<FileText size={20} color="#7C3AED" />} accent="#EDE9FE" />
              <StatCard label="Reseñas" value={stats?.total_reviews ?? 0} icon={<MessageSquare size={20} color="#D97706" />} accent="#FEF3C7" />
              <StatCard
                label="Reportes pendientes"
                value={stats?.pending_reports ?? 0}
                icon={<AlertTriangle size={20} color="#DC2626" />}
                accent="#FEE2E2"
                highlight={(stats?.pending_reports ?? 0) > 0}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
              <div style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>Lugares mejor valorados</h2>
                  <button onClick={() => setTab('places')} style={linkBtnStyle}>
                    Ver todos →
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {topPlaces.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 14px',
                        borderRadius: 10,
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>
                          {p.district.name} · {p.category.name}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 14, color: '#D97706' }}>
                        <Star size={15} fill="#F59E0B" color="#F59E0B" />
                        {p.rating_avg.toFixed(1)}
                        <span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 400 }}>({p.review_count})</span>
                      </div>
                    </div>
                  ))}
                  {topPlaces.length === 0 && <p style={{ color: '#64748B', fontSize: 14 }}>No hay lugares registrados aún.</p>}
                </div>
              </div>

              <div style={cardStyle}>
                <h2 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 16px' }}>Acciones rápidas</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button
                    onClick={() => {
                      setTab('places');
                      setShowCreateModal(true);
                    }}
                    style={quickActionStyle}
                  >
                    <Plus size={18} color="#0284C7" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>Agregar nuevo lugar</div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>Publica un punto de interés en Lima</div>
                    </div>
                  </button>
                  <button onClick={() => setTab('places')} style={quickActionStyle}>
                    <Edit3 size={18} color="#059669" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>Gestionar catálogo</div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>Edita, destaca o archiva lugares</div>
                    </div>
                  </button>
                  <button onClick={() => setTab('reports')} style={quickActionStyle}>
                    <Flag size={18} color="#DC2626" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>Revisar moderación</div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>{stats?.pending_reports ?? 0} reportes por atender</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'places' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Catálogo de Lugares</h1>
                <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 14 }}>
                  Crea, edita y administra los lugares visibles en la app.
                </p>
              </div>
              <button onClick={() => setShowCreateModal(true)} style={primaryBtnStyle}>
                <Plus size={16} /> Nuevo Lugar
              </button>
            </div>

            <div style={{ marginBottom: 16, position: 'relative', maxWidth: 400 }}>
              <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Buscar por nombre, distrito o categoría..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: 38, marginBottom: 0, backgroundColor: '#FFFFFF' }}
              />
            </div>

            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', color: '#475569', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    <th style={{ padding: '12px 16px' }}>Nombre</th>
                    <th style={{ padding: '12px 16px' }}>Distrito</th>
                    <th style={{ padding: '12px 16px' }}>Categoría</th>
                    <th style={{ padding: '12px 16px' }}>Estado</th>
                    <th style={{ padding: '12px 16px' }}>Valoración</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingPlaces && (
                    <tr>
                      <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>
                        Cargando lugares...
                      </td>
                    </tr>
                  )}
                  {!loadingPlaces &&
                    filteredPlaces.map((p) => {
                      const detail = placeDetailMap.get(p.id);
                      const statusLabel = p.status ?? 'published';
                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid #F3EEE3' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {p.name}
                              {p.is_featured && <Sparkles size={14} color="#B4602F" />}
                            </div>
                          </td>
                          <td style={{ padding: '12px 16px', color: '#6B635A' }}>{p.district_name ?? '—'}</td>
                          <td style={{ padding: '12px 16px', color: '#6B635A' }}>{p.category_name ?? '—'}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 8px',
                                borderRadius: 999,
                                fontSize: 12,
                                fontWeight: 500,
                                backgroundColor: statusLabel === 'published' ? '#E6EFEA' : '#F3EEE3',
                                color: statusLabel === 'published' ? '#1F3D2F' : '#6B635A',
                              }}
                            >
                              <ShieldCheck size={13} /> {statusLabel}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontWeight: 500 }}>
                            {detail ? detail.rating_avg.toFixed(1) : '0.0'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                onClick={() =>
                                  setEditingPlace(
                                    detail ?? {
                                      id: p.id,
                                      name: p.name,
                                      slug: p.slug,
                                      latitude: -12.0464,
                                      longitude: -77.0428,
                                      is_featured: p.is_featured,
                                      is_hidden_gem: p.is_hidden_gem,
                                      is_weekend_pick: p.is_weekend_pick,
                                      district: { id: '', name: p.district_name ?? '' },
                                      category: { id: '', name: p.category_name ?? '' },
                                      verification_status: statusLabel,
                                      rating_avg: 0,
                                      review_count: 0,
                                    }
                                  )
                                }
                                title="Editar"
                                style={{ ...iconBtnStyle, color: '#1F3D2F', backgroundColor: '#E6EFEA' }}
                              >
                                <Edit3 size={15} />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`¿Eliminar "${p.name}"?`)) {
                                    deletePlaceMutation.mutate(p.id);
                                  }
                                }}
                                title="Eliminar"
                                style={{ ...iconBtnStyle, color: '#B33A3A', backgroundColor: '#FBEAEA' }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Cola de Moderación</h1>
              <p style={{ margin: '6px 0 0', color: '#64748B', fontSize: 14 }}>
                Aquí aparecen los reportes enviados por usuarios sobre lugares, publicaciones o reseñas. Las reseñas normales sin reporte se publican directamente.
              </p>
            </div>

            {loadingReports ? (
              <div style={cardStyle}>Cargando reportes...</div>
            ) : reports.length === 0 ? (
              <div style={{ ...cardStyle, textAlign: 'center', padding: 48 }}>
                <CheckCircle2 size={40} color="#10B981" style={{ marginBottom: 12 }} />
                <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>No hay reportes pendientes</h3>
                <p style={{ margin: 0, color: '#64748B', fontSize: 14 }}>
                  Cuando un usuario reporte un contenido desde la app, aparecerá aquí para su revisión.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {reports.map((r) => (
                  <div key={r.id} style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', padding: '2px 8px', borderRadius: 6, backgroundColor: '#F1F5F9', color: '#334155' }}>
                          {r.target_type}
                        </span>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 6,
                            backgroundColor: r.status === 'pending' ? '#FEF3C7' : '#DCFCE7',
                            color: r.status === 'pending' ? '#92400E' : '#166534',
                          }}
                        >
                          {r.status}
                        </span>
                        <span style={{ fontSize: 12, color: '#94A3B8' }}>{new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{r.reason}</div>
                      <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>ID objetivo: {r.target_id}</div>
                    </div>

                    {r.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => resolveReportMutation.mutate({ id: r.id, status: 'resolved' })}
                          style={{ ...primaryBtnStyle, backgroundColor: '#059669' }}
                        >
                          <CheckCircle2 size={15} /> Resolver
                        </button>
                        <button
                          onClick={() => resolveReportMutation.mutate({ id: r.id, status: 'dismissed' })}
                          style={{ ...primaryBtnStyle, backgroundColor: '#64748B' }}
                        >
                          <XCircle size={15} /> Descartar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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

function PlaceFormModal({
  title,
  place,
  districts,
  categories,
  onClose,
  onSaved,
}: {
  title: string;
  place?: PlaceItem;
  districts: OptionItem[];
  categories: OptionItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = Boolean(place);
  const [name, setName] = useState(place?.name ?? '');
  const [description, setDescription] = useState(place?.description ?? '');
  const [address, setAddress] = useState(place?.address ?? '');
  const [districtId, setDistrictId] = useState(place?.district.id ?? districts[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState(place?.category.id ?? categories[0]?.id ?? '');
  const [latitude, setLatitude] = useState(String(place?.latitude ?? -12.0464));
  const [longitude, setLongitude] = useState(String(place?.longitude ?? -77.0428));
  const [status, setStatus] = useState('published');
  const [isFeatured, setIsFeatured] = useState(place?.is_featured ?? false);
  const [isHiddenGem, setIsHiddenGem] = useState(place?.is_hidden_gem ?? false);
  const [isWeekendPick, setIsWeekendPick] = useState(place?.is_weekend_pick ?? false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      let targetPlaceId = place?.id;
      if (isEdit && place) {
        await apiFetch(`/admin/places/${place.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name,
            description: description || undefined,
            address: address || undefined,
            status,
            is_featured: isFeatured,
            is_hidden_gem: isHiddenGem,
            is_weekend_pick: isWeekendPick,
          }),
        });
      } else {
        const slug = name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const created = await apiFetch<{ id: string }>('/places', {
          method: 'POST',
          body: JSON.stringify({
            name,
            slug: `${slug}-${Date.now().toString().slice(-4)}`,
            description,
            address: address || null,
            district_id: districtId,
            category_id: categoryId,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            is_featured: isFeatured,
            is_hidden_gem: isHiddenGem,
            is_weekend_pick: isWeekendPick,
          }),
        });
        targetPlaceId = created.id;
      }

      if (targetPlaceId && (imageFile || imageUrl.trim())) {
        const formData = new FormData();
        formData.append('is_cover', 'true');
        if (imageFile) {
          formData.append('file', imageFile);
        } else if (imageUrl.trim()) {
          formData.append('url', imageUrl.trim());
        }
        await apiFetch(`/admin/places/${targetPlaceId}/images`, {
          method: 'POST',
          body: formData,
        });
      }

      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: 16, width: '100%', maxWidth: 540, padding: 24, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748B' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={labelStyle}>Nombre</label>
            <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }} />
          </div>

          <div>
            <label style={labelStyle}>Descripción</label>
            <textarea
              required={!isEdit}
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ ...inputStyle, marginBottom: 0, resize: 'vertical' }}
            />
          </div>

          {!isEdit && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>Distrito</label>
                <select value={districtId} onChange={(e) => setDistrictId(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }}>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Categoría</label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label style={labelStyle}>Dirección</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }} />
          </div>

          {!isEdit ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>Latitud</label>
                <input type="number" step="any" required value={latitude} onChange={(e) => setLatitude(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }} />
              </div>
              <div>
                <label style={labelStyle}>Longitud</label>
                <input type="number" step="any" required value={longitude} onChange={(e) => setLongitude(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }} />
              </div>
            </div>
          ) : (
            <div>
              <label style={labelStyle}>Estado</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ ...inputStyle, marginBottom: 0 }}>
                <option value="published">published</option>
                <option value="draft">draft</option>
                <option value="archived">archived</option>
              </select>
            </div>
          )}

          <div>
            <label style={labelStyle}>Foto de portada (archivo o URL)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              style={{ ...inputStyle, marginBottom: 8, padding: '8px 10px' }}
            />
            <input
              type="url"
              placeholder="O pega una URL de imagen (https://...)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              disabled={Boolean(imageFile)}
              style={{ ...inputStyle, marginBottom: 0, opacity: imageFile ? 0.6 : 1 }}
            />
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', paddingTop: 4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Destacado
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isHiddenGem} onChange={(e) => setIsHiddenGem(e.target.checked)} /> Joya oculta
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isWeekendPick} onChange={(e) => setIsWeekendPick(e.target.checked)} /> Plan de fin de semana
            </label>
          </div>

          {error && <p style={{ color: '#DC2626', fontSize: 13, margin: 0 }}>{error}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={onClose} style={{ ...primaryBtnStyle, backgroundColor: '#E2E8F0', color: '#0F172A' }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} style={primaryBtnStyle}>
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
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
    backgroundColor: active ? '#2B523F' : 'transparent',
    color: active ? '#FFFFFF' : '#D4DDD0',
    fontSize: 14,
    fontWeight: active ? 600 : 400,
    textAlign: 'left',
    width: '100%',
  };
}

const badgeStyle: React.CSSProperties = {
  marginLeft: 'auto',
  fontSize: 11,
  fontWeight: 600,
  padding: '2px 7px',
  borderRadius: 999,
  backgroundColor: '#2B523F',
  color: '#F3EEE3',
};

const cardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  padding: 20,
  borderRadius: 14,
  border: '1px solid #DCD3C2',
  boxShadow: '0 1px 3px rgba(37, 42, 39, 0.05)',
};

const primaryBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 16px',
  borderRadius: 10,
  border: 'none',
  backgroundColor: '#1F3D2F',
  color: '#FFFFFF',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
};

const linkBtnStyle: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  color: '#B4602F',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
};

const quickActionStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 14px',
  borderRadius: 10,
  border: '1px solid #E2E8F0',
  backgroundColor: '#F8FAFC',
  cursor: 'pointer',
  textAlign: 'left',
  width: '100%',
};

const iconBtnStyle: React.CSSProperties = {
  border: 'none',
  borderRadius: 8,
  padding: 7,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 4,
  color: '#334155',
};

function StatCard({
  label,
  value,
  subtitle,
  highlight = false,
}: {
  label: string;
  value: number;
  icon?: React.ReactNode;
  accent?: string;
  subtitle?: string;
  highlight?: boolean;
}) {
  return (
    <div style={{ ...cardStyle, padding: '14px 16px', borderColor: highlight ? '#B33A3A' : '#DCD3C2' }}>
      <div style={{ fontSize: 12, color: '#6B635A', fontWeight: 500, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: highlight ? '#B33A3A' : '#252A27', lineHeight: 1.1 }}>{value}</div>
      {subtitle && <div style={{ fontSize: 11, color: '#6B635A', marginTop: 4 }}>{subtitle}</div>}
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
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3EEE3' }}>
      <form onSubmit={handleSubmit} style={{ width: 380, backgroundColor: '#FFFFFF', padding: 32, borderRadius: 16, border: '1px solid #DCD3C2', boxShadow: '0 4px 12px rgba(31, 61, 47, 0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <Compass size={24} color="#B4602F" />
          <span style={{ fontSize: 22, fontWeight: 700, color: '#1F3D2F' }}>HiddenLima Admin</span>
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
        {error && <p style={{ color: '#B33A3A', fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button type="submit" style={{ width: '100%', padding: 12, borderRadius: 10, border: 'none', backgroundColor: '#1F3D2F', color: '#FFFFFF', fontWeight: 600, cursor: 'pointer' }}>
          Ingresar
        </button>
      </form>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #DCD3C2',
  marginBottom: 12,
  fontSize: 14,
  boxSizing: 'border-box',
  color: '#252A27',
};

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
