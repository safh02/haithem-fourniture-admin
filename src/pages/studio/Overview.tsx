import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import {
  getStudioSettings, getDeliveryZones, listStudioProducts, listLibrary, apiErrorText,
  type StudioSettings, type DeliveryZone, type StudioProductRow,
} from '../../api/studio';

const Overview = () => {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [products, setProducts] = useState<StudioProductRow[]>([]);
  const [libCount, setLibCount] = useState({ materials: 0, legs: 0, chairs: 0 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getStudioSettings(), getDeliveryZones(), listStudioProducts(), listLibrary('materials'), listLibrary('legs'), listLibrary('chairs')])
      .then(([s, z, p, m, l, c]) => {
        setSettings(s.data); setZones(z.data); setProducts(p.data);
        setLibCount({ materials: m.data.length, legs: l.data.length, chairs: c.data.length });
      })
      .catch((e) => setError(apiErrorText(e)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-gray-500">Chargement…</p>;
  if (error) return <div className="bg-white border border-gray-200 rounded-lg p-6 text-sm text-red-600 max-w-2xl">{error}</div>;

  const activeZones = zones.filter((z) => z.active).length;
  const enabledProducts = products.filter((p) => p.enabled).length;
  const steps = [
    { done: !!settings?.whatsapp_number, label: 'Numéro WhatsApp', to: '/studio/reglages' },
    { done: settings?.default_deposit_percent != null, label: 'Acompte par défaut', to: '/studio/reglages' },
    { done: (settings?.enabled_payment_methods?.length || 0) > 0, label: 'Au moins une méthode de paiement', to: '/studio/reglages' },
    { done: activeZones > 0, label: `Wilayas desservies (${activeZones}/${zones.length})`, to: '/studio/livraison' },
    { done: libCount.materials > 0, label: `Matières & couleurs (${libCount.materials})`, to: '/studio/matieres' },
    { done: libCount.legs > 0 || libCount.chairs > 0, label: `Pieds (${libCount.legs}) et chaises (${libCount.chairs})`, to: '/studio/pieds' },
    { done: enabledProducts > 0, label: `Produits personnalisables activés (${enabledProducts})`, to: '/studio/produits' },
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
