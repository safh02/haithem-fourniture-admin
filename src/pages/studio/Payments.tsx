import {useAuth} from '../../context/AuthContext';
import {can} from '../../context/permissions';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import {
  listPayments, acceptPayment, rejectPayment, fetchProof, apiErrorText, type PaymentRow, type PaymentStatus,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, btnSmall, money, Field, ErrorBox, Empty, StatusPill } from './ui';

const date = (d: string) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const PAY_STATUS: Record<PaymentStatus, string> = { pending: 'À vérifier', accepted: 'Validé', rejected: 'Refusé', failed: 'Échoué' };
export const KIND: Record<string, string> = { deposit: 'Acompte', balance: 'Solde' };
const VIA: Record<string, string> = { customer: 'Justificatif du client', admin: 'Enregistré par l’équipe', provider: 'Paiement en ligne' };

export const PayPill: React.FC<{ status: PaymentStatus }> = ({ status }) => (
  <StatusPill tone={status === 'pending' ? 'warn' : status === 'accepted' ? 'dark' : 'light'}>{PAY_STATUS[status]}</StatusPill>
);

/** Shows the private proof and lets the team validate (with the amount really received) or refuse it. */
export const ProofReview: React.FC<{ payment: PaymentRow; onClose: () => void; onDone: () => void }> = ({ payment, onClose, onDone }) => {
  const {admin}=useAuth();
  const [url, setUrl] = useState('');
  const [mime, setMime] = useState('');
  const [loadError, setLoadError] = useState('');
  const [amount, setAmount] = useState(String(payment.amount));
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let u = '';
    if (payment.has_proof) {
      fetchProof(payment.id).then(async (x) => { u = x; const b = await fetch(x).then((r) => r.blob()); setMime(b.type); setUrl(x); })
        .catch((e) => setLoadError(apiErrorText(e)));
    }
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [payment.id, payment.has_proof]);

  const act = async (kind: 'accept' | 'reject') => {
    setBusy(true); setError('');
    try {
      if (kind === 'accept') await acceptPayment(payment.id, { amount: Number(amount), note: note || undefined });
      else await rejectPayment(payment.id, { reason, note: note || undefined });
      onDone();
    } catch (e) { setError(apiErrorText(e)); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Vérifier le justificatif" onClick={onClose}>
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] overflow-auto grid md:grid-cols-[minmax(0,1fr)_320px]" onClick={(e) => e.stopPropagation()}>
        <div className="bg-[#F5F5F3] min-h-[320px] flex items-center justify-center p-3">
          {!payment.has_proof ? <p className="text-sm text-gray-500">Aucun justificatif.</p>
            : loadError ? <ErrorBox text={loadError} />
            : !url ? <p className="text-sm text-gray-500">Chargement…</p>
            : mime === 'application/pdf' ? <iframe src={url} title="Justificatif" className="w-full h-[70vh] bg-white" />
            : <img src={url} alt="Justificatif de paiement" className="max-h-[75vh] object-contain" />}
        </div>
        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">{KIND[payment.kind]} · {payment.method_label}</h3>
              <p className="text-xs text-gray-500">{payment.public_ref ? `${payment.public_ref} · ` : ''}{date(payment.created_at)}</p>
            </div>
            <button onClick={onClose} aria-label="Fermer" className="text-gray-500 hover:text-gray-900"><X size={18} /></button>
          </div>
          <dl className="text-sm space-y-1">
            <div className="flex justify-between"><dt className="text-gray-600">Montant déclaré</dt><dd className="font-semibold">{money(payment.amount)}</dd></div>
            {payment.customer_reference && <div className="flex justify-between gap-3"><dt className="text-gray-600">Référence</dt><dd className="break-all">{payment.customer_reference}</dd></div>}
          </dl>
          {payment.customer_note && <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-2">« {payment.customer_note} »</p>}
          {payment.status !== 'pending' ? (
            <p className="text-sm text-gray-600"><PayPill status={payment.status} /> {payment.rejection_reason ? `· ${payment.rejection_reason}` : ''}</p>
          ) : payment.submitted_via === 'provider' ? (
            <p className="text-sm text-gray-600">Paiement en ligne : il est confirmé uniquement par la notification signée de la banque.</p>
          ) : !can(admin,'studio_payments','update') ? <p className="text-sm text-gray-600">Consultation uniquement.</p> : (
            <>
              <Field label="Montant réellement reçu (DA)" htmlFor="pr-amount" hint="Vérifiez-le sur votre compte avant de valider.">
                <input id="pr-amount" className={inputCls} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </Field>
              <Field label="Note interne" htmlFor="pr-note"><input id="pr-note" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
              <button className={`${btnPrimary} w-full`} disabled={busy || !(Number(amount) > 0)} onClick={() => act('accept')}>Valider le paiement</button>
              <div className="border-t border-gray-100 pt-3 space-y-2">
                <Field label="Raison du refus (visible par le client)" htmlFor="pr-reason">
                  <input id="pr-reason" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. : reçu illisible, montant différent" />
                </Field>
                <button className={`${btnSecondary} w-full`} disabled={busy || !reason.trim()} onClick={() => act('reject')}>Refuser le justificatif</button>
              </div>
            </>
          )}
          <ErrorBox text={error} />
        </div>
      </div>
    </div>
  );
};

