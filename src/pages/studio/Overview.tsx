import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { getStudioSettings, getDeliveryZones, apiErrorText, type StudioSettings, type DeliveryZone } from '../../api/studio';

const Overview = () => {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getStudioSettings(), getDeliveryZones()])
      .then(([s, z]) => { setSettings(s.data); setZones(z.data); })
      .catch((e) => setError(apiErrorText(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;
  if (error) return <div className="bg-white border border-gray-200 rounded-lg p-6 text-sm text-red-600 max-w-2xl">{error}</div>;

  const activeZones = zones.filter((z) => z.active).length;
  const steps = [
    { done: !!settings?.whatsapp_number, label: 'Numéro WhatsApp', to: '/studio/reglages' },
    { done: settings?.default_deposit_percent != null, label: 'Acompte par défaut', to: '/studio/reglages' },
    { done: (settings?.enabled_payment_methods?.length || 0) > 0, label: 'Au moins une méthode de paiement', to: '/studio/reglages' },
    { done: activeZones > 0, label: `Wilayas desservies (${activeZones}/${zones.length})`, to: '/studio/livraison' },
    { done: false, label: 'Produits personnalisables (phase 4)', to: '/studio/produits' },
    { done: false, label: 'Matières, pieds et chaises (phase 4)', to: '/studio/matieres' },
  ];

  return (
    <div className="max-w-2xl">
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-5 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Mise en place</h2>
          <p className="text-sm text-gray-500 mt-1">
            {steps.filter((s) => s.done).length} / {steps.length} étapes terminées. Le configurateur reste caché sur le site tant qu'aucun produit n'est activé.
          </p>
        </div>
        <ul>
          {steps.map((s) => (
            <li key={s.label} className="border-b border-gray-100 last:border-0">
              <Link to={s.to} className="flex items-center gap-3 px-6 py-3.5 hover:bg-gray-50 transition-colors">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${s.done ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-400'}`}>
                  {s.done ? <Check size={13} /> : <Minus size={13} />}
                </span>
                <span className={`text-sm ${s.done ? 'text-gray-900' : 'text-gray-600'}`}>{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Overview;
