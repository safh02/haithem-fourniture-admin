import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Archive, RotateCcw, Pencil, Box, Trash2, SlidersHorizontal } from 'lucide-react';
import Modal from '../../components/Modal';
import { getProducts } from '../../api';
import {
  listLibrary, createLibraryItem, updateLibraryItem, archiveLibraryItem, getChairCompat, setChairCompat, toFormData, apiErrorText,
  type ChairModel, type DecorativeOption, type Material, type Leg, type Compat,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, btnSmall, Field, ErrorBox, Thumb, Empty, StatusPill, money, signedMoney } from './ui';

type Form = { name_fr: string; name_ar: string; base_price: string; product_id: string; active: boolean; sort_order: string; decorative_options: DecorativeOption[] };
const empty: Form = { name_fr: '', name_ar: '', base_price: '', product_id: '', active: true, sort_order: '0', decorative_options: [] };

const Chairs = () => {
  const [items, setItems] = useState<ChairModel[]>([]);
  const [products, setProducts] = useState<{ id: number; name_fr: string }[]>([]);
  const [fabrics, setFabrics] = useState<Material[]>([]);
  const [legs, setLegs] = useState<Leg[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<ChairModel | 'new' | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [photo, setPhoto] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [compatFor, setCompatFor] = useState<ChairModel | null>(null);
  const [compat, setCompat] = useState<Compat[]>([]);
  const [compatError, setCompatError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      listLibrary<ChairModel>('chairs', { include_archived: showArchived }),
      listLibrary<Material>('materials', { category: 'fabric' }),
      listLibrary<Leg>('legs'),
      getProducts({ limit: 500 }).catch(() => ({ data: { products: [] } })),
    ])
      .then(([c, f, l, p]) => {
        setItems(c.data); setFabrics(f.data); setLegs(l.data);
        setProducts((p.data.products || []).map((x: any) => ({ id: x.id, name_fr: x.name_fr })));
        setError('');
      })
      .catch((e) => setError(apiErrorText(e)))
      .finally(() => setLoading(false));
  };
  useEffect(load, [showArchived]);

  const open = (c: ChairModel | 'new') => {
    setEditing(c);
    setForm(c === 'new' ? empty : {
      name_fr: c.name_fr, name_ar: c.name_ar || '', base_price: c.base_price ? String(Number(c.base_price)) : '',
      product_id: c.product_id?.toString() || '', active: c.active, sort_order: String(c.sort_order), decorative_options: c.decorative_options || [],
    });
    setPhoto(null); setFormError('');
  };

  const setOption = (i: number, patch: Partial<DecorativeOption>) =>
    setForm((f) => ({ ...f, decorative_options: f.decorative_options.map((o, j) => (j === i ? { ...o, ...patch } : o)) }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    const fd = toFormData({ ...form, photo: photo || undefined });
    try {
      if (editing === 'new') await createLibraryItem('chairs', fd);
      else if (editing) await updateLibraryItem('chairs', editing.id, fd);
      setEditing(null); load();
    } catch (err) { setFormError(apiErrorText(err)); } finally { setSaving(false); }
  };

  const toggleArchive = async (c: ChairModel) => {
    if (!c.archived_at && !confirm(`Archiver « ${c.name_fr} » ? Il ne sera plus proposé aux clients.`)) return;
    try { await archiveLibraryItem('chairs', c.id, !!c.archived_at); load(); } catch (e) { setError(apiErrorText(e)); }
  };

  const openCompat = async (c: ChairModel) => {
    setCompatFor(c); setCompatError('');
    try { setCompat((await getChairCompat(c.id)).data); } catch (e) { setCompatError(apiErrorText(e)); }
  };
  const has = (slot: string, key: 'material_id' | 'leg_id', id: number) => compat.some((x) => x.slot === slot && x[key] === id);
  const toggle = (slot: string, key: 'material_id' | 'leg_id', id: number) =>
    setCompat((cs) => (has(slot, key, id) ? cs.filter((x) => !(x.slot === slot && x[key] === id)) : [...cs, { slot, [key]: id }]));
  const saveCompat = async () => {
    if (!compatFor) return;
    try { await setChairCompat(compatFor.id, compat); setCompatFor(null); } catch (e) { setCompatError(apiErrorText(e)); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <p className="text-sm text-gray-500">Chaque chaise d’une salle à manger se configure séparément à partir de ces modèles.</p>
        <label className="ml-auto flex items-center gap-2 text-xs text-gray-600">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Afficher les archivées
        </label>
        <button onClick={() => open('new')} className={`${btnPrimary} flex items-center gap-2`}><Plus size={16} /> Ajouter un modèle de chaise</button>
      </div>

      <ErrorBox text={error} />
      {loading ? <p className="text-sm text-gray-500">Chargement…</p> : items.length === 0 ? (
        <Empty title="Aucun modèle de chaise" text="Ajoutez vos modèles réels (ex. chaise capitonnée velours avec anneau doré), puis leurs tissus et pieds compatibles."
          action={<button onClick={() => open('new')} className={btnPrimary}>Ajouter un modèle de chaise</button>} />
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100">
                <th className="px-4 py-3 font-medium">Modèle</th><th className="px-4 py-3 font-medium">Prix de base</th>
                <th className="px-4 py-3 font-medium">Finitions décoratives</th><th className="px-4 py-3 font-medium">État</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id} className={`border-b border-gray-100 last:border-0 ${c.archived_at ? 'opacity-60' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Thumb file={c.photo} alt={c.name_fr} />
                      <div><p className="font-medium text-gray-900">{c.name_fr}</p><p className="text-xs text-gray-500" dir="rtl">{c.name_ar}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-900">{money(c.base_price)}</td>
                  <td className="px-4 py-3 text-gray-600">{c.decorative_options.map((o) => `${o.name_fr} (${signedMoney(o.price_delta)})`).join(' · ') || '—'}</td>
                  <td className="px-4 py-3">{c.archived_at ? <StatusPill tone="light">Archivée</StatusPill> : c.active ? <StatusPill tone="dark">Active</StatusPill> : <StatusPill tone="light">Désactivée</StatusPill>}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <button onClick={() => open(c)} className={`${btnSmall} inline-flex items-center gap-1`}><Pencil size={12} /> Modifier</button>
                    <button onClick={() => openCompat(c)} className={`${btnSmall} inline-flex items-center gap-1`}><SlidersHorizontal size={12} /> Tissus & pieds</button>
                    <Link to={`/studio/modeles-3d?owner=chair:${c.id}`} className={`${btnSmall} inline-flex items-center gap-1`}><Box size={12} /> 3D</Link>
                    <button onClick={() => toggleArchive(c)} className={`${btnSmall} inline-flex items-center gap-1`}>
                      {c.archived_at ? <><RotateCcw size={12} /> Restaurer</> : <><Archive size={12} /> Archiver</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nouveau modèle de chaise' : 'Modifier la chaise'} size="lg">
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nom (français) *" htmlFor="c-fr"><input id="c-fr" required className={inputCls} value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} /></Field>
            <Field label="Nom (arabe)" htmlFor="c-ar"><input id="c-ar" dir="rtl" className={inputCls} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></Field>
            <Field label="Prix de base d’une chaise (DA)" htmlFor="c-price"><input id="c-price" type="number" min={0} step="100" className={inputCls} value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} /></Field>
            <Field label="Produit du catalogue lié (optionnel)" htmlFor="c-prod">
              <select id="c-prod" className={inputCls} value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
                <option value="">—</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name_fr}</option>)}
              </select>
            </Field>
          </div>

          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="px-1 text-xs font-medium text-gray-700">Finitions décoratives (capitonnage, anneau, boutons…)</legend>
            {form.decorative_options.length === 0 && <p className="text-sm text-gray-500 mb-3">Aucune.</p>}
            <div className="space-y-2">
              {form.decorative_options.map((o, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_1fr_110px_auto] gap-2 items-center">
                  <input aria-label="Code" placeholder="code (ex. anneau)" className={inputCls} dir="ltr" value={o.code} onChange={(e) => setOption(i, { code: e.target.value })} />
                  <input aria-label="Nom FR" placeholder="Nom (FR)" className={inputCls} value={o.name_fr} onChange={(e) => setOption(i, { name_fr: e.target.value })} />
                  <input aria-label="Nom AR" placeholder="الاسم" dir="rtl" className={inputCls} value={o.name_ar || ''} onChange={(e) => setOption(i, { name_ar: e.target.value })} />
                  <input aria-label="Supplément" type="number" step="100" className={inputCls} value={o.price_delta} onChange={(e) => setOption(i, { price_delta: Number(e.target.value) })} />
                  <button type="button" aria-label="Retirer" onClick={() => setForm((f) => ({ ...f, decorative_options: f.decorative_options.filter((_, j) => j !== i) }))}
                    className="p-2 text-gray-500 hover:text-red-600"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <button type="button" className={`${btnSmall} mt-3`} onClick={() => setForm((f) => ({ ...f, decorative_options: [...f.decorative_options, { code: '', name_fr: '', name_ar: '', price_delta: 0 }] }))}>
              + Ajouter une finition décorative
            </button>
          </fieldset>

          <Field label="Photo" htmlFor="c-photo"><input id="c-photo" type="file" accept="image/jpeg,image/png,image/webp" className={inputCls} onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></Field>
          <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Proposée aux clients</label>

          <ErrorBox text={formError} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>Annuler</button>
            <button type="submit" disabled={saving} className={btnPrimary}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={compatFor !== null} onClose={() => setCompatFor(null)} title={`Tissus et pieds — ${compatFor?.name_fr || ''}`} size="lg">
        <div className="space-y-5">
          {([['fabric', 'Tissus compatibles', fabrics, 'material_id'], ['legs', 'Pieds compatibles', legs, 'leg_id']] as const).map(([slot, title, list, key]) => (
            <div key={slot}>
              <p className="text-sm font-medium text-gray-900 mb-2">{title}</p>
              {list.length === 0 ? <p className="text-sm text-amber-700">Rien à proposer : créez-en d’abord dans la bibliothèque.</p> : (
                <div className="flex flex-wrap gap-2">
                  {list.map((x: any) => {
                    const on = has(slot, key, x.id);
                    return (
                      <button key={x.id} type="button" aria-pressed={on} onClick={() => toggle(slot, key, x.id)}
                        className={`inline-flex items-center gap-2 text-sm rounded-full border px-3 py-1.5 ${on ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'}`}>
                        {x.color_hex && <span className="w-4 h-4 rounded-full border border-white/40" style={{ background: x.color_hex }} />}{x.name_fr}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
          <ErrorBox text={compatError} />
          <div className="flex justify-end gap-2">
            <button onClick={() => setCompatFor(null)} className={btnSecondary}>Annuler</button>
            <button onClick={saveCompat} className={btnPrimary}>Enregistrer</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Chairs;
