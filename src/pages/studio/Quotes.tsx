import {useAuth} from '../../context/AuthContext';
import {can} from '../../context/permissions';
import { useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, FileText, MessageCircle, Search } from 'lucide-react';
import {
  listQuotes, getQuote, updateQuote, setQuoteStatus, listStatuses, listConfigurations, createWhatsappQuote, openQuotePdf, apiErrorText,
  type QuoteListItem, type QuoteDetail, type StatusDef, type ConfigurationListItem,
} from '../../api/studio';
import { inputCls, btnPrimary, btnSecondary, btnSmall, money, Field, ErrorBox, Empty, StatusPill } from './ui';
import { recordPayment, updateQuote as saveQuote, type PaymentRow } from '../../api/studio';
import { ProofReview, PayPill, KIND } from './Payments';

const RECORD_METHODS: [string, string][] = [['cash', 'Espèces'], ['virement', 'Virement bancaire'], ['ccp', 'CCP'], ['baridimob', 'BaridiMob'], ['cheque', 'Chèque']];

/** Payments of one order: amounts, proofs to check, payment received directly by the team. */
const PaymentsCard: React.FC<{ q: QuoteDetail; onChange: () => void }> = ({ q, onChange }) => {
  const {admin}=useAuth();
  const s = q.payment_summary;
  const [open, setOpen] = useState<PaymentRow | null>(null);
  const [f, setF] = useState({ kind: s.deposit_paid ? 'balance' : 'deposit', method: 'cash', amount: '', note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const closed = ['completed', 'cancelled'].includes(q.status);
  const record = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await recordPayment(q.id, { kind: f.kind, method: f.method, amount: Number(f.amount), note: f.note || undefined });
      setF({ ...f, amount: '', note: '' }); onChange();
    } catch (err) { setError(apiErrorText(err)); } finally { setBusy(false); }
  };
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
      <h3 className="font-semibold text-gray-900">Paiements</h3>
      <dl className="text-sm space-y-1">
        <div className="flex justify-between"><dt className="text-gray-600">Acompte demandé</dt><dd>{money(s.deposit_due)} {s.deposit_paid && s.deposit_due > 0 ? '✓' : ''}</dd></div>
        <div className="flex justify-between"><dt className="text-gray-600">Reçu (validé)</dt><dd className="font-semibold">{money(s.paid)}</dd></div>
        <div className="flex justify-between"><dt className="text-gray-600">Reste à encaisser</dt><dd>{money(s.remaining_total)}</dd></div>
      </dl>
      {q.payments.length > 0 && (
        <ul className="divide-y divide-gray-100 border-y border-gray-100">
          {q.payments.map((p) => (
            <li key={p.id} className="py-2 text-sm flex items-center justify-between gap-2">
              <span>{KIND[p.kind]} · {p.method_label}<span className="block text-[11px] text-gray-500">{new Date(p.created_at).toLocaleDateString('fr-FR')}{p.reviewed_by ? ` · ${p.reviewed_by}` : ''}</span></span>
              <span className="text-right whitespace-nowrap">{money(p.amount)}<span className="block"><PayPill status={p.status} /></span></span>
              {(p.has_proof || p.status === 'pending') && <button className={btnSmall} onClick={() => setOpen(p)}>{p.status === 'pending' ? 'Vérifier' : 'Voir'}</button>}
            </li>
          ))}
        </ul>
      )}
      {can(admin,'studio_payments','create') && !closed && q.final_price != null && (
        <form onSubmit={record} className="space-y-2 pt-1">
          <p className="text-xs font-medium text-gray-700">Paiement reçu directement (showroom, livraison, virement constaté)</p>
          <div className="grid grid-cols-2 gap-2">
            <select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} aria-label="Type"><option value="deposit">Acompte</option><option value="balance">Solde</option></select>
            <select className={inputCls} value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} aria-label="Moyen">{RECORD_METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <input className={inputCls} inputMode="decimal" placeholder="Montant (DA)" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} aria-label="Montant" />
            <input className={inputCls} placeholder="Note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} aria-label="Note" />
          </div>
          <ErrorBox text={error} />
          <button className={btnSecondary} disabled={busy || !(Number(f.amount) > 0)}>Enregistrer le paiement</button>
        </form>
      )}
      {open && <ProofReview payment={{ ...open, public_ref: q.configuration.reference }} onClose={() => setOpen(null)} onDone={() => { setOpen(null); onChange(); }} />}
    </section>
  );
};

