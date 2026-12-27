import {useEffect,useState} from 'react';
import {Plus,ShieldCheck,UserCog,KeyRound} from 'lucide-react';
import Modal from '../../components/Modal';
import {MODULES,type Module,type Action,type Rights} from '../../context/permissions';
import {listTeam,addEmployee,changeEmployee,type Employee} from '../../api/operations';
import {apiErrorText} from '../../api/studio';
import {inputCls,btnPrimary,btnSecondary,btnSmall,Field,ErrorBox,Empty,StatusPill} from '../studio/ui';
const actions:Action[]=['read','create','update','delete'];
const presets:Record<string,Rights>={
  'Vendeur':{catalogue:['read'],orders:['read','update'],quotes:['read','update'],studio_quotes:['read','create','update']},
  'Responsable stock':{catalogue:['read'],inventory:['read','create','update']},
  'Designer':{catalogue:['read'],studio_catalogue:['read','create','update']},
  'Atelier':{production:['read','update'],inventory:['read']},
  'Livreur':{shipping:['read','update']},
  'Comptabilité':{analytics:['read'],studio_payments:['read','create','update']},
  'Personnalisé':{},
};
function RightsEditor({value,onChange}:{value:Rights;onChange:(v:Rights)=>void}){
  const toggle=(m:Module,a:Action,v:boolean)=>{
    const current=value[m]||[];
    onChange({...value,[m]:v?[...new Set<Action>(['read',...current,a])]:a==='read'?[]:current.filter(x=>x!==a)});
  };
  return <div className="overflow-x-auto border rounded-lg"><table className="w-full text-sm">
    <thead className="bg-gray-50 text-xs text-gray-600"><tr><th className="p-3 text-left">Module</th>{['Voir','Ajouter','Modifier','Archiver / supprimer'].map(t=><th className="p-2 text-center" key={t}>{t}</th>)}</tr></thead>
    <tbody>{(Object.keys(MODULES) as Module[]).map(m=><tr key={m} className="border-t">
      <td className="p-3">{MODULES[m][0]}</td>{actions.map(a=><td key={a} className="p-2 text-center">
        {(MODULES[m][1] as readonly string[]).includes(a)?<input type="checkbox" aria-label={MODULES[m][0]+' '+a} checked={value[m]?.includes(a)||false} onChange={e=>toggle(m,a,e.target.checked)}/>:<span className="text-gray-300">—</span>}
      </td>)}</tr>)}</tbody></table></div>;
}
export default function Team(){
 const [rows,setRows]=useState<Employee[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[edit,setEdit]=useState<Employee|'new'|null>(null),[name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[rights,setRights]=useState<Rights>({}),[preset,setPreset]=useState('Personnalisé'),[busy,setBusy]=useState(false),[formError,setFormError]=useState('');
 const refresh=()=>listTeam().then(r=>{setRows(r.data);setError('');}).catch(e=>setError(apiErrorText(e))).finally(()=>setLoading(false));
 useEffect(()=>{refresh();},[]);
 const open=(e:Employee|'new')=>{setEdit(e);setName(e==='new'?'':e.name||'');setEmail(e==='new'?'':e.email);setPassword('');setRights(e==='new'?{}:e.permissions||{});setPreset('Personnalisé');setFormError('');};
 const save=async(e:React.FormEvent)=>{e.preventDefault();if(!edit)return;setBusy(true);setFormError('');try{
   if(edit==='new') await addEmployee({name,email,password,permissions:rights});else await changeEmployee(edit.id,{name,permissions:rights,...(password?{temporary_password:password}:{})});
   setEdit(null);setPassword('');await refresh();
 }catch(e){setFormError(apiErrorText(e));}finally{setBusy(false);}};
 const mutate=async(id:number,d:Record<string,unknown>)=>{setBusy(true);try{await changeEmployee(id,d);await refresh();}catch(e){setError(apiErrorText(e));}finally{setBusy(false);}};
 return <div className="p-8 space-y-6">
  <header className="flex items-start justify-between gap-4"><div><h1 className="text-[34px] leading-none font-bold">Équipe et accès</h1><p className="mt-3 text-sm text-gray-600">Chaque employé a son compte. Vous seul attribuez les autorisations.</p></div><button className={btnPrimary+' flex gap-2 items-center'} onClick={()=>open('new')}><Plus size={17}/> Nouvel employé</button></header>
  <ErrorBox text={error}/>
  <div className="grid grid-cols-3 gap-3">{[['Comptes actifs',rows.filter(r=>r.active).length],['Employés',rows.filter(r=>r.role==='employee').length],['Suspendus',rows.filter(r=>!r.active).length]].map(([t,n])=><div key={t} className="bg-white border rounded-lg p-4"><p className="text-xs text-gray-500">{t}</p><p className="mt-1 text-2xl font-bold">{n}</p></div>)}</div>
  {loading?<p>Chargement…</p>:rows.length===0?<Empty title="Aucun compte" text="Le propriétaire doit être initialisé côté serveur."/>:
    <div className="bg-white border rounded-xl overflow-x-auto"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{['Compte','Rôle','Modules autorisés','Statut','Actions'].map(t=><th key={t} className="text-left p-4 text-xs">{t}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t">
      <td className="p-4"><p className="font-medium">{r.name||r.email}</p><p className="text-xs text-gray-500">{r.email}</p></td><td className="p-4">{r.role==='owner'?<span className="flex gap-2 items-center"><ShieldCheck size={16}/> Propriétaire</span>:'Employé'}</td>
      <td className="p-4">{r.role==='owner'?'Tous':Object.values(r.permissions||{}).filter(a=>a.includes('read')).length}</td><td className="p-4"><StatusPill tone={!r.active?'warn':'light'}>{r.active?(r.must_change_password?'Invitation / provisoire':'Actif'):'Suspendu'}</StatusPill></td>
      <td className="p-4"><div className="flex flex-wrap gap-2">{r.role==='employee'&&<><button className={btnSmall} onClick={()=>open(r)}><UserCog size={14} className="inline mr-1"/> Accès</button><button className={btnSmall} disabled={busy} onClick={()=>{if(confirm(r.active?'Suspendre ce compte ? Ses sessions seront révoquées.':'Réactiver ce compte ?'))void mutate(r.id,{active:!r.active});}}>{r.active?'Suspendre':'Réactiver'}</button><button className={btnSmall} disabled={busy} onClick={()=>{if(confirm('Déconnecter cet employé de tous ses appareils ?'))void mutate(r.id,{revoke_sessions:true});}}><KeyRound size={14} className="inline mr-1"/> Révoquer</button></>}</div></td>
    </tr>)}</tbody></table></div>}
  <Modal isOpen={!!edit} onClose={()=>{if(!busy){setEdit(null);setPassword('');}}} title={edit==='new'?'Créer un compte employé':'Modifier les accès'} size="xl">
    <form className="space-y-4" onSubmit={save}>
      <div className="grid sm:grid-cols-2 gap-3"><Field label="Nom complet"><input className={inputCls} required value={name} maxLength={255} onChange={e=>setName(e.target.value)}/></Field><Field label="Adresse e-mail"><input className={inputCls} required type="email" disabled={edit!=='new'} value={email} onChange={e=>setEmail(e.target.value)}/></Field></div>
      <Field label={edit==='new'?'Mot de passe provisoire':'Réinitialiser le mot de passe (facultatif)'} hint="12 caractères minimum. L’employé le changera lors de sa prochaine connexion."><input type="password" autoComplete="new-password" className={inputCls} minLength={12} required={edit==='new'} value={password} onChange={e=>setPassword(e.target.value)}/></Field>
      <Field label="Appliquer un profil"><select className={inputCls} value={preset} onChange={e=>{setPreset(e.target.value);setRights(presets[e.target.value]);}}>{Object.keys(presets).map(p=><option key={p}>{p}</option>)}</select></Field>
      <RightsEditor value={rights} onChange={v=>{setRights(v);setPreset('Personnalisé');}}/>
      <p className="text-xs text-gray-500">Tout changement d’accès révoque les sessions de l’employé. Le propriétaire et ses permissions ne peuvent pas être modifiés depuis cette page.</p>
      <ErrorBox text={formError}/><div className="flex justify-end gap-2"><button type="button" className={btnSecondary} disabled={busy} onClick={()=>setEdit(null)}>Annuler</button><button className={btnPrimary} disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button></div>
    </form></Modal>
 </div>;
}
