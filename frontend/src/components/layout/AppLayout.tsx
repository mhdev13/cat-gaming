import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

interface NavItem {
  to: string;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Menu',    icon: '🏠' },
  { to: '/cats',      label: 'Kucing',  icon: '🐱' },
  { to: '/profile',   label: 'Profil',  icon: '👤' },
  { to: '/settings',  label: 'Setting', icon: '⚙️' },
];

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function AppLayout({ children, title }: AppLayoutProps) {
  const pathname = useLocation().pathname;
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col">
      {/* Top navbar */}
      <header className="sticky top-0 z-40 bg-zinc-900/80 backdrop-blur border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🐱</span>
            <span className="font-black text-orange-500 tracking-tight text-sm hidden sm:block">
              Cat Eating Championship
            </span>
          </div>

          {/* Nav desktop — selalu ada jalur kembali ke Dashboard */}
          <nav className="hidden sm:flex items-center gap-1 ml-4">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  pathname === item.to
                    ? 'bg-orange-500/15 text-orange-300 border border-orange-500/40'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800 border border-transparent'
                }`}
              >
                <span className="mr-1">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400 hidden sm:block">{user?.name}</span>
            <button
              onClick={handleLogout}
              className="text-xs text-zinc-400 hover:text-red-400 transition"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        {title && (
          <h1 className="text-lg font-bold text-white mb-5">{title}</h1>
        )}
        {children}
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="sticky bottom-0 z-40 bg-zinc-900/90 backdrop-blur border-t border-zinc-800 sm:hidden">
        <div className="flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs transition ${
                pathname === item.to
                  ? 'text-orange-500'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
