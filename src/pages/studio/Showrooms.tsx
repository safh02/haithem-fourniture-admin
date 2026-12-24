import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import {
  listShowrooms, createShowroom, updateShowroom, deleteShowroom, toFormData, apiErrorText, type Showroom,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, btnSmall, Field, ErrorBox, Empty, StatusPill } from './ui';

type Form = { name_fr: string; name_ar: string; show_background: boolean; exposure: string; sort_order: string; active: boolean };
const empty: Form = { name_fr: '', name_ar: '', show_background: true, exposure: '1', sort_order: '0', active: true };
const ACCEPT = '.hdr,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

const Preview: React.FC<{ room: Showroom }> = ({ room }) =>
  room.file.format === 'hdr' ? (
    <div className="w-full aspect-[2/1] bg-[#F5F5F3] flex items-center justify-center text-xs text-gray-500">Panorama HDR</div>
  ) : (
    <img src={room.file.url} alt={room.name_fr} className="w-full aspect-[2/1] object-cover bg-[#F5F5F3]" />
  );

const Showrooms = () => {
  const [rooms, setRooms] = useState<Showroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Showroom | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = () => listShowrooms().then(({ data }) => setRooms(data)).catch((e) => setError(apiErrorText(e))).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const startEdit = (r: Showroom | null) => {
    setEditing(r); setFile(null); setFormError('');
    setForm(r ? { name_fr: r.name_fr, name_ar: r.name_ar || '', show_background: r.show_background, exposure: String(Number(r.exposure)), sort_order: String(r.sort_order), active: r.active } : empty);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    try {
      const data = toFormData({ ...form, ...(file ? { file } : {}) });
      if (editing) await updateShowroom(editing.id, data); else await createShowroom(data);
      await load();
      startEdit(null);
      const input = document.getElementById('sr-file') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch (err) { setFormError(apiErrorText(err)); } finally { setSaving(false); }
  };

  const toggle = async (r: Showroom) => {
    try { await updateShowroom(r.id, toFormData({ active: !r.active })); await load(); } catch (err) { setError(apiErrorText(err)); }
  };
  const remove = async (r: Showroom) => {
    if (!window.confirm(`Supprimer définitivement le showroom « ${r.name_fr} » et son fichier ? Cette action est irréversible.`)) return;
    try { await deleteShowroom(r.id); if (editing?.id === r.id) startEdit(null); await load(); } catch (err) { setError(apiErrorText(err)); }
  };

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;

  return (
    <div className="space-y-6">
      <div className="border border-gray-200 bg-white rounded-lg px-4 py-3 text-sm text-gray-600">
        Un showroom est un panorama 360° équirectangulaire (rapport 2:1), de préférence au format HDR, photographié dans un vrai lieu
        (votre showroom, un salon). Il éclaire les modèles 3D et peut s’afficher derrière le meuble. Sans showroom, la vue 3D utilise un
        éclairage studio neutre. N’utilisez que des panoramas dont vous détenez les droits.
      </div>
      <ErrorBox text={error} />

      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="min-w-0">
          {rooms.length === 0 ? (
            <Empty title="Aucun showroom" text="Ajoutez un panorama avec le formulaire." />
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {rooms.map((r) => (
                <div key={r.id} className={`bg-white border rounded-lg overflow-hidden ${editing?.id === r.id ? 'border-gray-900' : 'border-gray-200'}`}>
                  <Preview room={r} />
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-gray-900">{r.name_fr}</p>
                      {r.active ? <StatusPill tone="dark">Actif</StatusPill> : <StatusPill tone="light">Masqué</StatusPill>}
                    </div>
                    <p className="text-xs text-gray-500">
                      {r.file.format.toUpperCase()} · exposition {Number(r.exposure)} · {r.show_background ? 'panorama visible' : 'lumière seulement'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={btnSmall} onClick={() => startEdit(r)}>Modifier</button>
                      <button type="button" className={btnSmall} onClick={() => toggle(r)}>{r.active ? 'Masquer' : 'Afficher'}</button>
                      <button type="button" className={btnSmall} onClick={() => remove(r)}>Supprimer</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={save} className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <h3 className="text-base font-semibold text-gray-900">{editing ? `Modifier « ${editing.name_fr} »` : 'Nouveau showroom'}</h3>
          <Field label="Nom (FR)" htmlFor="sr-fr"><input id="sr-fr" className={inputCls} value={form.name_fr} onChange={(e) => setForm({ ...form, name_fr: e.target.value })} /></Field>
          <Field label="Nom (AR)" htmlFor="sr-ar"><input id="sr-ar" dir="rtl" className={inputCls} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></Field>
          <Field label={editing ? 'Remplacer le panorama (facultatif)' : 'Panorama 360°'} htmlFor="sr-file" hint="HDR, JPG, PNG ou WebP, 30 Mo maximum.">
            <label htmlFor="sr-file" className={`${btnSecondary} inline-flex items-center gap-2 cursor-pointer`}><Upload size={15} />{file ? file.name : 'Choisir un fichier'}</label>
            <input id="sr-file" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </Field>
          <Field label="Exposition" htmlFor="sr-exp" hint="1 = normale. Plus élevée pour un panorama sombre.">
            <input id="sr-exp" type="number" min={0.1} max={3} step="0.05" className={`${inputCls} w-28`} value={form.exposure} onChange={(e) => setForm({ ...form, exposure: e.target.value })} />
          </Field>
          <Field label="Ordre" htmlFor="sr-order"><input id="sr-order" type="number" min={0} className={`${inputCls} w-28`} value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.show_background} onChange={(e) => setForm({ ...form, show_background: e.target.checked })} />
            Afficher le panorama derrière le meuble (sinon, lumière seulement)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Proposé aux clients
          </label>
          <ErrorBox text={formError} />
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={saving}>{saving ? 'Enregistrement…' : editing ? 'Enregistrer' : 'Ajouter'}</button>
            {editing && <button type="button" className={btnSecondary} onClick={() => startEdit(null)}>Annuler</button>}
          </div>
        </form>
      </div>
    </div>
  );
};

export default Showrooms;
