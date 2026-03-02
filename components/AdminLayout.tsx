import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { adminService } from '../services/adminService';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    adminService.countPendingInbox().then(setPendingCount);
  }, [location.pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const menuItems = [
    { path: '/admin',          icon: 'fa-chart-line',  label: 'Dashboard' },
    { path: '/admin/users',    icon: 'fa-users',       label: 'Clientes'  },
    { path: '/admin/inbox',    icon: 'fa-inbox',       label: 'Inbox', badge: pendingCount },
    { path: '/admin/notices',  icon: 'fa-bullhorn',    label: 'Avisos'    },
    { path: '/admin/templates',icon: 'fa-layer-group', label: 'Templates' },
    { path: '/admin/products', icon: 'fa-box',         label: 'Produtos'  },
    { path: '/admin/media',    icon: 'fa-photo-film',  label: 'Mídias'    },
    { path: '/',               icon: 'fa-arrow-left',  label: 'Voltar ao App' },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-indigo-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-indigo-800">
          <h1 className="text-xl font-black tracking-tighter flex items-center gap-2">
            <i className="fa-solid fa-user-shield text-yellow-400"></i>
            AutoEncarte <span className="text-xs bg-yellow-400 text-indigo-900 px-1.5 py-0.5 rounded font-bold">ADMIN</span>
          </h1>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold transition-all ${
                  active ? 'bg-white text-indigo-900 shadow-lg' : 'text-indigo-100 hover:bg-indigo-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <i className={`fa-solid ${item.icon} w-5`}></i>
                  {item.label}
                </div>
                {item.badge != null && item.badge > 0 && (
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-black"
                    style={{
                      background: active ? '#EF4444' : 'rgba(239,68,68,0.85)',
                      color: '#fff',
                      minWidth: '20px',
                      textAlign: 'center',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-indigo-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-red-300 hover:bg-red-900/30 transition-all"
          >
            <i className="fa-solid fa-right-from-bracket w-5"></i>
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white h-16 border-b border-gray-200 flex items-center justify-between px-8 shadow-sm">
          <h2 className="text-lg font-bold text-gray-800">
            {menuItems.find(i => i.path === location.pathname)?.label || 'SuperAdmin'}
          </h2>
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Painel de Controle</span>
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
              A
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