/** Planned delivery date and the information shown to the customer. */
const DeliveryCard: React.FC<{ q: QuoteDetail; onChange: () => void }> = ({ q, onChange }) => {
  const [d, setD] = useState({ delivery_date: q.delivery_date || '', delivery_note: q.delivery_note || '' });
  const [msg, setMsg] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try { await saveQuote(q.id, { delivery_date: d.delivery_date || null, delivery_note: d.delivery_note }); setMsg('Livraison enregistrée.'); onChange(); }
    catch (err) { setMsg(apiErrorText(err)); }
  };
  return (
    <form onSubmit={save} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
      <h3 className="font-semibold text-gray-900">Livraison</h3>
      <p className="text-xs text-gray-500">{q.wilaya_label ? `Wilaya : ${q.wilaya_label}` : 'Wilaya non précisée'}{q.final_delivery_fee != null ? ` · frais ${money(q.final_delivery_fee)}` : ''}</p>
      <Field label="Date prévue" htmlFor="dl-date"><input id="dl-date" type="date" className={inputCls} value={d.delivery_date} onChange={(e) => setD({ ...d, delivery_date: e.target.value })} /></Field>
      <Field label="Information pour le client" htmlFor="dl-note"><input id="dl-note" className={inputCls} value={d.delivery_note} onChange={(e) => setD({ ...d, delivery_note: e.target.value })} placeholder="Ex. : livraison le matin, appel 1 h avant" /></Field>
      {msg && <p className="text-xs text-gray-600" role="status">{msg}</p>}
      <button className={btnSecondary}>Enregistrer</button>
    </form>
  );
};

const date = (d: string) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
// Set only by a verified payment (payments module), never by hand
const PAYMENT = ['deposit_review', 'deposit_validated', 'balance_paid'];
const CLOSED = ['completed', 'cancelled'];
const ITEM: Record<string, string> = { table: 'Table', chair: 'Chaise', nested_table: 'Table', sofa: 'Canapé', coffee_table: 'Table basse' };
const FIELD_LABELS: Record<string, string> = {
  final_price: 'Prix final', final_delivery_fee: 'Livraison', deposit_percent: 'Acompte (%)', deposit_amount: 'Acompte (DA)',
  customer_name: 'Nom', phone: 'Téléphone', email: 'E-mail', wilaya_code: 'Wilaya', commune: 'Commune', address: 'Adresse',
};

const useStatuses = () => {
  const [statuses, setStatuses] = useState<StatusDef[]>([]);
  useEffect(() => { listStatuses().then(({ data }) => setStatuses(data)).catch(() => setStatuses([])); }, []);
  return statuses;
};

const Tone: React.FC<{ status: string; label: string }> = ({ status, label }) => (
  <StatusPill tone={status === 'cancelled' ? 'light' : ['quote_received', 'awaiting_deposit', 'deposit_review'].includes(status) ? 'warn' : 'dark'}>{label}</StatusPill>
);

