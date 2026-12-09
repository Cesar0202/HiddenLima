import { Edit3, Flag, Plus, Star } from 'lucide-react';
import { COLORS, cardStyle, linkBtnStyle, primaryBtnStyle, quickActionStyle } from '../styles';
import type { DashboardStats, PlaceItem } from '../types';

function StatCard({
  label,
  value,
  subtitle,
  highlight = false,
}: {
  label: string;
  value: number;
  subtitle?: string;
  highlight?: boolean;
}) {
  return (
    <div style={{ ...cardStyle, padding: '14px 16px', borderColor: highlight ? COLORS.error : COLORS.border }}>
      <div style={{ fontSize: 12, color: COLORS.textSecondary, fontWeight: 500, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: highlight ? COLORS.error : COLORS.charcoal, lineHeight: 1.1 }}>{value}</div>
      {subtitle && <div style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 4 }}>{subtitle}</div>}
    </div>
  );
}

export function DashboardTab({
  stats,
  topPlaces,
  onNewPlace,
  onGoPlaces,
  onGoReports,
}: {
  stats?: DashboardStats;
  topPlaces: PlaceItem[];
  onNewPlace: () => void;
  onGoPlaces: () => void;
  onGoReports: () => void;
}) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Panel de Control</h1>
          <p style={{ margin: '6px 0 0', color: COLORS.textSecondary, fontSize: 14 }}>
            Resumen general de la plataforma, catálogo de lugares y actividad de la comunidad.
          </p>
        </div>
        <button onClick={onNewPlace} style={primaryBtnStyle}>
          <Plus size={16} /> Nuevo Lugar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
        <StatCard label="Usuarios" value={stats?.total_users ?? 0} />
        <StatCard label="Lugares" value={stats?.total_places ?? 0} subtitle={`${stats?.pending_places ?? 0} en borrador`} />
        <StatCard label="Publicaciones" value={stats?.total_posts ?? 0} />
        <StatCard label="Reseñas" value={stats?.total_reviews ?? 0} />
        <StatCard label="Reportes pendientes" value={stats?.pending_reports ?? 0} highlight={(stats?.pending_reports ?? 0) > 0} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>Lugares mejor valorados</h2>
            <button onClick={onGoPlaces} style={linkBtnStyle}>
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
                  backgroundColor: '#FAF7F2',
                  border: `1px solid ${COLORS.border}`,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: COLORS.textSecondary }}>
                    {p.district.name} · {p.category.name}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 14, color: COLORS.sand }}>
                  <Star size={15} fill={COLORS.sand} color={COLORS.sand} />
                  {p.rating_avg.toFixed(1)}
                  <span style={{ fontSize: 12, color: COLORS.textSecondary, fontWeight: 400 }}>({p.review_count})</span>
                </div>
              </div>
            ))}
            {topPlaces.length === 0 && <p style={{ color: COLORS.textSecondary, fontSize: 14 }}>No hay lugares registrados aún.</p>}
          </div>
        </div>

        <div style={cardStyle}>
          <h2 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 16px' }}>Acciones rápidas</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button onClick={onNewPlace} style={quickActionStyle}>
              <Plus size={18} color={COLORS.forestGreen} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Agregar nuevo lugar</div>
                <div style={{ fontSize: 12, color: COLORS.textSecondary }}>Publica un punto de interés en Lima</div>
              </div>
            </button>
            <button onClick={onGoPlaces} style={quickActionStyle}>
              <Edit3 size={18} color={COLORS.forestGreen} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Gestionar catálogo</div>
                <div style={{ fontSize: 12, color: COLORS.textSecondary }}>Edita, destaca o archiva lugares</div>
              </div>
            </button>
            <button onClick={onGoReports} style={quickActionStyle}>
              <Flag size={18} color={COLORS.error} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Revisar moderación</div>
                <div style={{ fontSize: 12, color: COLORS.textSecondary }}>{stats?.pending_reports ?? 0} reportes por atender</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
