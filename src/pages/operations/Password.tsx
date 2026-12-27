import {useState} from 'react';
import { useAuth } from '../../context/AuthContext';
import {btnPrimary, inputCls, Field, ErrorBox} from '../studio/ui';
import {apiErrorText} from '../../api/studio';
export default function Password({forced=false}:{forced?:boolean}){
  const {changePassword,logout}=useAuth();
  const [old,setOld]=useState(''),[pass,setPass]=useState(''),[repeat,setRepeat]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
  const save=async(e:React.FormEvent)=>{e.preventDefault();setErr('');setDone(false);if(pass!==repeat){setErr('Les mots de passe ne correspondent pas.');return;}setBusy(true);try{await changePassword(old,pass);setOld('');setPass('');setRepeat('');setDone(true);}catch(e){setErr(apiErrorText(e));}finally{setBusy(false);}};
  return <section className={forced?'min-h-screen grid place-items-center p-5':'max-w-xl'}>
    <form onSubmit={save} className="w-full max-w-xl bg-white border border-gray-200 rounded-xl p-6 space-y-4">
      <h2 className="text-xl font-semibold">{forced?'Sécurisez votre compte':'Modifier mon mot de passe'}</h2>
      {forced&&<p className="text-sm text-gray-600">Vous utilisez un mot de passe provisoire. Choisissez votre mot de passe personnel avant d’accéder aux modules.</p>}
      <Field label="Mot de passe actuel"><input className={inputCls} type="password" autoComplete="current-password" required value={old} onChange={e=>setOld(e.target.value)}/></Field>
      <Field label="Nouveau mot de passe" hint="12 caractères minimum"><input className={inputCls} type="password" autoComplete="new-password" minLength={12} required value={pass} onChange={e=>setPass(e.target.value)}/></Field>
      <Field label="Confirmer"><input className={inputCls} type="password" autoComplete="new-password" minLength={12} required value={repeat} onChange={e=>setRepeat(e.target.value)}/></Field>
      <ErrorBox text={err}/>{done&&<p className="text-green-700 text-sm">Mot de passe modifié. Les anciennes sessions sont révoquées.</p>}
      <button className={btnPrimary} disabled={busy}>Enregistrer</button>
      {forced&&<button type="button" className="ml-4 text-sm underline" onClick={logout}>Déconnexion</button>}
    </form>
  </section>;
}
