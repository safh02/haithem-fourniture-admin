import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart, MessageSquare,
  Users, BarChart2, Settings, LogOut, Sofa, Warehouse, Factory, Truck, History, UserCog
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { can, canStudio, owner, type Module } from '../context/permissions';

const nav: {to:string;label:string;icon:typeof Sofa;module?:Module;ownerOnly?:boolean;studio?:boolean}[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { module: 'showroom', to: '/showroom', label: 'Showroom du site', icon: Sofa },
  { module: 'catalogue', to: '/products', label: 'Produits', icon: Package },
  { module: 'orders', to: '/orders', label: 'Commandes', icon: ShoppingCart },
  { module: 'quotes', to: '/quotes', label: 'Devis', icon: MessageSquare },
  { module: 'b2b', to: '/b2b', label: 'Clients B2B', icon: Users },
  { module: 'analytics', to: '/analytics', label: 'Analytiques', icon: BarChart2 },
  {to:'/inventory',label:'Inventaire',icon:Warehouse,module:'inventory'},
  {to:'/production',label:'Atelier',icon:Factory,module:'production'},
  {to:'/shipping',label:'Livraisons',icon:Truck,module:'shipping'},
  {to:'/team',label:'Équipe et accès',icon:UserCog,ownerOnly:true},
  {to:'/audit',label:'Historique',icon:History,ownerOnly:true},
  { to: '/settings', label: 'Paramètres', icon: Settings },
];

// Design Studio entry, shown only when VITE_DESIGN_STUDIO=true
if (import.meta.env.VITE_DESIGN_STUDIO === 'true') {
  nav.splice(nav.length - 1, 0, { to: '/studio', label: 'Design Studio', icon: Sofa, studio:true });
}

const Sidebar = () => {
  const { pathname } = useLocation();
  const { admin, logout } = useAuth();

  return (
    <div className="w-64 min-h-screen bg-[#1D1D1B] flex flex-col fixed left-0 top-0 bottom-0 z-30">
      {/* Logo */}
      <div className="p-6 border-b border-white/10">
        <h1 className="text-white font-bold text-[19px] tracking-[-0.03em]">
          Haithem <span className="text-white">Fourniture</span>
        </h1>
        <p className="font-serif italic text-white/50 text-[12px] mt-1">Panel Administrateur</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-0.5 overflow-y-auto">
        {nav.filter(n=>(!n.module||can(admin,n.module))&&(!n.ownerOnly||owner(admin))&&(!n.studio||canStudio(admin))).map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 ease-bo ${
                active
                  ? 'bg-white text-gray-900 font-medium'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-900 text-sm font-bold flex-shrink-0">
            {admin?.name?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-medium truncate">{admin?.name || 'Admin'}</p>
            <p className="text-white/50 text-xs truncate">{admin?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/10 transition-colors duration-150 ease-bo"
        >
          <LogOut size={18} />
          Déconnexion
        </button>
      </div>
    </div>
  );
};

export default Sidebar;

