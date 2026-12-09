import { Edit3, Plus, Search, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { COLORS, iconBtnStyle, inputStyle, primaryBtnStyle } from '../styles';
import type { AdminPlaceItem, PlaceItem } from '../types';

export function PlacesTab({
  search,
  onSearchChange,
  loading,
  places,
  placeDetailMap,
  onNewPlace,
  onEditPlace,
  onDeletePlace,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  loading: boolean;
  places: AdminPlaceItem[];
  placeDetailMap: Map<string, PlaceItem>;
  onNewPlace: () => void;
  onEditPlace: (place: PlaceItem) => void;
  onDeletePlace: (id: string) => void;
}) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Catálogo de Lugares</h1>
          <p style={{ margin: '4px 0 0', color: COLORS.textSecondary, fontSize: 14 }}>
            Crea, edita y administra los lugares visibles en la app.
          </p>
        </div>
        <button onClick={onNewPlace} style={primaryBtnStyle}>
          <Plus size={16} /> Nuevo Lugar
        </button>
      </div>

      <div style={{ marginBottom: 16, position: 'relative', maxWidth: 400 }}>
        <Search size={16} color={COLORS.textSecondary} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          placeholder="Buscar por nombre, distrito o categoría..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{ ...inputStyle, paddingLeft: 38, marginBottom: 0, backgroundColor: COLORS.white }}
        />
      </div>

      <div style={{ backgroundColor: COLORS.white, borderRadius: 12, border: `1px solid ${COLORS.border}`, overflow: 'hidden', boxShadow: '0 1px 3px rgba(37, 42, 39, 0.05)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${COLORS.border}`, backgroundColor: '#FAF7F2', color: COLORS.textSecondary, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <th style={{ padding: '12px 16px' }}>Nombre</th>
              <th style={{ padding: '12px 16px' }}>Distrito</th>
              <th style={{ padding: '12px 16px' }}>Categoría</th>
              <th style={{ padding: '12px 16px' }}>Estado</th>
              <th style={{ padding: '12px 16px' }}>Valoración</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: COLORS.textSecondary }}>
                  Cargando lugares...
                </td>
              </tr>
            )}
            {!loading &&
              places.map((p) => {
                const detail = placeDetailMap.get(p.id);
                const statusLabel = p.status ?? 'published';
                return (
                  <tr key={p.id} style={{ borderBottom: `1px solid ${COLORS.ivory}` }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {p.name}
                        {p.is_featured && <Sparkles size={14} color={COLORS.sand} />}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', color: COLORS.textSecondary }}>{p.district_name ?? '—'}</td>
                    <td style={{ padding: '12px 16px', color: COLORS.textSecondary }}>{p.category_name ?? '—'}</td>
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
                          backgroundColor: statusLabel === 'published' ? '#E6EFEA' : COLORS.ivory,
                          color: statusLabel === 'published' ? COLORS.forestGreen : COLORS.textSecondary,
                        }}
                      >
                        <ShieldCheck size={13} /> {statusLabel}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 500 }}>{detail ? detail.rating_avg.toFixed(1) : '0.0'}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={() =>
                            onEditPlace(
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
                          style={{ ...iconBtnStyle, color: COLORS.forestGreen, backgroundColor: '#E6EFEA' }}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`¿Eliminar "${p.name}"?`)) {
                              onDeletePlace(p.id);
                            }
                          }}
                          title="Eliminar"
                          style={{ ...iconBtnStyle, color: COLORS.error, backgroundColor: '#FBEAEA' }}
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
  );
}
