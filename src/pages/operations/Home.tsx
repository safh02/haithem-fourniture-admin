import {useAuth} from '../../context/AuthContext';
import {can,canStudio,owner, type Module} from '../../context/permissions';
import {Link} from 'react-router-dom';
const links:{path:string;label:string;module:Module}[]=[
  {path:'/products',label:'Produits',module:'catalogue'},{path:'/inventory',label:'Inventaire',module:'inventory'},
  {path:'/orders',label:'Commandes',module:'orders'},{path:'/quotes',label:'Devis',module:'quotes'},
  {path:'/production',label:'Atelier',module:'production'},{path:'/shipping',label:'Livraisons',module:'shipping'},
  {path:'/b2b',label:'Clients B2B',module:'b2b'}];
export default function Home(){const {admin}=useAuth();return <div className="p-8">
  <h1 className="text-3xl font-bold">Bonjour {admin?.name||'!'}</h1>
  <p className="text-gray-600 mt-2">Vos espaces de travail autorisés.</p>
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
  {links.filter(l=>can(admin,l.module)).map(l=><Link key={l.path} className="bg-white border border-gray-200 rounded-xl p-5 hover:border-gray-500" to={l.path}>{l.label}</Link>)}
  {import.meta.env.VITE_DESIGN_STUDIO==='true'&&canStudio(admin)&&<Link to="/studio" className="bg-white border rounded-xl p-5">Design Studio</Link>}
  {owner(admin)&&<Link to="/team" className="bg-white border rounded-xl p-5">Équipe et accès</Link>}
  <Link to="/settings" className="bg-white border rounded-xl p-5">Mon compte</Link>
  </div></div>;}