/* ───────── list ───────── */
const QuoteTable: React.FC<{ status?: string; base: string }> = ({ status, base }) => {
  const [items, setItems] = useState<QuoteListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { setOffset(0); }, [status, term]);
  useEffect(() => {
    setLoading(true);
    listQuotes({ status, q: term || undefined, limit: 30, offset })
      .then(({ data }) => { setItems(data.items); setTotal(data.total); setError(''); })
      .catch((e) => setError(apiErrorText(e))).finally(() => setLoading(false));
  }, [status, term, offset]);

  return (
    <div>
      <form className="flex gap-2 mb-4 max-w-md" onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }}>
        <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Référence, nom ou téléphone" aria-label="Rechercher" />
        <button className={btnSecondary} aria-label="Rechercher"><Search size={16} /></button>
      </form>
      <ErrorBox text={error} />
      {loading ? <p className="text-sm text-gray-500">Chargement…</p> : items.length === 0 ? (
        <Empty title="Aucune demande" text={term ? 'Aucun résultat pour cette recherche.' : 'Les demandes de devis du Studio apparaîtront ici.'} />
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-gray-500 border-b border-gray-200">
              <tr><th className="px-4 py-3 font-medium">Référence</th><th className="px-4 py-3 font-medium">Client</th><th className="px-4 py-3 font-medium">Meuble</th>
                <th className="px-4 py-3 font-medium text-right">Total</th><th className="px-4 py-3 font-medium">Statut</th><th className="px-4 py-3 font-medium">Reçue le</th></tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3"><Link to={`${base}/${it.id}`} className="font-medium text-gray-900 underline-offset-2 hover:underline whitespace-nowrap">{it.reference}</Link>
                    {it.channel === 'whatsapp' && <span className="block text-[11px] text-gray-500">via WhatsApp</span>}</td>
                  <td className="px-4 py-3">{it.customer_name}<span className="block text-xs text-gray-500">{it.phone}{it.wilaya ? ` · ${it.wilaya}` : ''}</span></td>
                  <td className="px-4 py-3 text-gray-700 min-w-[120px]">{it.product_name}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{money(it.totals.total)}<span className="block text-[11px] text-gray-500">{it.totals.is_final ? 'prix final' : 'estimation'}</span></td>
                  <td className="px-4 py-3"><Tone status={it.status} label={it.status_label} /></td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{date(it.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > 30 && (
        <div className="flex items-center gap-3 mt-4 text-sm text-gray-600">
          <button className={btnSmall} disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 30))}>Précédent</button>
          <span>{offset + 1}–{Math.min(offset + 30, total)} sur {total}</span>
          <button className={btnSmall} disabled={offset + 30 >= total} onClick={() => setOffset(offset + 30)}>Suivant</button>
        </div>
      )}
    </div>
  );
};

/* ───────── configurations without a quote + WhatsApp entry ───────── */
const WhatsappEntry: React.FC<{ onCreated: (id: number) => void }> = ({ onCreated }) => {
  const [f, setF] = useState({ ref: '', customer_name: '', phone: '', wilaya_code: '', commune: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const { data } = await createWhatsappQuote(f.ref.trim().toUpperCase(), { customer_name: f.customer_name, phone: f.phone, wilaya_code: f.wilaya_code || null, commune: f.commune });
      onCreated(data.id);
    } catch (err) { setError(apiErrorText(err)); } finally { setSaving(false); }
  };
  return (
    <form onSubmit={submit} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
      <h3 className="font-semibold text-gray-900">Demande reçue sur WhatsApp</h3>
      <p className="text-xs text-gray-500">Le client vous a envoyé une référence HDS-… : enregistrez sa demande pour la suivre ici.</p>
      <Field label="Référence" htmlFor="wa-ref"><input id="wa-ref" className={inputCls} value={f.ref} onChange={set('ref')} placeholder="HDS-XXXX-XXXX-XX" required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nom du client" htmlFor="wa-name"><input id="wa-name" className={inputCls} value={f.customer_name} onChange={set('customer_name')} required /></Field>
        <Field label="Téléphone" htmlFor="wa-phone"><input id="wa-phone" className={inputCls} value={f.phone} onChange={set('phone')} required /></Field>
        <Field label="Code wilaya" htmlFor="wa-wilaya"><input id="wa-wilaya" className={inputCls} value={f.wilaya_code} onChange={set('wilaya_code')} inputMode="numeric" /></Field>
        <Field label="Commune" htmlFor="wa-commune"><input id="wa-commune" className={inputCls} value={f.commune} onChange={set('commune')} /></Field>
      </div>
      <ErrorBox text={error} />
      <button className={btnPrimary} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer la demande'}</button>
    </form>
  );
};

