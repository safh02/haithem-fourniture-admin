import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Archive, RotateCcw, Pencil, Box } from 'lucide-react';
import Modal from '../../components/Modal';
import {
  listLibrary, createLibraryItem, updateLibraryItem, archiveLibraryItem, toFormData, apiErrorText, type Leg, type Material,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, btnSmall, Field, ErrorBox, Thumb, Empty, StatusPill, signedMoney } from './ui';

type Form = { name_fr: string; name_ar: string; height_cm: string; price_delta: string; active: boolean; sort_order: string; available_material_ids: number[] };
const empty: Form = { name_fr: '', name_ar: '', height_cm: '', price_delta: '0', active: true, sort_order: '0', available_material_ids: [] };

const Legs = () => {
  const [items, setItems] = useState<Leg[]>([]);
  const [finishes, setFinishes] = useState<Material[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Leg | 'new' | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [photo, setPhoto] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([listLibrary<Leg>('legs', { include_archived: showArchived }), listLibrary<Material>('materials')])
      .then(([l, m]) => {
        setItems(l.data);
        setFinishes(m.data.filter((x) => ['leg_finish', 'wood', 'metal'].includes(x.category)));
        setError('');
      })
      .catch((e) => setError(apiErrorText(e)))
      .finally(() => setLoading(false));
  };
  useEffect(load, [showArchived]);

  const open = (l: Leg | 'new') => {
    setEditing(l);
    setForm(l === 'new' ? empty : {
      name_fr: l.name_fr, name_ar: l.name_ar || '', height_cm: l.height_cm?.toString() || '', price_delta: String(Number(l.price_delta)),
      active: l.active, sort_order: String(l.sort_order), available_material_ids: l.available_material_ids || [],
    });
    setPhoto(null); setFormError('');
  };

  const toggleFinish = (id: number) => setForm((f) => ({
    ...f, available_material_ids: f.available_material_ids.includes(id) ? f.available_material_ids.filter((x) => x !== id) : [...f.available_material_ids, id],
  }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    const fd = toFormData({ ...form, photo: photo || undefined });
    try {
      if (editing === 'new') await createLibraryItem('legs', fd);
      else if (editing) await updateLibraryItem('legs', editing.id, fd);
      setEditing(null); load();
    } catch (err) { setFormError(apiErrorText(err)); } finally { setSaving(false); }
  };

  const toggleArchive = async (l: Leg) => {
    if (!l.archived_at && !confirm(`Archiver « ${l.name_fr} » ? Il ne sera plus proposé aux clients.`)) return;
    try { await archiveLibraryItem('legs', l.id, !!l.archived_at); load(); } catch (e) { setError(apiErrorText(e)); }
  };

  const finishName = (id: number) => finishes.find((f) => f.id === id);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <p className="text-sm text-gray-500">Modèles de pieds réellement fabriqués, avec leurs finitions disponibles.</p>
        <label className="ml-auto flex items-center gap-2 text-xs text-gray-600">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Afficher les archivés
        </label>
        <button onClick={() => open('new')} className={`${btnPrimary} flex items-center gap-2`}><Plus size={16} /> Ajouter un modèle de pieds</button>
      </div>

      <ErrorBox text={error} />
      {loading ? <p className="text-sm text-gray-500">Chargement…</p> : items.length === 0 ? (
        <Empty title="Aucun modèle de pieds" text="Ajoutez par exemple vos pieds métal doré à billes ou vos pieds en bois, avec leur photo."
          action={<button onClick={() => open('new')} className={btnPrimary}>Ajouter un modèle de pieds</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((l) => (
            <div key={l.id} className={`bg-white border border-gray-200 rounded-lg p-4 ${l.archived_at ? 'opacity-60' : ''}`}>
              <div className="flex gap-3">
                <Thumb file={l.photo} size={64} alt={l.name_fr} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900">{l.name_fr}</p>
                  <p className="text-xs text-gray-500" dir="rtl">{l.name_ar}</p>
                  <p className="text-xs text-gray-600 mt-1">{l.height_cm ? `${l.height_cm} cm · ` : ''}{signedMoney(l.price_delta)}</p>
                </div>
                <div>{l.archived_at ? <StatusPill tone="light">Archivé</StatusPill> : l.active ? <StatusPill tone="dark">Actif</StatusPill> : <StatusPill tone="light">Désactivé</StatusPill>}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3 min-h-[24px]">
                {l.available_material_ids.length === 0
                  ? <span className="text-xs text-amber-700">Aucune finition associée</span>
                  : l.available_material_ids.map((id) => {
                    const f = finishName(id);
                    return (
                      <span key={id} className="inline-flex items-center gap-1.5 text-xs bg-gray-100 rounded-full pl-1 pr-2 py-0.5">
                        <span className="w-3.5 h-3.5 rounded-full border border-gray-300" style={{ background: f?.color_hex || '#ccc' }} />
                        {f?.name_fr || `Finition n°${id} (archivée)`}
                      </span>
                    );
                  })}
              </div>
              <div className="flex gap-1.5 mt-4">
                <button onClick={() => open(l)} className={`${btnSmall} inline-flex items-center gap-1`}><Pencil size={12} /> Modifier</button>
                <Link to={`/studio/modeles-3d?owner=leg:${l.id}`} className={`${btnSmall} inline-flex items-center gap-1`}><Box size={12} /> Modèle 3D</Link>
                <button onClick={() => toggleArchive(l)} className={`${btnSmall} inline-flex items-center gap-1 ml-auto`}>
                  {l.archived_at ? <><RotateCcw size={12} /> Restaurer</> : <><Archive size={12} /> Archiver</>}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nouveau modèle de pieds' : 'Modifier les pieds'} size="lg">
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nom (français) *" htmlFor="l-fr">
              <input id="l-fr" required className={inputCls} value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} placeholder="ex. Pieds métal doré à billes" />
            </Field>
            <Field label="Nom (arabe)" htmlFor="l-ar">
              <input id="l-ar" dir="rtl" className={inputCls} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
            </Field>
            <Field label="Hauteur (cm)" htmlFor="l-h">
              <input id="l-h" type="number" min={1} className={inputCls} value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: e.target.value })} />
            </Field>
            <Field label="Supplément de prix (DA)" htmlFor="l-p">
              <input id="l-p" type="number" step="100" className={inputCls} value={form.price_delta} onChange={(e) => setForm({ ...form, price_delta: e.target.value })} />
            </Field>
          </div>

          <fieldset>
            <legend className="block text-xs font-medium text-gray-700 mb-1.5">Finitions disponibles (couleur / matière)</legend>
            {finishes.length === 0 ? (
              <p className="text-sm text-amber-700">Créez d’abord des matières de catégorie « Finitions de pieds », « Bois » ou « Métal ».</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {finishes.map((f) => {
                  const on = form.available_material_ids.includes(f.id);
                  return (
                    <button type="button" key={f.id} onClick={() => toggleFinish(f.id)} aria-pressed={on}
                      className={`inline-flex items-center gap-2 text-sm rounded-full border px-3 py-1.5 transition-colors ${on ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'}`}>
                      <span className="w-4 h-4 rounded-full border border-white/40" style={{ background: f.color_hex || '#ccc' }} />{f.name_fr}
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <Field label="Photo" htmlFor="l-photo" hint="Le fichier 3D des pieds s’importe dans la section « Modèles 3D ».">
            <input id="l-photo" type="file" accept="image/jpeg,image/png,image/webp" className={inputCls} onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Proposé aux clients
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

export default Legs;
