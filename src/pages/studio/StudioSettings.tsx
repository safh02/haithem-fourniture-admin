import { useEffect, useState } from 'react';
import { getStudioSettings, updateStudioSettings, apiErrorText } from '../../api/studio';

const METHODS = [
  { code: 'baridimob', label: 'BaridiMob', fields: [['rip', 'RIP']] },
  { code: 'ccp', label: 'CCP', fields: [['account', 'Numéro de compte CCP'], ['key', 'Clé'], ['holder', 'Titulaire']] },
  { code: 'virement', label: 'Virement bancaire', fields: [['bank', 'Banque'], ['rib', 'RIB'], ['holder', 'Titulaire']] },
  { code: 'cash', label: 'Espèces à la livraison (solde)', fields: [] },
] as const;

const input = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-gray-900';
const labelCls = 'block text-xs font-medium text-gray-700 mb-1.5';

const StudioSettingsPage = () => {
  const [form, setForm] = useState({
    whatsapp_number: '', default_deposit_percent: '',
    estimate_disclaimer_fr: '', estimate_disclaimer_ar: '',
    enabled_payment_methods: [] as string[],
    payment_instructions: {} as Record<string, Record<string, string>>,
  });
  const [provider, setProvider] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getStudioSettings()
      .then(({ data }) => { setProvider(data.online_payment_provider || null); setForm({
        whatsapp_number: data.whatsapp_number || '',
        default_deposit_percent: data.default_deposit_percent ?? '',
        estimate_disclaimer_fr: data.estimate_disclaimer_fr || '',
        estimate_disclaimer_ar: data.estimate_disclaimer_ar || '',
        enabled_payment_methods: data.enabled_payment_methods || [],
        payment_instructions: data.payment_instructions || {},
      }); })
      .catch((e) => setMessage({ ok: false, text: apiErrorText(e) }))
      .finally(() => setLoading(false));
  }, []);

  const toggleMethod = (code: string) => setForm((f) => ({
    ...f,
    enabled_payment_methods: f.enabled_payment_methods.includes(code)
      ? f.enabled_payment_methods.filter((m) => m !== code)
      : [...f.enabled_payment_methods, code],
  }));

  const setInstruction = (code: string, key: string, value: string) => setForm((f) => ({
    ...f,
    payment_instructions: { ...f.payment_instructions, [code]: { ...(f.payment_instructions[code] || {}), [key]: value } },
  }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setMessage(null);
    try {
      await updateStudioSettings(form as any);
      setMessage({ ok: true, text: 'Réglages enregistrés.' });
    } catch (err) {
      setMessage({ ok: false, text: apiErrorText(err) });
    } finally { setSaving(false); }
  };

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;

  return (
    <form onSubmit={save} className="max-w-2xl space-y-5">
      <section className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Contact & acompte</h2>
        <div>
          <label className={labelCls} htmlFor="wa">Numéro WhatsApp (format international, chiffres uniquement)</label>
          <input id="wa" className={input} dir="ltr" inputMode="numeric" placeholder="213XXXXXXXXX"
            value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value.replace(/\D/g, '') })} />
          <p className="text-xs text-gray-500 mt-1">Utilisé pour le message WhatsApp prérempli du configurateur.</p>
        </div>
        <div>
          <label className={labelCls} htmlFor="dep">Acompte par défaut (%)</label>
          <input id="dep" type="number" min={0} max={100} step="0.5" className={`${input} max-w-[140px]`}
            value={form.default_deposit_percent} onChange={(e) => setForm({ ...form, default_deposit_percent: e.target.value })} />
          <p className="text-xs text-gray-500 mt-1">Peut être modifié par produit (phase 4) et par devis (phase 9).</p>
        </div>
      </section>

      <section className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Paiement manuel</h2>
        <p className="text-sm text-gray-500 -mt-2">Ces coordonnées seront affichées au client après validation de son devis.</p>
        {METHODS.map((m) => {
          const on = form.enabled_payment_methods.includes(m.code);
          return (
            <div key={m.code} className="border border-gray-200 rounded-lg p-4">
              <label className="flex items-center gap-2.5 text-sm font-medium text-gray-900 cursor-pointer">
                <input type="checkbox" checked={on} onChange={() => toggleMethod(m.code)} className="w-4 h-4" />
                {m.label}
              </label>
              {on && m.fields.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-3 mt-4">
                  {m.fields.map(([key, label]) => (
                    <div key={key}>
                      <label className={labelCls}>{label}</label>
                      <input className={input} dir="ltr" value={form.payment_instructions[m.code]?.[key] || ''}
                        onChange={(e) => setInstruction(m.code, key, e.target.value)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div className="border border-gray-200 rounded-lg p-4 space-y-2">
          <p className="text-sm font-medium text-gray-900">Paiement en ligne</p>
          {[['cib', 'Carte CIB'], ['edahabia', 'Carte Edahabia']].map(([code, label]) => (
            <label key={code} className={`flex items-center gap-2.5 text-sm ${provider ? 'text-gray-900 cursor-pointer' : 'text-gray-400'}`}>
              <input type="checkbox" className="w-4 h-4" disabled={!provider} checked={!!provider && form.enabled_payment_methods.includes(code)} onChange={() => toggleMethod(code)} />
              {label}
            </label>
          ))}
          <p className="text-xs text-gray-500">
            {provider
              ? `Prestataire configuré sur le serveur : ${provider}. Un paiement n’est confirmé que par la notification signée de la banque.`
              : 'Désactivé : il faut un contrat marchand (SATIM ou prestataire agréé, ex. Chargily) et sa clé secrète sur le serveur. Aucun paiement n’est simulé.'}
          </p>
        </div>
      </section>

      <section className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Mention « prix estimatif »</h2>
        <div>
          <label className={labelCls} htmlFor="dfr">Français</label>
          <textarea id="dfr" rows={2} className={input} placeholder="Prix estimatif, confirmé après validation du devis par Haithem Furniture."
            value={form.estimate_disclaimer_fr} onChange={(e) => setForm({ ...form, estimate_disclaimer_fr: e.target.value })} />
        </div>
        <div>
          <label className={labelCls} htmlFor="dar">العربية</label>
          <textarea id="dar" rows={2} dir="rtl" className={input}
            value={form.estimate_disclaimer_ar} onChange={(e) => setForm({ ...form, estimate_disclaimer_ar: e.target.value })} />
        </div>
      </section>

      <div className="flex items-center gap-4">
        <button type="submit" disabled={saving}
          className="px-5 py-2.5 bg-[#1D1D1B] text-white rounded-lg text-sm font-medium hover:bg-[#3F3F3F] disabled:opacity-60 transition-colors">
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        {message && <p role="status" className={`text-sm ${message.ok ? 'text-gray-700' : 'text-red-600'}`}>{message.text}</p>}
      </div>
    </form>
  );
};

export default StudioSettingsPage;
