import {useEffect,useState} from 'react';
import {work,advance,type WorkRow} from '../../api/operations';
import {useAuth} from '../../context/AuthContext';
import {can} from '../../context/permissions';
import {apiErrorText} from '../../api/studio';
import {btnPrimary,btnSecondary,ErrorBox,Empty,StatusPill} from '../studio/ui';
const labels:Record<string,string>={deposit_validated:'Acompte validé',in_production:'En fabrication',quality_check:'Contrôle qualité',ready_for_delivery:'Prêt pour livraison',in_delivery:'En livraison',delivered:'Livré'};
const nexts:Record<string,string>={deposit_validated:'in_production',in_production:'quality_check',quality_check:'ready_for_delivery',ready_for_delivery:'in_delivery',in_delivery:'delivered'};
const stock:Record<string,string>={untracked:'Suivi non activé',pending:'À réserver',reserved:'Réservé',consumed:'Consommé',shortage:'Stock insuffisant',mapping_missing:'Nomenclature incomplète',released:'Libéré'};
export default function Work({module}:{module:'production'|'shipping'}){
 const {admin}=useAuth(),[rows,setRows]=useState<WorkRow[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState<number|null>(null);
 const load=()=>{setLoading(true);work(module).then(r=>{setRows(r.data);setError('');}).catch(e=>setError(apiErrorText(e))).finally(()=>setLoading(false));};
 useEffect(load,[module]);
 const go=async(row:WorkRow,status:string)=>{if(!confirm('Passer à « '+labels[status]+' » ?'))return;setBusy(row.id);try{await advance(module,row.id,status);load();}catch(e){setError(apiErrorText(e));}finally{setBusy(null);}};
 return <div className="p-8 space-y-6"><header className="flex justify-between"><div><h1 className="text-3xl font-bold">{module==='production'?'Atelier — Fabrication':'Livraisons clients'}</h1><p className="mt-2 text-sm text-gray-600">{module==='production'?'Commandes validées et compositions à fabriquer.':'Commandes prêtes, en route et livrées.'}</p></div><button className={btnSecondary} onClick={load}>Actualiser</button></header><ErrorBox text={error}/>
 {loading?<p>Chargement…</p>:rows.length===0?<Empty title="Aucune commande à traiter"/>:<div className="grid gap-4 lg:grid-cols-2">{rows.map(r=>{const next=nexts[r.status];const allowed=module==='production'?next&&next!=='in_delivery'&&next!=='delivered':next&&['in_delivery','delivered'].includes(next);return <article key={r.id} className="bg-white rounded-xl border p-5 space-y-3">
 <div className="flex justify-between gap-2"><div><p className="text-xs text-gray-500">{r.public_ref} · Devis #{r.id}</p><h2 className="text-lg font-semibold">{r.product_name}</h2></div><StatusPill tone="light">{labels[r.status]||r.status}</StatusPill></div>
 <p className="text-sm">Stock : {stock[r.stock_state]||r.stock_state}</p>
 {module==='shipping'&&<div className="bg-gray-50 rounded-lg p-3 text-sm"><p>{r.customer_name} · {r.phone}</p><p>{[r.address,r.commune,r.wilaya_code&&('Wilaya '+r.wilaya_code)].filter(Boolean).join(', ')}</p>{r.delivery_date&&<p>{new Date(r.delivery_date).toLocaleDateString('fr-DZ')}</p>}</div>}
 <details className="text-sm"><summary className="cursor-pointer">Configuration ({r.items.length} pièces)</summary>{r.items.map((i,n)=><div key={n} className="mt-2 border-t pt-2"><strong>{i.type} {n+1}</strong><pre className="text-xs whitespace-pre-wrap break-all">{JSON.stringify(i.selection,null,2)}</pre></div>)}</details>
 {allowed&&can(admin,module,'update')&&<button className={btnPrimary} disabled={busy!==null} onClick={()=>go(r,next)}>{labels[next]}</button>}
 </article>;})}</div>}</div>;
}
