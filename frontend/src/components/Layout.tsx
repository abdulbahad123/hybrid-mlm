import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownToLine,
  BarChart3,
  ChevronRight,
  CreditCard,
  Home,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  PlusCircle,
  Shield,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CryptoWalletDrawer } from './CryptoWalletDrawer';

interface MenuGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  to?: string;
  items?: { label: string; to: string }[];
}

export const Layout: React.FC<{ title?: string; children: React.ReactNode }> = ({ title = 'Dashboard', children }) => {
  const { user, logout, refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [walletDrawerOpen, setWalletDrawerOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const homeRoute = isAdmin ? '/admin' : '/dashboard/user';

  const menus: MenuGroup[] = useMemo(() => {
    if (isAdmin) {
      return [
        { id: 'admin-overview', label: 'Admin Dashboard', icon: <Home className="w-4 h-4" />, to: '/admin' },
        { id: 'admin-users', label: 'Manage Users', icon: <Users className="w-4 h-4" />, to: '/admin/users' },
        { id: 'admin-genealogy', label: 'Genealogy Tree', icon: <Users className="w-4 h-4" />, to: '/admin/genealogy' },
        { id: 'admin-withdrawals', label: 'Withdrawals', icon: <ArrowDownToLine className="w-4 h-4" />, to: '/admin/withdrawals' },
        { id: 'admin-tickets', label: 'Support Tickets', icon: <LifeBuoy className="w-4 h-4" />, to: '/admin/tickets' },
        { id: 'admin-settings', label: 'System Settings', icon: <Shield className="w-4 h-4" />, to: '/admin/settings' },
      ];
    }

    return [
      { id: 'dashboard', label: 'Dashboard', icon: <Home className="w-4 h-4" />, to: '/dashboard/user' },
      {
        id: 'profile',
        label: 'My Profile',
        icon: <UserIcon className="w-4 h-4" />,
        items: [
          { label: 'Profile', to: '/user/profile' },
          { label: 'Edit Profile', to: '/user/profile/edit' },
          { label: 'Account Setting', to: '/user/accountsettings/create' },
          { label: 'Add Fund (Crypto)', to: '/user/fund/add' },
        ],
      },
      {
        id: 'genealogy',
        label: 'My Genealogy',
        icon: <Users className="w-4 h-4" />,
        items: [
          { label: 'Direct', to: '/direct-users' },
          { label: 'Generation', to: '/team-users' },
          { label: 'Genealogy Tree', to: '/genealogy-tree' },
          { label: 'ALL Autopool Tree', to: '/user/pool' },
          { label: 'Autopool Tree', to: '/user/pool-tree' },
          { label: 'Matrix Tree (2xN)', to: '/matrix-tree' },
        ],
      },
      {
        id: 'withdrawal',
        label: 'Withdrawal',
        icon: <ArrowDownToLine className="w-4 h-4" />,
        items: [
          { label: 'Withdrawal', to: '/user/payout' },
          { label: 'Withdrawal Report', to: '/user/my-withdrawals' },
          { label: 'Transfer Fund', to: '/user/fund/transfer' },
          { label: 'Fund Convert', to: '/user/walletinternal/transfer' },
        ],
      },
      {
        id: 'topup',
        label: 'Topup',
        icon: <CreditCard className="w-4 h-4" />,
        items: [
          { label: 'Member Topup', to: '/user/topup/index' },
          { label: 'Topup History', to: '/user/order/history' },
          { label: 'Add Fund History', to: '/add-fund/history' },
        ],
      },
      {
        id: 'income-details',
        label: 'Income Details',
        icon: <PlusCircle className="w-4 h-4" />,
        items: [
          { label: 'Direct Income', to: '/income/details/direct' },
          { label: 'level Income', to: '/income/details/level' },
          { label: 'Rebirth Income', to: '/income/details/pool' },
          { label: 'AutoPool Income', to: '/income/details/autopool' },
        ],
      },
      { id: 'income-report', label: 'Income Report', icon: <BarChart3 className="w-4 h-4" />, to: '/user/income-report' },
      { id: 'support', label: 'Support', icon: <LifeBuoy className="w-4 h-4" />, to: '/user/support' },
    ];
  }, [isAdmin]);

  const toggleMenu = (id: string) => setOpenMenus((p) => ({ ...p, [id]: !p[id] }));

  const handleLogout = async () => {
    await logout();
    navigate(isAdmin ? '/admin/login' : '/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#110a24]/90 backdrop-blur-2xl border-r border-purple-500/20">
      <div className="px-5 py-6 flex items-center gap-3">
        <div className="flex gap-1 items-end">
          <span className="w-1.5 h-5 bg-white rounded-full" />
          <span className="w-1.5 h-3.5 bg-white rounded-full" />
          <span className="w-1.5 h-6 bg-white rounded-full" />
        </div>
        <Link to={homeRoute} className="text-sm font-extrabold italic text-white tracking-tight">
          Nooryak Tech
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 space-y-1.5">
        {menus.map((m) => {
          const activeDirect = m.to && location.pathname === m.to;
          const activeChild = m.items?.some((i) => i.to === location.pathname);
          const isOpen = !!openMenus[m.id] || !!activeChild;

          if (m.to) {
            return (
              <Link
                key={m.id}
                to={m.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
                  activeDirect ? 'hybrid-active-pill text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </Link>
            );
          }

          return (
            <div key={m.id}>
              <button
                type="button"
                onClick={() => toggleMenu(m.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
                  activeChild ? 'bg-purple-600/25 text-white border border-purple-400/30' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  {m.icon}
                  <span>{m.label}</span>
                </span>
                <ChevronRight className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
              </button>
              {isOpen && m.items && (
                <div className="mt-1 ml-5 pl-3 border-l border-purple-500/25 space-y-1">
                  {m.items.map((sub) => (
                    <Link
                      key={sub.to}
                      to={sub.to}
                      onClick={() => setMobileOpen(false)}
                      className={`block px-3 py-2 rounded-xl text-xs transition-colors ${
                        location.pathname === sub.to ? 'text-purple-200 bg-purple-600/30 font-semibold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 transition-colors mt-2"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </nav>

      <div className="p-5 text-[11px] text-slate-400 border-t border-purple-500/15 space-y-1">
        <div className="font-bold text-white">Stake On Personal</div>
        <div>© 2025 All Rights Reserved</div>
        <div className="text-[10px] text-slate-400">Made with ❤️ by Nooryak Tech</div>
      </div>
    </div>
  );

  return (
    <div className="h-screen overflow-hidden bg-hybrid-purple text-white flex">
      <aside className="hidden lg:flex flex-col w-[260px] h-screen shrink-0">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-[260px] h-full"><SidebarContent /></div>
          <div className="flex-1 bg-black/75" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 h-screen overflow-y-auto flex flex-col">
        <header className="px-5 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-xl bg-white/10">
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-400/30 flex items-center justify-center text-white">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-white">{title}</h1>
          </div>

          <div className="flex items-center gap-3">
            {!isAdmin && (
              <button
                onClick={() => setWalletDrawerOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600/25 hover:bg-purple-600/40 border border-purple-400/35 text-purple-200 text-xs font-semibold"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Test Wallet</span>
              </button>
            )}

            <Link
              to={isAdmin ? '/admin' : '/user/profile'}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl hybrid-glass"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-cyan-400 flex items-center justify-center text-xs font-bold uppercase">
                {user?.first_name?.[0] || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-white leading-tight">
                  {user?.first_name} {user?.last_name}
                </div>
                <div className="text-[10px] text-purple-300">{user?.role}</div>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 pb-8 max-w-[1560px] w-full mx-auto">{children}</main>
      </div>

      <CryptoWalletDrawer open={walletDrawerOpen} onClose={() => setWalletDrawerOpen(false)} onWalletUpdated={refreshUser} />
    </div>
  );
};
