import React, { createContext, useContext, useState, useEffect } from 'react';
import { Admin } from '../types';
import api, { login as apiLogin, getMe } from '../api';

interface AuthContextType {
  admin: Admin | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  changePassword: (oldPassword:string,newPassword:string)=>Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('admin_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive=true;
    const refresh=()=>{ if(!token)return; getMe().then(res=>{if(alive)setAdmin(res.data);}).catch((e)=>{
      if(alive&&e.response?.status===401){localStorage.removeItem('admin_token');setToken(null);setAdmin(null);}
    }).finally(()=>{if(alive)setLoading(false);}); };
    if(token){setLoading(true);refresh();}else{setAdmin(null);setLoading(false);}
    const timer=window.setInterval(refresh,30000);
    window.addEventListener('focus',refresh);
    return ()=>{alive=false;window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[token]);

  const changePassword=async(oldPassword:string,newPassword:string)=>{
    const {data}=await api.post('/auth/password',{current_password:oldPassword,new_password:newPassword});
    localStorage.setItem('admin_token',data.token);setToken(data.token);setAdmin(data.user);
  };

  const login = async (email: string, password: string) => {
    const res = await apiLogin(email, password);
    const { token: newToken, user } = res.data;
    localStorage.setItem('admin_token', newToken);
    setToken(newToken);
    setAdmin(user);
  };

  const logout = () => {
    localStorage.removeItem('admin_token');
    setToken(null);
    setAdmin(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ admin, token, login, logout, loading, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