const Configurations: React.FC = () => {
  const [items, setItems] = useState<ConfigurationListItem[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    listConfigurations({ without_quote: true, limit: 50 }).then(({ data }) => setItems(data.items)).catch((e) => setError(apiErrorText(e)));
  }, []);
  return (
    <div>
      <ErrorBox text={error} />
      {items.length === 0 ? <Empty title="Aucune configuration en attente" text="Les configurations enregistrées sans demande de devis apparaîtront ici." /> : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
          {items.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div><span className="font-medium text-gray-900">{c.public_ref}</span><span className="block text-xs text-gray-500">{c.product_name} · {date(c.created_at)}{c.whatsapp_opened ? ' · WhatsApp ouvert' : ''}</span></div>
              <span className="whitespace-nowrap">{money(c.estimated_total)}</span>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-gray-500 mt-3">Aucune donnée personnelle n’est associée à une configuration tant que le client n’a pas envoyé de demande.</p>
    </div>
  );
};

/* ───────── detail ───────── */
const QuoteView: React.FC<{ back: string }> = ({ back }) => {
  const {admin}=useAuth();
  const { id } = useParams();
  const statuses = useStatuses();
  const [q, setQ] = useState<QuoteDetail | null>(null);
  const [error, setError] = useState('');
  const [prices, setPrices] = useState({ final_price: '', final_delivery_fee: '', deposit_percent: '', admin_notes: '' });
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [next, setNext] = useState('');
  const [note, setNote] = useState('');
  const [statusError, setStatusError] = useState('');

  const load = () => getQuote(Number(id)).then(({ data }) => {
    setQ(data); setError('');
    setPrices({
      final_price: data.final_price != null ? String(data.final_price) : '', final_delivery_fee: data.final_delivery_fee != null ? String(data.final_delivery_fee) : '',
      deposit_percent: data.deposit_percent != null ? String(data.deposit_percent) : '', admin_notes: data.admin_notes || '',
    });
  }).catch((e) => setError(apiErrorText(e)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const choices = useMemo(() => statuses.filter((s) => !PAYMENT.includes(s.code) && s.code !== 'config_saved' && s.code !== q?.status), [statuses, q?.status]);
  if (error) return <div><Link to={back} className="text-sm text-gray-600 hover:underline">← Retour</Link><ErrorBox text={error} /></div>;
  if (!q) return <p className="text-sm text-gray-500">Chargement…</p>;
  const s = q.configuration.snapshot;
  const multi = s.items.length > 1 || ['dining', 'nesting_tables'].includes(s.configurator_type);

  const savePrices = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setMsg('');
    try {
      await updateQuote(q.id, {
        final_price: prices.final_price === '' ? null : prices.final_price, final_delivery_fee: prices.final_delivery_fee === '' ? null : prices.final_delivery_fee,
        deposit_percent: prices.deposit_percent === '' ? null : prices.deposit_percent, admin_notes: prices.admin_notes,
      });
      setMsg('Devis enregistré.'); await load();
    } catch (err) { setMsg(apiErrorText(err)); } finally { setSaving(false); }
  };
  const changeStatus = async (e: React.FormEvent) => {
    e.preventDefault(); setStatusError('');
    if (!next) return;
    if (next === 'cancelled' && !window.confirm('Annuler cette demande ? Une demande annulée ne peut plus changer de statut.')) return;
    try { await setQuoteStatus(q.id, next, note || undefined); setNext(''); setNote(''); await load(); } catch (err) { setStatusError(apiErrorText(err)); }
  };
  const closed = CLOSED.includes(q.status);

  return (
    <div className="space-y-6">
      <Link to={back} className="text-sm text-gray-600 hover:underline">← Toutes les demandes</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">{q.configuration.reference}</h2>
          <p className="text-sm text-gray-600 mt-1">{s.product.name_fr} · reçue le {date(q.created_at)} {q.channel === 'whatsapp' ? '· via WhatsApp' : '· via le site'}</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Tone status={q.status} label={q.status_label} />
          <button className={btnSmall} onClick={() => openQuotePdf(q.id).catch((e) => setError(apiErrorText(e)))}><FileText size={13} className="inline mr-1" />PDF</button>
          <a className={btnSmall} href={q.configuration.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} className="inline mr-1" />Configuration</a>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-6 min-w-0">
          <section className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Configuration {multi ? '(détail par article)' : ''}</h3>
            {multi ? s.items.map((it) => (
              <div key={it.position} className="mb-4 last:mb-0">
                <div className="flex justify-between text-sm font-semibold"><span>{ITEM[it.item_type] || 'Article'} {['chair', 'nested_table'].includes(it.item_type) ? it.position : ''}</span><span>{money(it.unit_price)}</span></div>
                {(it.details || []).map((d) => <div key={d.code} className="flex justify-between text-xs text-gray-600 py-0.5 pl-3"><span>{d.label_fr}</span><span>{d.amount ? money(d.amount) : 'Inclus'}</span></div>)}
              </div>
            )) : s.lines.map((l) => (
              <div key={l.code} className="flex justify-between text-sm py-1"><span className="text-gray-700">{l.label_fr}</span><span>{l.code === 'base' || l.amount ? money(l.amount) : 'Inclus'}</span></div>
            ))}
            <div className="flex justify-between text-sm font-semibold border-t border-gray-100 mt-3 pt-3"><span>Estimation en ligne</span><span>{money(q.configuration.estimated_total)}</span></div>
          </section>

          <section className="bg-white border border-gray-200 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Historique</h3>
            <ol className="space-y-3">
              {q.history.map((h) => (
                <li key={h.id} className="text-sm">
                  <span className="font-medium text-gray-900">{h.from_status === h.to_status ? 'Devis modifié' : h.to_label}</span>
                  <span className="text-gray-500"> · {date(h.created_at)}{h.admin_name ? ` · ${h.admin_name}` : ''}</span>
                  {h.note && h.from_status !== h.to_status && <p className="text-gray-600 text-xs mt-0.5">{h.note}</p>}
                  {h.changes && Object.entries(h.changes).map(([k, [a, b]]) => (
                    <p key={k} className="text-gray-600 text-xs mt-0.5">{FIELD_LABELS[k] || k} : {a == null || a === '' ? '—' : String(a)} → {b == null || b === '' ? '—' : String(b)}</p>
                  ))}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6 min-w-0">
          <section className="bg-white border border-gray-200 rounded-xl p-5 text-sm space-y-1">
            <h3 className="font-semibold text-gray-900 mb-2">Client</h3>
            <p className="text-gray-900">{q.customer_name}</p>
            <p><a href={`tel:${q.phone}`} className="text-gray-700 hover:underline">{q.phone}</a> · <a href={q.contact_whatsapp} target="_blank" rel="noopener noreferrer" className="text-gray-700 hover:underline"><MessageCircle size={13} className="inline" /> WhatsApp</a></p>
            {q.email && <p className="text-gray-700">{q.email}</p>}
            {(q.address || q.commune || q.wilaya_label) && <p className="text-gray-700">{[q.address, q.commune, q.wilaya_label].filter(Boolean).join(', ')}</p>}
            {q.comment && <p className="text-gray-600 bg-gray-50 rounded-lg p-2 mt-2">« {q.comment} »</p>}
            <div className="pt-3">
              <span className="block text-xs text-gray-500 mb-1">Lien de suivi du client (à lui envoyer)</span>
              <input readOnly className={inputCls} value={q.customer_link} onFocus={(e) => e.target.select()} aria-label="Lien de suivi du client" />
            </div>
          </section>

          <form onSubmit={savePrices} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="font-semibold text-gray-900">Prix final</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mobilier (DA)" htmlFor="qp-price"><input id="qp-price" className={inputCls} inputMode="decimal" value={prices.final_price} onChange={(e) => setPrices({ ...prices, final_price: e.target.value })} placeholder={String(q.configuration.estimated_total)} disabled={closed} /></Field>
              <Field label="Livraison (DA)" htmlFor="qp-fee"><input id="qp-fee" className={inputCls} inputMode="decimal" value={prices.final_delivery_fee} onChange={(e) => setPrices({ ...prices, final_delivery_fee: e.target.value })} disabled={closed} /></Field>
              <Field label="Acompte (%)" htmlFor="qp-dep"><input id="qp-dep" className={inputCls} inputMode="decimal" value={prices.deposit_percent} onChange={(e) => setPrices({ ...prices, deposit_percent: e.target.value })} disabled={closed} /></Field>
            </div>
            <Field label="Note interne (jamais visible par le client)" htmlFor="qp-notes"><textarea id="qp-notes" className={`${inputCls} min-h-[70px]`} value={prices.admin_notes} onChange={(e) => setPrices({ ...prices, admin_notes: e.target.value })} /></Field>
            <dl className="text-sm bg-gray-50 rounded-lg p-3 space-y-1">
              <div className="flex justify-between"><dt>Total {q.totals.is_final ? '' : '(estimation)'}</dt><dd className="font-semibold">{money(q.totals.total)}</dd></div>
              {q.totals.deposit_amount != null && <div className="flex justify-between"><dt>Acompte</dt><dd>{money(q.totals.deposit_amount)}</dd></div>}
              {q.totals.balance != null && <div className="flex justify-between"><dt>Solde</dt><dd>{money(q.totals.balance)}</dd></div>}
            </dl>
            {msg && <p className="text-xs text-gray-600" role="status">{msg}</p>}
            {can(admin,'studio_quotes','update') && !closed && <button className={btnPrimary} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>}
          </form>

          {can(admin,'studio_payments') && <PaymentsCard key={`p${q.updated_at}${q.payments.length}`} q={q} onChange={load} />}
          {can(admin,'studio_quotes','update') && <DeliveryCard key={`d${q.updated_at}`} q={q} onChange={load} />}

          <form onSubmit={changeStatus} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            <h3 className="font-semibold text-gray-900">Statut</h3>
            {closed ? <p className="text-sm text-gray-600">Cette demande est « {q.status_label} » : son statut ne peut plus changer.</p> : (
              <>
                <Field label="Nouveau statut" htmlFor="qs-next">
                  <select id="qs-next" className={inputCls} value={next} onChange={(e) => setNext(e.target.value)}>
                    <option value="">Choisir…</option>
                    {choices.map((c) => <option key={c.code} value={c.code}>{c.fr}</option>)}
                  </select>
                </Field>
                <Field label={next === 'cancelled' ? 'Raison de l’annulation (obligatoire)' : 'Note (facultative)'} htmlFor="qs-note">
                  <input id="qs-note" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
                <ErrorBox text={statusError} />
                <button className={btnPrimary} disabled={!next}>Changer le statut</button>
                <p className="text-xs text-gray-500">Les statuts d’acompte et de solde changent automatiquement quand un paiement est validé (carte Paiements).</p>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

/* ───────── screens ───────── */
const QuotesHome = () => {
  const statuses = useStatuses();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'quotes' | 'configs'>('quotes');
  const [status, setStatus] = useState('');
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_360px] gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-4" role="tablist">
          <button role="tab" aria-selected={tab === 'quotes'} className={tab === 'quotes' ? btnPrimary : btnSecondary} onClick={() => setTab('quotes')}>Demandes de devis</button>
          <button role="tab" aria-selected={tab === 'configs'} className={tab === 'configs' ? btnPrimary : btnSecondary} onClick={() => setTab('configs')}>Configurations sans devis</button>
          {tab === 'quotes' && (
            <select className={`${inputCls} sm:w-56 sm:ml-auto`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrer par statut">
              <option value="">Tous les statuts</option>
              {statuses.filter((s) => s.code !== 'config_saved').map((s) => <option key={s.code} value={s.code}>{s.fr}</option>)}
            </select>
          )}
        </div>
        {tab === 'quotes' ? <QuoteTable status={status || undefined} base="/studio/configurations" /> : <Configurations />}
      </div>
      <WhatsappEntry onCreated={(id) => navigate(`/studio/configurations/${id}`)} />
    </div>
  );
};

export const QuotesScreen = () => (
  <Routes>
    <Route index element={<QuotesHome />} />
    <Route path=":id" element={<QuoteView back="/studio/configurations" />} />
  </Routes>
);

const TrackingHome = () => {
  const statuses = useStatuses();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState('');
  useEffect(() => { listQuotes({ limit: 1 }).then(({ data }) => setCounts(data.counts)).catch(() => setCounts({})); }, []);
  const shown = statuses.filter((s) => s.code !== 'config_saved');
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {shown.map((s) => (
          <button key={s.code} onClick={() => setStatus(status === s.code ? '' : s.code)} aria-pressed={status === s.code}
            className={`text-left rounded-xl border px-3 py-2.5 transition-colors ${status === s.code ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-200 hover:border-gray-400'}`}>
            <span className="block text-xl font-bold">{counts[s.code] || 0}</span>
            <span className={`block text-xs ${status === s.code ? 'text-gray-200' : 'text-gray-600'}`}>{s.fr}</span>
          </button>
        ))}
      </div>
      <QuoteTable status={status || undefined} base="/studio/suivi" />
    </div>
  );
};

export const TrackingScreen = () => (
  <Routes>
    <Route index element={<TrackingHome />} />
    <Route path=":id" element={<QuoteView back="/studio/suivi" />} />
  </Routes>
);