const Payments = () => {
  const [status, setStatus] = useState<PaymentStatus | ''>('pending');
  const [items, setItems] = useState<PaymentRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<PaymentRow | null>(null);
  const load = () => {
    setLoading(true);
    listPayments(status || undefined).then(({ data }) => { setItems(data.items); setCounts(data.counts); setError(''); })
      .catch((e) => setError(apiErrorText(e))).finally(() => setLoading(false));
  };
  useEffect(load, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="bg-[#F5F5F3] rounded-xl p-4 text-sm text-gray-700">
        Un paiement ne compte qu’une fois validé : par vous après vérification du justificatif sur votre compte, ou par la notification signée de la banque pour un paiement en ligne.
        Le paiement en ligne (CIB / Edahabia) reste désactivé tant qu’aucun contrat marchand n’est configuré sur le serveur.
      </div>
      <div className="flex flex-wrap gap-2">
        {(['pending', 'accepted', 'rejected', 'failed', ''] as const).map((s) => (
          <button key={s || 'all'} className={status === s ? btnPrimary : btnSecondary} onClick={() => setStatus(s)}>
            {s ? PAY_STATUS[s] : 'Tous'}{s && counts[s] ? ` (${counts[s]})` : ''}
          </button>
        ))}
      </div>
      <ErrorBox text={error} />
      {loading ? <p className="text-sm text-gray-500">Chargement…</p> : items.length === 0 ? (
        <Empty title={status === 'pending' ? 'Aucun justificatif à vérifier' : 'Aucun paiement'} text="Les justificatifs envoyés par les clients apparaîtront ici." />
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-gray-500 border-b border-gray-200">
              <tr><th className="px-4 py-3 font-medium">Commande</th><th className="px-4 py-3 font-medium">Client</th><th className="px-4 py-3 font-medium">Paiement</th>
                <th className="px-4 py-3 font-medium text-right">Montant</th><th className="px-4 py-3 font-medium">Statut</th><th className="px-4 py-3 font-medium">Reçu le</th><th /></tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap"><Link to={`/studio/configurations/${p.quote_id}`} className="font-medium text-gray-900 hover:underline">{p.public_ref}</Link></td>
                  <td className="px-4 py-3">{p.customer_name}<span className="block text-xs text-gray-500">{p.phone}</span></td>
                  <td className="px-4 py-3">{KIND[p.kind]} · {p.method_label}<span className="block text-xs text-gray-500">{VIA[p.submitted_via]}</span></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{money(p.amount)}</td>
                  <td className="px-4 py-3"><PayPill status={p.status} />{p.reviewed_by && <span className="block text-[11px] text-gray-500 mt-1">{p.reviewed_by}</span>}</td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{date(p.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    {(p.has_proof || p.status === 'pending') && <button className={btnSmall} onClick={() => setOpen(p)}>{p.status === 'pending' ? 'Vérifier' : 'Voir'}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <ProofReview payment={open} onClose={() => setOpen(null)} onDone={() => { setOpen(null); load(); }} />}
    </div>
  );
};

export default Payments;
