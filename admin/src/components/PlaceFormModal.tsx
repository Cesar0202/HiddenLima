import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { COLORS, inputStyle, labelStyle, primaryBtnStyle } from '../styles';
import type { OptionItem, PlaceItem } from '../types';

export function PlaceFormModal({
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
  const [previewUrl, setPreviewUrl] = useState<string | null>(place?.cover_image_url ?? null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (imageFile) {
      const objectUrl = URL.createObjectURL(imageFile);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    if (imageUrl.trim()) {
      setPreviewUrl(imageUrl.trim());
    } else {
      setPreviewUrl(place?.cover_image_url ?? null);
    }
  }, [imageFile, imageUrl, place?.cover_image_url]);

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
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(31, 61, 47, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ backgroundColor: COLORS.white, borderRadius: 16, width: '100%', maxWidth: 540, padding: 24, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.12)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: COLORS.textSecondary }}>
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
            {previewUrl && (
              <div style={{ marginBottom: 8, borderRadius: 10, overflow: 'hidden', border: `1px solid ${COLORS.border}`, maxHeight: 160 }}>
                <img src={previewUrl} alt="Vista previa" style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }} />
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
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

          {error && <p style={{ color: COLORS.error, fontSize: 13, margin: 0 }}>{error}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" onClick={onClose} style={{ ...primaryBtnStyle, backgroundColor: COLORS.ivory, color: COLORS.charcoal }}>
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
