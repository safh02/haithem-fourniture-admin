import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { getDeliveryZones, updateDeliveryZone, apiErrorText, type DeliveryZone } from '../../api/studio';

type Draft = { active: boolean; fee: string; delay_days_min: string; delay_days_max: string; conditions_fr: string };

const toDraft = (z: DeliveryZone): Draft => ({
  active: z.active,
  fee: z.fee ?? '',
  delay_days_min: z.delay_days_min?.toString() ?? '',
  delay_days_max: z.delay_days_max?.toString() ?? '',
  conditions_fr: z.conditions_fr ?? '',
});

const cell = 'px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-gray-900';
const fmt = (v: string | null) => (v == null ? '—' : `${Number(v).toLocaleString('fr-DZ')} DA`);

const Delivery = () => {
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [error, setError] = useState('');
  const [rowError, setRowError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getDeliveryZones().then(({ data }) => setZones(data)).catch((e) => setError(apiErrorText(e))).finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => zones.filter((z) =>
    (filter === 'all' || (filter === 'active') === z.active) &&
    (!query || `${z.code} ${z.name_fr} ${z.name_ar}`.toLowerCase().includes(query.toLowerCase()))), [zones, query, filter]);

  const startEdit = (z: DeliveryZone) => { setEditing(z.code); setDraft(toDraft(z)); setRowError(''); };

  const save = async (code: number) => {
    if (!draft) return;
    setSaving(true); setRowError('');
    try {
      const { data } = await updateDeliveryZone(code, draft as any);
      setZones((zs) => zs.map((z) => (z.code === code ? data : z)));
      setEditing(null);
    } catch (e) {
      setRowError(apiErrorText(e));
    } finally { setSaving(false); }
  };

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;
  if (error) return <div className="bg-white border border-gray-200 rounded-lg p-6 text-sm text-red-600 max-w-2xl">{error}</div>;

  const activeCount = zones.filter((z) => z.active).length;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une wilaya…"
            className="pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-white w-64 focus:outline-none focus:border-gray-900" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value as any)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
          <option value="all">Toutes ({zones.length})</option>
          <option value="active">Desservies ({activeCount})</option>
          <option value="inactive">Non desservies ({zones.length - activeCount})</option>
        </select>
        <p className="text-xs text-gray-500">Seules les wilayas desservies avec des frais sont proposées au client.</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Wilaya</th>
              <th className="px-4 py-3 font-medium">Desservie</th>
              <th className="px-4 py-3 font-medium">Frais</th>
              <th className="px-4 py-3 font-medium">Délai (jours)</th>
              <th className="px-4 py-3 font-medium">Conditions</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {shown.map((z) => {
              const isEditing = editing === z.code && draft;
              return (
                <tr key={z.code} className="border-b border-gray-100 last:border-0 align-top">
                  <td className="px-4 py-3 font-mono text-gray-500">{String(z.code).padStart(2, '0')}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{z.name_fr}</p>
                    <p className="text-xs text-gray-500" dir="rtl">{z.name_ar}</p>
                  </td>
                  {isEditing ? (
                    <>
                      <td className="px-4 py-3">
                        <input type="checkbox" aria-label="Desservie" checked={draft.active} className="w-4 h-4"
                          onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
                      </td>
                      <td className="px-4 py-3">
                        <input type="number" min={0} aria-label="Frais en DA" className={`${cell} w-28`} value={draft.fee}
                          onChange={(e) => setDraft({ ...draft, fee: e.target.value })} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input type="number" min={0} aria-label="Délai minimum" className={`${cell} w-16`} value={draft.delay_days_min}
                          onChange={(e) => setDraft({ ...draft, delay_days_min: e.target.value })} />
                        <span className="mx-1 text-gray-400">–</span>
                        <input type="number" min={0} aria-label="Délai maximum" className={`${cell} w-16`} value={draft.delay_days_max}
                          onChange={(e) => setDraft({ ...draft, delay_days_max: e.target.value })} />
                      </td>
                      <td className="px-4 py-3">
                        <input aria-label="Conditions" className={`${cell} w-56`} value={draft.conditions_fr}
                          onChange={(e) => setDraft({ ...draft, conditions_fr: e.target.value })} />
                        {rowError && <p className="text-xs text-red-600 mt-1.5 max-w-xs">{rowError}</p>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <button onClick={() => setEditing(null)} className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900">Annuler</button>
                        <button onClick={() => save(z.code)} disabled={saving}
                          className="px-3 py-1.5 bg-[#1D1D1B] text-white rounded-lg text-xs font-medium disabled:opacity-60">Enregistrer</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${z.active ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                          {z.active ? 'Oui' : 'Non'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-900">{fmt(z.fee)}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {z.delay_days_min != null || z.delay_days_max != null ? `${z.delay_days_min ?? '?'} – ${z.delay_days_max ?? '?'}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{z.conditions_fr || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => startEdit(z)} disabled={editing !== null}
                          className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 hover:border-gray-900 disabled:opacity-40">Modifier</button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Delivery;
