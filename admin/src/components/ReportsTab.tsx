import { CheckCircle2, XCircle } from 'lucide-react';
import { COLORS, cardStyle, primaryBtnStyle } from '../styles';
import type { ReportItem } from '../types';

export function ReportsTab({
  loading,
  reports,
  onResolve,
}: {
  loading: boolean;
  reports: ReportItem[];
  onResolve: (id: string, status: 'resolved' | 'dismissed') => void;
}) {
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Cola de Moderación</h1>
        <p style={{ margin: '6px 0 0', color: COLORS.textSecondary, fontSize: 14 }}>
          Aquí aparecen los reportes enviados por usuarios sobre lugares, publicaciones o reseñas. Las reseñas normales sin reporte se publican directamente.
        </p>
      </div>

      {loading ? (
        <div style={cardStyle}>Cargando reportes...</div>
      ) : reports.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: 'center', padding: 48 }}>
          <CheckCircle2 size={40} color={COLORS.forestGreen} style={{ marginBottom: 12 }} />
          <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>No hay reportes pendientes</h3>
          <p style={{ margin: 0, color: COLORS.textSecondary, fontSize: 14 }}>
            Cuando un usuario reporte un contenido desde la app, aparecerá aquí para su revisión.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reports.map((r) => (
            <div key={r.id} style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', padding: '2px 8px', borderRadius: 6, backgroundColor: COLORS.ivory, color: COLORS.charcoal }}>
                    {r.target_type}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 6,
                      backgroundColor: r.status === 'pending' ? '#FEF3C7' : '#E6EFEA',
                      color: r.status === 'pending' ? '#92400E' : COLORS.forestGreen,
                    }}
                  >
                    {r.status}
                  </span>
                  <span style={{ fontSize: 12, color: COLORS.textSecondary }}>{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{r.reason}</div>
                <div style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 2 }}>ID objetivo: {r.target_id}</div>
              </div>

              {r.status === 'pending' && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => onResolve(r.id, 'resolved')} style={primaryBtnStyle}>
                    <CheckCircle2 size={15} /> Resolver
                  </button>
                  <button onClick={() => onResolve(r.id, 'dismissed')} style={{ ...primaryBtnStyle, backgroundColor: COLORS.textSecondary }}>
                    <XCircle size={15} /> Descartar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
