import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import '@google/model-viewer';
import {
  listModels, uploadModel, updateModel, publishModel, disableModel, listStudioProducts, listLibrary, toFormData, apiErrorText,
  type Model3D, type ModelOwner, type StudioProductRow, type ChairModel, type Leg,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, Field, ErrorBox, Empty, StatusPill } from './ui';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string; 'camera-controls'?: boolean; 'auto-rotate'?: boolean; 'shadow-intensity'?: string; exposure?: string; alt?: string;
      };
    }
  }
}

const PART_LABELS: Record<string, string> = {
  top: 'Plateau', edge: 'Bordure', legs: 'Pieds', seat: 'Assise', back: 'Dossier', fabric: 'Tissu', frame: 'Structure',
  accessory: 'Accessoire', fixed: 'Fixe (non personnalisable)',
};
const OWNER_LABELS: Record<ModelOwner, string> = { product: 'Produit personnalisable', chair: 'Modèle de chaise', leg: 'Modèle de pieds' };
const DIMS = [['length', 'Longueur'], ['depth', 'Profondeur'], ['height', 'Hauteur']] as const;

type Owner = { type: ModelOwner; id: number; name: string };

const Models3D = () => {
  const [params, setParams] = useSearchParams();
  const [owners, setOwners] = useState<Owner[]>([]);
  const [models, setModels] = useState<Model3D[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const ownerKey = params.get('owner') || '';
  const owner = owners.find((o) => `${o.type}:${o.id}` === ownerKey) || null;

  // upload form
  const [file, setFile] = useState<File | null>(null);
  const [usdz, setUsdz] = useState<File | null>(null);
  const [declared, setDeclared] = useState<Record<string, string>>({ length: '', depth: '', height: '' });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // selected version
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [parts, setParts] = useState<Record<string, string>>({});
  const [editDims, setEditDims] = useState<Record<string, string>>({});
  const [versionError, setVersionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([listStudioProducts(), listLibrary<ChairModel>('chairs'), listLibrary<Leg>('legs')])
      .then(([p, c, l]) => setOwners([
        ...p.data.filter((r: StudioProductRow) => r.ds_product_id).map((r) => ({ type: 'product' as const, id: r.ds_product_id!, name: r.name_fr })),
        ...c.data.map((x) => ({ type: 'chair' as const, id: x.id, name: x.name_fr })),
        ...l.data.map((x) => ({ type: 'leg' as const, id: x.id, name: x.name_fr })),
      ]))
      .catch((e) => setError(apiErrorText(e)))
      .finally(() => setLoading(false));
  }, []);

  const loadModels = () => {
    if (!owner) { setModels([]); return; }
    listModels({ owner_type: owner.type, owner_id: owner.id })
      .then(({ data }) => {
        setModels(data);
        const pick = data.find((m) => m.id === selectedId) || data.find((m) => m.status === 'published') || data[0];
        select(pick || null);
      })
      .catch((e) => setError(apiErrorText(e)));
  };
  useEffect(loadModels, [owner?.type, owner?.id]);

  const select = (m: Model3D | null) => {
    setSelectedId(m?.id ?? null);
    setParts(m?.parts || {});
    setEditDims(Object.fromEntries(DIMS.map(([k]) => [k, m?.declared_dimensions_cm?.[k]?.toString() ?? ''])));
    setVersionError('');
  };
  const selected = useMemo(() => models.find((m) => m.id === selectedId) || null, [models, selectedId]);

  const dimsBody = (d: Record<string, string>) => Object.fromEntries(Object.entries(d).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!owner || !file) return;
    setUploading(true); setUploadError('');
    try {
      const { data } = await uploadModel(toFormData({
        owner_type: owner.type, owner_id: owner.id, declared_dimensions_cm: dimsBody(declared), file, usdz: usdz || undefined,
      }));
      setFile(null); setUsdz(null);
      (e.target as HTMLFormElement).reset();
      setSelectedId(data.id);
      const { data: list } = await listModels({ owner_type: owner.type, owner_id: owner.id });
      setModels(list); select(list.find((m) => m.id === data.id) || null);
    } catch (err) { setUploadError(apiErrorText(err)); } finally { setUploading(false); }
  };

  const run = async (fn: () => Promise<any>) => {
    setBusy(true); setVersionError('');
    try {
      await fn();
      const { data } = await listModels({ owner_type: owner!.type, owner_id: owner!.id });
      setModels(data);
      const m = data.find((x) => x.id === selectedId);
      if (m) { setParts(m.parts); setEditDims(Object.fromEntries(DIMS.map(([k]) => [k, m.declared_dimensions_cm?.[k]?.toString() ?? '']))); }
    } catch (err) { setVersionError(apiErrorText(err)); } finally { setBusy(false); }
  };

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;

  return (
    <div className="space-y-6">
      <div className="border border-gray-200 bg-white rounded-lg px-4 py-3 text-sm text-gray-600">
        Importez uniquement des modèles 3D fidèles aux meubles réellement fabriqués (GLB conseillé). Chaque import crée une nouvelle version en
        brouillon ; la version publiée reste en ligne tant que la nouvelle n’est pas vérifiée et publiée. Les dimensions du fichier sont
        comparées aux dimensions réelles (tolérance 2 cm ou 3 %).
      </div>

      <Field label="Meuble concerné" htmlFor="owner">
        <select id="owner" className={`${inputCls} max-w-md`} value={ownerKey} onChange={(e) => setParams(e.target.value ? { owner: e.target.value } : {})}>
          <option value="">Choisir…</option>
          {(['product', 'chair', 'leg'] as const).map((t) => (
            <optgroup key={t} label={OWNER_LABELS[t]}>
              {owners.filter((o) => o.type === t).map((o) => <option key={`${t}:${o.id}`} value={`${t}:${o.id}`}>{o.name}</option>)}
            </optgroup>
          ))}
        </select>
      </Field>
      <ErrorBox text={error} />
      {owners.length === 0 && <Empty title="Rien à associer" text="Configurez d’abord un produit personnalisable, une chaise ou un modèle de pieds." />}

      {owner && (
        <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="space-y-6 min-w-0">
            {/* Preview */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              {selected ? (
                <model-viewer key={selected.file.url} src={selected.file.url} camera-controls auto-rotate shadow-intensity="1" exposure="1"
                  alt={`Aperçu 3D, version ${selected.version}`} style={{ width: '100%', height: 420, background: '#F5F5F3' }} />
              ) : (
                <div className="h-[420px] flex items-center justify-center text-sm text-gray-500 bg-[#F5F5F3]">Aucun modèle importé pour ce meuble.</div>
              )}
            </div>

            {/* Selected version */}
            {selected && (
              <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-base font-semibold text-gray-900">Version {selected.version}</h3>
                  {selected.status === 'published' ? <StatusPill tone="dark">Publiée</StatusPill> : selected.status === 'draft' ? <StatusPill tone="warn">Brouillon</StatusPill> : <StatusPill tone="light">Désactivée</StatusPill>}
                  <span className="text-xs text-gray-500">{selected.file.triangles.toLocaleString('fr-FR')} triangles · {selected.file.textures} textures · {((selected.file.bytes || 0) / 1024 / 1024).toFixed(1)} Mo{selected.usdz_file ? ' · USDZ (iPhone) inclus' : ''}</span>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-900 mb-2">Dimensions</p>
                  <table className="text-sm w-full max-w-lg">
                    <thead><tr className="text-left text-xs text-gray-500"><th className="py-1 font-medium" /><th className="py-1 font-medium">Fichier</th><th className="py-1 font-medium">Réelles (cm)</th></tr></thead>
                    <tbody>
                      {DIMS.map(([k, label]) => (
                        <tr key={k}>
                          <td className="py-1 text-gray-600">{label}</td>
                          <td className="py-1 text-gray-900">{selected.measured_dimensions_cm[k]} cm</td>
                          <td className="py-1"><input type="number" min={1} step="0.1" aria-label={`${label} réelle`} className={`${inputCls} w-28`}
                            value={editDims[k] ?? ''} onChange={(e) => setEditDims({ ...editDims, [k]: e.target.value })} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {selected.dimension_gaps.length > 0 ? (
                    <p className="mt-2 text-sm text-amber-800 flex items-start gap-1.5"><AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
                      Écart trop important : {selected.dimension_gaps.join(' ; ')}. Vérifiez l’échelle du fichier (mètres) ou les dimensions réelles.</p>
                  ) : selected.declared_dimensions_cm ? (
                    <p className="mt-2 text-sm text-gray-700 flex items-center gap-1.5"><CheckCircle2 size={15} /> Dimensions conformes.</p>
                  ) : null}
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">Pièces du modèle</p>
                  <p className="text-xs text-gray-500 mb-2">Indiquez à quoi correspond chaque matériau ou objet du fichier, pour que le configurateur applique les bonnes couleurs.</p>
                  <div className="border border-gray-100 rounded-lg divide-y divide-gray-100">
                    {Object.keys(parts).length === 0 && <p className="px-3 py-2 text-sm text-gray-500">Aucun nom de pièce dans le fichier.</p>}
                    {Object.entries(parts).map(([name, part]) => (
                      <div key={name} className="flex items-center gap-3 px-3 py-2">
                        <code className="text-xs text-gray-700 flex-1 truncate" title={name}>{name}</code>
                        <select aria-label={`Pièce pour ${name}`} className={`${inputCls} w-56`} value={part} onChange={(e) => setParts({ ...parts, [name]: e.target.value })}>
                          {Object.entries(PART_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <ErrorBox text={versionError} />
                <div className="flex flex-wrap gap-2 justify-end">
                  <button disabled={busy} className={btnSecondary} onClick={() => run(() => updateModel(selected.id, { parts, declared_dimensions_cm: dimsBody(editDims) }))}>Enregistrer</button>
                  {selected.status !== 'disabled' && (
                    <button disabled={busy} className={btnSecondary} onClick={() => run(() => disableModel(selected.id))}>Désactiver</button>
                  )}
                  {selected.status !== 'published' && (
                    <button disabled={busy} className={btnPrimary}
                      onClick={() => run(async () => { await updateModel(selected.id, { parts, declared_dimensions_cm: dimsBody(editDims) }); await publishModel(selected.id); })}>
                      Enregistrer et publier
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            {/* Upload */}
            <form onSubmit={upload} className="bg-white border border-gray-200 rounded-lg p-5 space-y-4">
              <h3 className="text-base font-semibold text-gray-900">Importer une nouvelle version</h3>
              <Field label="Fichier GLB ou glTF *" htmlFor="m-file" hint="60 Mo maximum. glTF : textures intégrées uniquement.">
                <input id="m-file" type="file" required accept=".glb,.gltf,model/gltf-binary,model/gltf+json" className={inputCls} onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Field>
              <Field label="Fichier USDZ (réalité augmentée iPhone)" htmlFor="m-usdz">
                <input id="m-usdz" type="file" accept=".usdz,model/vnd.usdz+zip" className={inputCls} onChange={(e) => setUsdz(e.target.files?.[0] || null)} />
              </Field>
              <fieldset>
                <legend className="block text-xs font-medium text-gray-700 mb-1.5">Dimensions réelles du meuble (cm)</legend>
                <div className="grid grid-cols-3 gap-2">
                  {DIMS.map(([k, label]) => (
                    <input key={k} type="number" min={1} step="0.1" placeholder={label} aria-label={label} className={inputCls}
                      value={declared[k]} onChange={(e) => setDeclared({ ...declared, [k]: e.target.value })} />
                  ))}
                </div>
              </fieldset>
              <ErrorBox text={uploadError} />
              <button type="submit" disabled={uploading || !file} className={`${btnPrimary} w-full inline-flex items-center justify-center gap-2`}>
                <Upload size={15} /> {uploading ? 'Analyse du fichier…' : 'Importer et analyser'}
              </button>
            </form>

            {/* Versions */}
            <div className="bg-white border border-gray-200 rounded-lg">
              <p className="px-5 pt-4 pb-2 text-sm font-medium text-gray-900">Versions</p>
              {models.length === 0 ? <p className="px-5 pb-4 text-sm text-gray-500">Aucune.</p> : (
                <ul className="divide-y divide-gray-100">
                  {models.map((m) => (
                    <li key={m.id}>
                      <button onClick={() => select(m)} className={`w-full text-left px-5 py-3 flex items-center gap-3 ${m.id === selectedId ? 'bg-gray-50' : 'hover:bg-gray-50'}`}>
                        <span className="text-sm font-medium text-gray-900">v{m.version}</span>
                        <span className="text-xs text-gray-500 flex-1">{new Date(m.created_at).toLocaleDateString('fr-FR')}</span>
                        {m.status === 'published' ? <StatusPill tone="dark">Publiée</StatusPill> : m.status === 'draft' ? <StatusPill tone="warn">Brouillon</StatusPill> : <StatusPill tone="light">Désactivée</StatusPill>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Models3D;
