import {useEffect,useState} from 'react';
import {listAudit,type AuditRow} from '../../api/operations';
import {apiErrorText} from '../../api/studio';
import {btnSecondary,ErrorBox,Empty} from '../studio/ui';
export default function Audit(){
 const [rows,setRows]=useState<AuditRow[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const load=()=>{setLoading(true);listAudit().then(r=>{setRows(r.data);setError('');}).catch(e=>setError(apiErrorText(e))).finally(()=>setLoading(false));};
 useEffect(load,[]);
 return <div className="p-8 space-y-6"><header className="flex justify-between items-start"><div><h1 className="text-3xl font-bold">Historique des activités</h1><p className="mt-2 text-sm text-gray-600">300 dernières modifications administratives réussies.</p></div><button className={btnSecondary} onClick={load}>Actualiser</button></header><ErrorBox text={error}/>
 {loading?<p>Chargement…</p>:rows.length===0?<Empty title="Aucune activité enregistrée"/>:<div className="bg-white border rounded-xl overflow-x-auto"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{['Date','Employé','Action','Cible'].map(t=><th key={t} className="p-4 text-left">{t}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t"><td className="p-4 whitespace-nowrap">{new Date(r.created_at).toLocaleString('fr-DZ')}</td><td className="p-4">{r.actor_name||r.actor_email||'Compte supprimé'}</td><td className="p-4">{r.action}</td><td className="p-4 font-mono text-xs break-all">{r.target}</td></tr>)}</tbody></table></div>}</div>;
}
