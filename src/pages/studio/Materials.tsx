import { useEffect, useMemo, useState } from 'react';
import { Plus, Archive, RotateCcw, Pencil } from 'lucide-react';
import Modal from '../../components/Modal';
import {
  listLibrary, createLibraryItem, updateLibraryItem, archiveLibraryItem, toFormData, apiErrorText,
  type Material, type MaterialCategory, type TextureSlot,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, btnSmall, Field, ErrorBox, Thumb, Empty, StatusPill, signedMoney, CATEGORY_LABELS, FINISH_LABELS } from './ui';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as MaterialCategory[];
const TEXTURES: [TextureSlot, string][] = [
  ['baseColor', 'Couleur (albedo)'], ['normal', 'Relief (normal map)'], ['roughness', 'Rugosité'], ['metalness', 'Métal'], ['ao', 'Occlusion (AO)'],
];

type Form = {
  category: MaterialCategory; name_fr: string; name_ar: string; color_hex: string; finish: string; pattern: string;
  price_delta: string; active: boolean; sort_order: string; roughness: string; metalness: string; clearcoat: string; sheen: string;
};
const emptyForm = (category: MaterialCategory): Form => ({
  category, name_fr: '', name_ar: '', color_hex: '#CCCCCC', finish: '', pattern: '', price_delta: '0', active: true, sort_order: '0',
  roughness: '', metalness: '', clearcoat: '', sheen: '',
});
const fromMaterial = (m: Material): Form => ({
  category: m.category, name_fr: m.name_fr, name_ar: m.name_ar || '', color_hex: m.color_hex || '#CCCCCC', finish: m.finish || '',
  pattern: m.pattern || '', price_delta: String(Number(m.price_delta)), active: m.active, sort_order: String(m.sort_order),
  roughness: m.pbr?.roughness?.toString() ?? '', metalness: m.pbr?.metalness?.toString() ?? '',
  clearcoat: m.pbr?.clearcoat?.toString() ?? '', sheen: m.pbr?.sheen?.toString() ?? '',
});

