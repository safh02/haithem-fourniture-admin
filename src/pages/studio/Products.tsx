import { useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Trash2, Pencil, Box } from 'lucide-react';
import {
  listStudioProducts, getStudioProduct, saveStudioProduct, addDimension, updateDimension, deleteDimension, setProductCompat,
  getStudioMeta, listLibrary, apiErrorText,
  type StudioProductRow, type StudioProductDetail, type StudioMeta, type ConfiguratorType, type Dimension, type Compat,
  type Material, type Leg, type ChairModel,
} from '../../api/studio';
import {
  inputCls, btnPrimary, btnSecondary, btnSmall, Field, ErrorBox, Thumb, Empty, StatusPill, money, signedMoney, TYPE_LABELS, SHAPE_LABELS,
} from './ui';

/* ───────────── List ───────────── */

const ProductList = () => {
  const [rows, setRows] = useState<StudioProductRow[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listStudioProducts().then(({ data }) => setRows(data)).catch((e) => setError(apiErrorText(e))).finally(() => setLoading(false));
  }, []);

  const shown = rows.filter((r) => !query || r.name_fr.toLowerCase().includes(query.toLowerCase()));

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un produit du catalogue…"
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white w-72 focus:outline-none focus:border-gray-900" />
        <p className="text-xs text-gray-500">Seuls les produits activés ici affichent « Personnaliser mon meuble » sur le site.</p>
      </div>
      <ErrorBox text={error} />
      {rows.length === 0 ? (
        <Empty title="Aucun produit dans le catalogue" text="Ajoutez d’abord vos produits dans la page « Produits » du dashboard." />
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100">
                <th className="px-4 py-3 font-medium">Produit</th><th className="px-4 py-3 font-medium">Configurateur</th>
                <th className="px-4 py-3 font-medium">Prix de base</th><th className="px-4 py-3 font-medium">Dimensions</th>
                <th className="px-4 py-3 font-medium">Options</th><th className="px-4 py-3 font-medium">3D</th>
                <th className="px-4 py-3 font-medium">Personnalisation</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.product_id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Thumb file={r.images?.[0]} alt={r.name_fr} />
                      <div>
                        <p className="font-medium text-gray-900">{r.name_fr}</p>
                        <p className="text-xs text-gray-500">{r.category_name || '—'}{r.catalogue_status !== 'published' && ' · brouillon dans le catalogue'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.configurator_type ? TYPE_LABELS[r.configurator_type] : '—'}</td>
                  <td className="px-4 py-3 text-gray-900">{money(r.base_price)}</td>
                  <td className="px-4 py-3 text-gray-600">{r.ds_product_id ? r.dimension_count : '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{r.ds_product_id ? r.option_count : '—'}</td>
                  <td className="px-4 py-3">{r.has_3d ? <StatusPill tone="dark">Publié</StatusPill> : <span className="text-gray-400">—</span>}</td>
                  <td className="px-4 py-3">
                    {!r.ds_product_id ? <StatusPill tone="light">Non configuré</StatusPill> : r.enabled ? <StatusPill tone="dark">Activée</StatusPill> : <StatusPill tone="warn">En préparation</StatusPill>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/studio/produits/${r.product_id}`} className={btnSmall}>{r.ds_product_id ? 'Gérer' : 'Configurer'}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ───────────── Detail ───────────── */

const num = (v: any) => (v === null || v === undefined ? '' : String(Number(v)));

type DimForm = Record<string, string | boolean>;
const DIM_FIELDS = ['length', 'depth', 'height'] as const;
const DIM_LABEL = { length: 'Longueur', depth: 'Profondeur', height: 'Hauteur' };
const emptyDim = (): DimForm => ({
  kind: 'preset', label_fr: '', label_ar: '', price_delta: '0', price_per_10cm: '0', max_chairs: '', sort_order: '0', active: true,
  ...Object.fromEntries(DIM_FIELDS.flatMap((d) => [[`${d}_cm`, ''], [`${d}_min_cm`, ''], [`${d}_max_cm`, ''], [`${d}_step_cm`, '']])),
});
const dimToForm = (d: Dimension): DimForm => Object.fromEntries(Object.entries({ ...emptyDim(), ...d }).map(([k, v]) =>
  [k, typeof v === 'boolean' ? v : v === null ? '' : String(k.includes('price') ? Number(v) : v)]));

const dimSummary = (d: Dimension) => {
  const r = (d2: typeof DIM_FIELDS[number]) => {
    const fixed = (d as any)[`${d2}_cm`];
    const mn = (d as any)[`${d2}_min_cm`], mx = (d as any)[`${d2}_max_cm`], st = (d as any)[`${d2}_step_cm`];
    if (mn != null && mx != null) return `${mn}–${mx}${st ? ` (pas ${st})` : ''}`;
    return fixed ?? '—';
  };
  return `${r('length')} × ${r('depth')} × ${r('height')} cm`;
};

const ProductDetail = () => {
  const { productId } = useParams();
  const id = Number(productId);
  const navigate = useNavigate();
  const [p, setP] = useState<StudioProductDetail | null>(null);
  const [meta, setMeta] = useState<StudioMeta | null>(null);
  const [lib, setLib] = useState<{ materials: Material[]; legs: Leg[]; chairs: ChairModel[] }>({ materials: [], legs: [], chairs: [] });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // general form
  const [general, setGeneral] = useState<Record<string, any>>({});
  const [savingGeneral, setSavingGeneral] = useState(false);
  // dimensions
  const [dimForm, setDimForm] = useState<DimForm | null>(null);
  const [dimEditing, setDimEditing] = useState<number | 'new' | null>(null);
  const [dimError, setDimError] = useState('');
  // compatibility
  const [compat, setCompat] = useState<Compat[]>([]);
  const [compatError, setCompatError] = useState('');
  const [savingCompat, setSavingCompat] = useState(false);

  const apply = (d: StudioProductDetail) => {
    setP(d);
    setCompat(d.compatibility.map((c) => ({ ...c, price_override: c.price_override == null ? '' : String(Number(c.price_override)) })));
    setGeneral({
      configurator_type: d.configurator_type || '',
      base_price: num(d.base_price), lead_time_days_min: num(d.lead_time_days_min), lead_time_days_max: num(d.lead_time_days_max),
      deposit_percent: num(d.deposit_percent),
      shapes: d.rules?.shapes || [], nesting_counts: d.rules?.nesting_counts || [],
      min_chairs: d.rules?.min_chairs ?? '', default_chairs: d.rules?.default_chairs ?? '', sold_separately: d.rules?.sold_separately ?? true,
    });
  };

  useEffect(() => {
    Promise.all([getStudioProduct(id), getStudioMeta(), listLibrary<Material>('materials'), listLibrary<Leg>('legs'), listLibrary<ChairModel>('chairs')])
      .then(([d, m, mats, legs, chairs]) => { apply(d.data); setMeta(m.data); setLib({ materials: mats.data, legs: legs.data, chairs: chairs.data }); })
      .catch((e) => setError(apiErrorText(e)));
  }, [id]);

  const type = (general.configurator_type || p?.configurator_type) as ConfiguratorType | '';
  const slots = useMemo(() => (meta && type ? meta.slots[type] : {}), [meta, type]);

  if (error && !p) return <ErrorBox text={error} />;
  if (!p || !meta) return <p className="text-sm text-gray-500">Chargement…</p>;

  const flash = (t: string) => { setMessage(t); setTimeout(() => setMessage(''), 2500); };

  const saveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGeneral(true); setError('');
    const rules: Record<string, any> = {};
    if (type && type !== 'sofa') rules.shapes = general.shapes;
    if (type === 'nesting_tables') rules.nesting_counts = general.nesting_counts;
    if (type === 'dining') {
      if (general.min_chairs !== '') rules.min_chairs = Number(general.min_chairs);
      if (general.default_chairs !== '') rules.default_chairs = Number(general.default_chairs);
      rules.sold_separately = !!general.sold_separately;
    }
    try {
      const { data } = await saveStudioProduct(id, {
        configurator_type: general.configurator_type, base_price: general.base_price,
        lead_time_days_min: general.lead_time_days_min, lead_time_days_max: general.lead_time_days_max,
        deposit_percent: general.deposit_percent, rules,
      });
      apply(data); flash('Informations enregistrées.');
    } catch (err) { setError(apiErrorText(err)); } finally { setSavingGeneral(false); }
  };

  const toggleEnabled = async () => {
    setError('');
    try { const { data } = await saveStudioProduct(id, { enabled: !p.enabled }); apply(data); flash(data.enabled ? 'Personnalisation activée.' : 'Personnalisation désactivée.'); }
    catch (err) { setError(apiErrorText(err)); }
  };

  const saveDim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dimForm) return;
    setDimError('');
    const body: Record<string, any> = { ...dimForm };
    try {
      if (dimEditing === 'new') await addDimension(id, body);
      else if (typeof dimEditing === 'number') await updateDimension(dimEditing, body);
      apply((await getStudioProduct(id)).data);
      setDimEditing(null); setDimForm(null);
    } catch (err) { setDimError(apiErrorText(err)); }
  };

  const removeDim = async (d: Dimension) => {
    if (!confirm('Supprimer cette dimension ? Les configurations déjà enregistrées en gardent une copie.')) return;
    try { await deleteDimension(d.id); apply((await getStudioProduct(id)).data); } catch (err) { setError(apiErrorText(err)); }
  };

  const refKey = (kind: string) => (kind === 'material' ? 'material_id' : kind === 'leg' ? 'leg_id' : 'compatible_chair_model_id') as keyof Compat;
  const isOn = (slot: string, kind: string, refId: number) => compat.some((c) => c.slot === slot && c[refKey(kind)] === refId);
  const toggleCompat = (slot: string, kind: string, refId: number) => setCompat((cs) => (isOn(slot, kind, refId)
    ? cs.filter((c) => !(c.slot === slot && c[refKey(kind)] === refId))
    : [...cs, { slot, [refKey(kind)]: refId, price_override: '' }]));
  const setOverride = (slot: string, kind: string, refId: number, v: string) =>
    setCompat((cs) => cs.map((c) => (c.slot === slot && c[refKey(kind)] === refId ? { ...c, price_override: v } : c)));

  const saveCompat = async () => {
    setSavingCompat(true); setCompatError('');
    const items = compat.map((c) => ({ slot: c.slot, material_id: c.material_id, leg_id: c.leg_id,
      chair_model_id: c.compatible_chair_model_id, price_override: c.price_override }));
    try { const { data } = await setProductCompat(id, items); apply(data); flash('Options compatibles enregistrées.'); }
    catch (err) { setCompatError(apiErrorText(err)); } finally { setSavingCompat(false); }
  };

  const optionsFor = (def: { kind: string; categories?: string[] }) =>
    def.kind === 'material' ? lib.materials.filter((m) => def.categories?.includes(m.category))
      : def.kind === 'leg' ? lib.legs : lib.chairs;
  const basePriceOf = (def: { kind: string }, x: any) => (def.kind === 'chair' ? money(x.base_price) : signedMoney(x.price_delta));

  const configured = !!p.ds_product_id;

  return (
    <div className="max-w-5xl space-y-6">
      <button onClick={() => navigate('/studio/produits')} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft size={15} /> Tous les produits
      </button>

      <div className="flex flex-wrap items-center gap-4">
        <Thumb file={p.images?.[0]} size={64} alt={p.name_fr} />
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold tracking-[-0.03em] text-gray-900">{p.name_fr}</h2>
          <p className="text-sm text-gray-500">{p.category_name || '—'} · prix catalogue {money(p.catalogue_price)}{p.catalogue_status !== 'published' && ' · brouillon dans le catalogue'}</p>
        </div>
        {configured && (
          <div className="flex items-center gap-3">
            {p.enabled ? <StatusPill tone="dark">Personnalisation activée</StatusPill> : <StatusPill tone="warn">En préparation</StatusPill>}
            <button onClick={toggleEnabled} className={p.enabled ? btnSecondary : btnPrimary}>{p.enabled ? 'Désactiver' : 'Activer la personnalisation'}</button>
          </div>
        )}
      </div>

      {message && <p role="status" className="text-sm text-gray-700 flex items-center gap-1.5"><Check size={14} /> {message}</p>}
      <ErrorBox text={error} />
      {configured && !p.enabled && !!p.missing_for_enable?.length && (
        <div className="border border-amber-200 bg-amber-50 rounded-lg px-4 py-3 text-sm text-amber-900">
          Pour activer la personnalisation, il manque : {p.missing_for_enable.join(', ')}.
        </div>
      )}

      {/* 1. General */}
      <form onSubmit={saveGeneral} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-base font-semibold text-gray-900">1. Informations générales</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Type de configurateur *" htmlFor="g-type" className="sm:col-span-3"
            hint={configured && p.compatibility.length ? 'Pour changer de type, retirez d’abord les options compatibles.' : undefined}>
            <select id="g-type" required className={inputCls} value={general.configurator_type}
              onChange={(e) => setGeneral({ ...general, configurator_type: e.target.value })}>
              <option value="">Choisir…</option>
              {meta.types.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
            </select>
          </Field>
          <Field label="Prix de base (DA)" htmlFor="g-price" hint={type === 'dining' ? 'Prix de la table seule, chaises en plus.' : type === 'nesting_tables' ? 'Prix d’une table de l’ensemble ; chaque taille ajoute son supplément.' : 'Prix dans la plus petite dimension, options incluses.'}>
            <input id="g-price" type="number" min={0} step="100" className={inputCls} value={general.base_price} onChange={(e) => setGeneral({ ...general, base_price: e.target.value })} />
          </Field>
          <Field label="Délai de fabrication (jours)" htmlFor="g-lead">
            <div className="flex items-center gap-2">
              <input id="g-lead" aria-label="Délai minimum" type="number" min={0} className={inputCls} value={general.lead_time_days_min} onChange={(e) => setGeneral({ ...general, lead_time_days_min: e.target.value })} />
              <span className="text-gray-400">–</span>
              <input aria-label="Délai maximum" type="number" min={0} className={inputCls} value={general.lead_time_days_max} onChange={(e) => setGeneral({ ...general, lead_time_days_max: e.target.value })} />
            </div>
          </Field>
          <Field label="Acompte spécifique (%)" htmlFor="g-dep" hint="Vide = acompte par défaut des réglages.">
            <input id="g-dep" type="number" min={0} max={100} step="0.5" className={inputCls} value={general.deposit_percent} onChange={(e) => setGeneral({ ...general, deposit_percent: e.target.value })} />
          </Field>
        </div>

        {type && type !== 'sofa' && (
          <fieldset>
            <legend className="block text-xs font-medium text-gray-700 mb-1.5">Formes de plateau proposées</legend>
            <div className="flex flex-wrap gap-2">
              {meta.shapes.map((s) => {
                const on = general.shapes?.includes(s);
                return (
                  <button type="button" key={s} aria-pressed={on}
                    onClick={() => setGeneral({ ...general, shapes: on ? general.shapes.filter((x: string) => x !== s) : [...(general.shapes || []), s] })}
                    className={`text-sm rounded-full border px-3 py-1.5 ${on ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'}`}>
                    {SHAPE_LABELS[s] || s}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        {type === 'nesting_tables' && (
          <fieldset>
            <legend className="block text-xs font-medium text-gray-700 mb-1.5">Nombre de tables dans l’ensemble</legend>
            <div className="flex gap-2">
              {[2, 3, 4].map((n) => {
                const on = general.nesting_counts?.includes(n);
                return (
                  <button type="button" key={n} aria-pressed={on}
                    onClick={() => setGeneral({ ...general, nesting_counts: on ? general.nesting_counts.filter((x: number) => x !== n) : [...(general.nesting_counts || []), n] })}
                    className={`text-sm rounded-full border px-3.5 py-1.5 ${on ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700'}`}>{n} tables</button>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 mt-1.5">Chaque table de l’ensemble a sa propre taille : ajoutez une dimension par table (la plus grande en premier). Sans choix, 2 à 4 tables selon les dimensions.</p>
          </fieldset>
        )}
        {type === 'dining' && (
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Chaises minimum (ensemble)" htmlFor="g-minc"><input id="g-minc" type="number" min={0} max={20} className={inputCls} value={general.min_chairs} onChange={(e) => setGeneral({ ...general, min_chairs: e.target.value })} /></Field>
            <Field label="Chaises par défaut" htmlFor="g-defc" hint="Le maximum dépend de la dimension choisie."><input id="g-defc" type="number" min={0} max={20} className={inputCls} value={general.default_chairs} onChange={(e) => setGeneral({ ...general, default_chairs: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm text-gray-700 sm:mt-6">
              <input type="checkbox" checked={!!general.sold_separately} onChange={(e) => setGeneral({ ...general, sold_separately: e.target.checked })} />
              Table seule ou chaises seules autorisées
            </label>
          </div>
        )}
        <div className="flex justify-end">
          <button type="submit" disabled={savingGeneral || !general.configurator_type} className={btnPrimary}>
            {savingGeneral ? 'Enregistrement…' : configured ? 'Enregistrer' : 'Créer la configuration'}
          </button>
        </div>
      </form>

      {configured && (
        <>
          {/* 2. Dimensions */}
          <section className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-gray-900">2. Dimensions autorisées</h3>
              <button onClick={() => { setDimEditing('new'); setDimForm(emptyDim()); setDimError(''); }} disabled={dimEditing !== null} className={btnSmall}>+ Ajouter une dimension</button>
            </div>
            {p.dimensions.length === 0 && dimEditing === null && <p className="text-sm text-gray-500">Aucune dimension. Ajoutez les tailles que vous fabriquez réellement.</p>}
            <div className="divide-y divide-gray-100">
              {p.dimensions.map((d) => (
                <div key={d.id} className={`flex flex-wrap items-center gap-3 py-3 ${d.active ? '' : 'opacity-60'}`}>
                  <StatusPill tone="light">{d.kind === 'preset' ? 'Prédéfinie' : 'Sur mesure'}</StatusPill>
                  <p className="text-sm font-medium text-gray-900 min-w-[180px]">{d.label_fr || dimSummary(d)}</p>
                  <p className="text-sm text-gray-600 flex-1">{dimSummary(d)}{d.max_chairs != null && ` · ${d.max_chairs} chaises max.`}</p>
                  <p className="text-sm text-gray-900">{signedMoney(d.price_delta)}{Number(d.price_per_10cm) > 0 && ` · +${Number(d.price_per_10cm).toLocaleString('fr-DZ')} DA / 10 cm`}</p>
                  <button className={`${btnSmall} inline-flex items-center gap-1`} disabled={dimEditing !== null}
                    onClick={() => { setDimEditing(d.id); setDimForm(dimToForm(d)); setDimError(''); }}><Pencil size={12} /> Modifier</button>
                  <button aria-label="Supprimer la dimension" className="p-1.5 text-gray-400 hover:text-red-600" onClick={() => removeDim(d)}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            {dimEditing !== null && dimForm && (
              <form onSubmit={saveDim} className="mt-4 border border-gray-200 rounded-lg p-4 space-y-4 bg-gray-50">
                <div className="flex gap-2">
                  {(['preset', 'range'] as const).map((k) => (
                    <button type="button" key={k} aria-pressed={dimForm.kind === k} onClick={() => setDimForm({ ...dimForm, kind: k })}
                      className={`text-sm rounded-full border px-3 py-1.5 ${dimForm.kind === k ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700'}`}>
                      {k === 'preset' ? 'Taille prédéfinie' : 'Plage sur mesure'}
                    </button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Libellé (FR)" htmlFor="d-lfr"><input id="d-lfr" className={inputCls} placeholder="ex. 6 personnes" value={dimForm.label_fr as string} onChange={(e) => setDimForm({ ...dimForm, label_fr: e.target.value })} /></Field>
                  <Field label="Libellé (AR)" htmlFor="d-lar"><input id="d-lar" dir="rtl" className={inputCls} value={dimForm.label_ar as string} onChange={(e) => setDimForm({ ...dimForm, label_ar: e.target.value })} /></Field>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {DIM_FIELDS.map((d) => dimForm.kind === 'preset' ? (
                    <Field key={d} label={`${DIM_LABEL[d]} (cm)${d !== 'height' ? ' *' : ''}`} htmlFor={`d-${d}`}>
                      <input id={`d-${d}`} type="number" min={1} className={inputCls} value={dimForm[`${d}_cm`] as string} onChange={(e) => setDimForm({ ...dimForm, [`${d}_cm`]: e.target.value })} />
                    </Field>
                  ) : (
                    <fieldset key={d}>
                      <legend className="block text-xs font-medium text-gray-700 mb-1.5">{DIM_LABEL[d]} (cm){d === 'length' ? ' *' : ''}</legend>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['min', 'max', 'step'] as const).map((s) => (
                          <input key={s} type="number" min={1} aria-label={`${DIM_LABEL[d]} ${s}`} placeholder={{ min: 'min', max: 'max', step: 'pas' }[s]}
                            className={inputCls} value={dimForm[`${d}_${s}_cm`] as string} onChange={(e) => setDimForm({ ...dimForm, [`${d}_${s}_cm`]: e.target.value })} />
                        ))}
                      </div>
                      <input type="number" min={1} aria-label={`${DIM_LABEL[d]} fixe`} placeholder="ou valeur fixe" className={`${inputCls} mt-1.5`}
                        value={dimForm[`${d}_cm`] as string} onChange={(e) => setDimForm({ ...dimForm, [`${d}_cm`]: e.target.value })} />
                    </fieldset>
                  ))}
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <Field label="Supplément (DA)" htmlFor="d-pd"><input id="d-pd" type="number" step="100" className={inputCls} value={dimForm.price_delta as string} onChange={(e) => setDimForm({ ...dimForm, price_delta: e.target.value })} /></Field>
                  {dimForm.kind === 'range' && (
                    <Field label="Prix par 10 cm de longueur au-delà du minimum (DA)" htmlFor="d-p10"><input id="d-p10" type="number" min={0} step="100" className={inputCls} value={dimForm.price_per_10cm as string} onChange={(e) => setDimForm({ ...dimForm, price_per_10cm: e.target.value })} /></Field>
                  )}
                  {type === 'dining' && (
                    <Field label="Chaises maximum à cette taille" htmlFor="d-mc"><input id="d-mc" type="number" min={0} max={20} className={inputCls} value={dimForm.max_chairs as string} onChange={(e) => setDimForm({ ...dimForm, max_chairs: e.target.value })} /></Field>
                  )}
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={!!dimForm.active} onChange={(e) => setDimForm({ ...dimForm, active: e.target.checked })} /> Proposée aux clients</label>
                <ErrorBox text={dimError} />
                <div className="flex justify-end gap-2">
                  <button type="button" className={btnSecondary} onClick={() => { setDimEditing(null); setDimForm(null); }}>Annuler</button>
                  <button type="submit" className={btnPrimary}>Enregistrer la dimension</button>
                </div>
              </form>
            )}
          </section>

          {/* 3. Compatible options */}
          <section className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
            <div>
              <h3 className="text-base font-semibold text-gray-900">3. Options compatibles</h3>
              <p className="text-sm text-gray-500 mt-1">Ne cochez que ce que vous pouvez réellement fabriquer pour ce modèle. Le supplément spécifique remplace celui de la bibliothèque.</p>
            </div>
            {Object.entries(slots).map(([slot, def]) => {
              const options = optionsFor(def);
              return (
                <div key={slot}>
                  <p className="text-sm font-medium text-gray-900 mb-2">{def.label}</p>
                  {options.length === 0 ? (
                    <p className="text-sm text-amber-700">Aucune option dans la bibliothèque. Ajoutez-en dans « {def.kind === 'material' ? 'Matières & couleurs' : def.kind === 'leg' ? 'Pieds' : 'Chaises'} ».</p>
                  ) : (
                    <div className="border border-gray-100 rounded-lg divide-y divide-gray-100">
                      {options.map((x: any) => {
                        const on = isOn(slot, def.kind, x.id);
                        const c = compat.find((cc) => cc.slot === slot && cc[refKey(def.kind)] === x.id);
                        return (
                          <div key={x.id} className="flex items-center gap-3 px-3 py-2">
                            <input type="checkbox" id={`c-${slot}-${x.id}`} checked={on} onChange={() => toggleCompat(slot, def.kind, x.id)} />
                            <Thumb file={x.photo} color={x.color_hex} size={32} alt="" />
                            <label htmlFor={`c-${slot}-${x.id}`} className="flex-1 text-sm text-gray-900 cursor-pointer">{x.name_fr}</label>
                            <span className="text-xs text-gray-500 w-28 text-right">{basePriceOf(def, x)}</span>
                            <input type="number" step="100" disabled={!on} aria-label={`Supplément spécifique pour ${x.name_fr}`} placeholder="supplément spécifique"
                              className={`${inputCls} w-44 disabled:opacity-40`} value={(c?.price_override as string) ?? ''}
                              onChange={(e) => setOverride(slot, def.kind, x.id, e.target.value)} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            <ErrorBox text={compatError} />
            <div className="flex justify-end">
              <button onClick={saveCompat} disabled={savingCompat} className={btnPrimary}>{savingCompat ? 'Enregistrement…' : 'Enregistrer les options'}</button>
            </div>
          </section>

          {/* 4. 3D */}
          <section className="bg-white rounded-lg border border-gray-200 p-6 flex flex-wrap items-center gap-4">
            <div className="flex-1">
              <h3 className="text-base font-semibold text-gray-900">4. Modèle 3D</h3>
              <p className="text-sm text-gray-500 mt-1">Facultatif pour activer la personnalisation : sans modèle 3D publié, le client voit vos photos réelles.</p>
            </div>
            <Link to={`/studio/modeles-3d?owner=product:${p.ds_product_id}`} className={`${btnSecondary} inline-flex items-center gap-2`}><Box size={15} /> Gérer le modèle 3D</Link>
          </section>
        </>
      )}
    </div>
  );
};

const Products = () => (
  <Routes>
    <Route index element={<ProductList />} />
    <Route path=":productId" element={<ProductDetail />} />
  </Routes>
);

export default Products;