const Materials = () => {
  const [items, setItems] = useState<Material[]>([]);
  const [category, setCategory] = useState<MaterialCategory | 'all'>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Material | 'new' | null>(null);
  const [form, setForm] = useState<Form>(emptyForm('top'));
  const [photo, setPhoto] = useState<File | null>(null);
  const [textures, setTextures] = useState<Partial<Record<TextureSlot, File>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    listLibrary<Material>('materials', { include_archived: showArchived })
      .then(({ data }) => { setItems(data); setError(''); })
      .catch((e) => setError(apiErrorText(e)))
      .finally(() => setLoading(false));
  };
  useEffect(load, [showArchived]);

  const shown = useMemo(() => items.filter((m) => category === 'all' || m.category === category), [items, category]);

  const open = (m: Material | 'new') => {
    setEditing(m);
    setForm(m === 'new' ? emptyForm(category === 'all' ? 'top' : category) : fromMaterial(m));
    setPhoto(null); setTextures({}); setFormError('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    const pbr: Record<string, number> = {};
    for (const k of ['roughness', 'metalness', 'clearcoat', 'sheen'] as const) if (form[k] !== '') pbr[k] = Number(form[k]);
    const fd = toFormData({
      category: form.category, name_fr: form.name_fr, name_ar: form.name_ar, color_hex: form.color_hex, finish: form.finish,
      pattern: form.pattern, price_delta: form.price_delta, active: form.active, sort_order: form.sort_order, pbr,
      photo: photo || undefined,
      ...Object.fromEntries(Object.entries(textures).map(([k, f]) => [`texture_${k}`, f])),
    });
    try {
      if (editing === 'new') await createLibraryItem('materials', fd);
      else if (editing) await updateLibraryItem('materials', editing.id, fd);
      setEditing(null);
      load();
    } catch (err) { setFormError(apiErrorText(err)); } finally { setSaving(false); }
  };

  const toggleArchive = async (m: Material) => {
    if (!m.archived_at && !confirm(`Archiver « ${m.name_fr} » ? Il ne sera plus proposé aux clients. Les configurations déjà enregistrées le gardent.`)) return;
    try { await archiveLibraryItem('materials', m.id, !!m.archived_at); load(); } catch (e) { setError(apiErrorText(e)); }
  };

  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c, items.filter((m) => m.category === c).length])), [items]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {(['all', ...CATEGORIES] as const).map((c) => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${category === c ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}>
            {c === 'all' ? `Toutes (${items.length})` : `${CATEGORY_LABELS[c]} (${counts[c] || 0})`}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-gray-600">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Afficher les archivées
        </label>
        <button onClick={() => open('new')} className={`${btnPrimary} flex items-center gap-2`}><Plus size={16} /> Ajouter une matière</button>
      </div>

      <ErrorBox text={error} />
      {loading ? <p className="text-sm text-gray-500">Chargement…</p> : shown.length === 0 ? (
        <Empty title="Aucune matière" text="Ajoutez vos vrais tissus, plateaux, bordures et finitions, avec leur photo et leur supplément de prix."
          action={<button onClick={() => open('new')} className={btnPrimary}>Ajouter une matière</button>} />
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100">
                <th className="px-4 py-3 font-medium">Matière</th><th className="px-4 py-3 font-medium">Catégorie</th>
                <th className="px-4 py-3 font-medium">Finition</th><th className="px-4 py-3 font-medium">Textures</th>
                <th className="px-4 py-3 font-medium">Supplément</th><th className="px-4 py-3 font-medium">État</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.id} className={`border-b border-gray-100 last:border-0 ${m.archived_at ? 'opacity-60' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Thumb file={m.photo} color={m.color_hex} alt={m.name_fr} />
                      <div>
                        <p className="font-medium text-gray-900">{m.name_fr}</p>
                        <p className="text-xs text-gray-500" dir="rtl">{m.name_ar}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{CATEGORY_LABELS[m.category]}</td>
                  <td className="px-4 py-3 text-gray-600">{m.finish ? FINISH_LABELS[m.finish] : '—'}{m.pattern ? ` · ${m.pattern}` : ''}</td>
                  <td className="px-4 py-3 text-gray-600">{Object.keys(m.textures || {}).length || '—'}</td>
                  <td className="px-4 py-3 text-gray-900">{signedMoney(m.price_delta)}</td>
                  <td className="px-4 py-3">
                    {m.archived_at ? <StatusPill tone="light">Archivée</StatusPill> : m.active ? <StatusPill tone="dark">Active</StatusPill> : <StatusPill tone="light">Désactivée</StatusPill>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => open(m)} className={`${btnSmall} inline-flex items-center gap-1 mr-1.5`}><Pencil size={12} /> Modifier</button>
                    <button onClick={() => toggleArchive(m)} className={`${btnSmall} inline-flex items-center gap-1`}>
                      {m.archived_at ? <><RotateCcw size={12} /> Restaurer</> : <><Archive size={12} /> Archiver</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nouvelle matière' : 'Modifier la matière'} size="lg">
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Catégorie *" htmlFor="m-cat">
              <select id="m-cat" className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MaterialCategory })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </Field>
            <Field label="Finition" htmlFor="m-fin">
              <select id="m-fin" className={inputCls} value={form.finish} onChange={(e) => setForm({ ...form, finish: e.target.value })}>
                <option value="">—</option>
                {Object.entries(FINISH_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
            <Field label="Nom (français) *" htmlFor="m-fr">
              <input id="m-fr" required className={inputCls} value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} placeholder="ex. Laqué taupe brillant" />
            </Field>
            <Field label="Nom (arabe)" htmlFor="m-ar">
              <input id="m-ar" dir="rtl" className={inputCls} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
            </Field>
            <Field label="Couleur" htmlFor="m-col" hint="Utilisée pour la pastille et en l’absence de texture.">
              <div className="flex gap-2">
                <input type="color" aria-label="Choisir la couleur" value={form.color_hex} onChange={(e) => setForm({ ...form, color_hex: e.target.value.toUpperCase() })}
                  className="h-[38px] w-12 border border-gray-200 rounded-lg p-1 bg-white" />
                <input id="m-col" className={inputCls} dir="ltr" value={form.color_hex} onChange={(e) => setForm({ ...form, color_hex: e.target.value })} />
              </div>
            </Field>
            <Field label="Motif" htmlFor="m-pat">
              <input id="m-pat" className={inputCls} value={form.pattern} onChange={(e) => setForm({ ...form, pattern: e.target.value })} placeholder="ex. Marbre veiné noir" />
            </Field>
            <Field label="Supplément de prix (DA)" htmlFor="m-price" hint="0 = inclus dans le prix de base. Peut être négatif.">
              <input id="m-price" type="number" step="100" className={inputCls} value={form.price_delta} onChange={(e) => setForm({ ...form, price_delta: e.target.value })} />
            </Field>
            <Field label="Ordre d’affichage" htmlFor="m-sort">
              <input id="m-sort" type="number" min={0} className={inputCls} value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} />
            </Field>
          </div>

          <Field label="Photo de la matière" htmlFor="m-photo" hint={editing !== 'new' && editing?.photo ? 'Une photo existe déjà ; en choisir une nouvelle la remplace.' : 'JPG, PNG ou WebP, 10 Mo maximum.'}>
            <input id="m-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className={inputCls} />
          </Field>

          <details className="border border-gray-200 rounded-lg">
            <summary className="px-4 py-3 text-sm font-medium text-gray-900 cursor-pointer">Rendu 3D (PBR) — optionnel</summary>
            <div className="p-4 pt-1 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['roughness', 'metalness', 'clearcoat', 'sheen'] as const).map((k) => (
                  <Field key={k} label={{ roughness: 'Rugosité', metalness: 'Métal', clearcoat: 'Vernis', sheen: 'Brillance tissu' }[k] + ' (0–1)'} htmlFor={`m-${k}`}>
                    <input id={`m-${k}`} type="number" min={0} max={1} step="0.01" className={inputCls} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  </Field>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {TEXTURES.map(([slot, label]) => (
                  <Field key={slot} label={label} htmlFor={`m-t-${slot}`}
                    hint={editing !== 'new' && editing?.textures?.[slot] ? 'Déjà présente ; un nouveau fichier la remplace.' : undefined}>
                    <input id={`m-t-${slot}`} type="file" accept="image/jpeg,image/png,image/webp" className={inputCls}
                      onChange={(e) => setTextures((t) => ({ ...t, [slot]: e.target.files?.[0] }))} />
                  </Field>
                ))}
              </div>
            </div>
          </details>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Proposée aux clients
          </label>

          <ErrorBox text={formError} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>Annuler</button>
            <button type="submit" disabled={saving} className={btnPrimary}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Materials;
