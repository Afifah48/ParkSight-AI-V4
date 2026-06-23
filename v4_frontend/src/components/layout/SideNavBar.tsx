import { Link, useLocation } from 'react-router-dom';

const navLinks = [
  { path: '/dashboard', label: 'Executive Dashboard', icon: 'dashboard' },
  { path: '/map', label: 'City Risk Map', icon: 'map' },
  { path: '/intelligence', label: 'Hotspot Intelligence', icon: 'analytics' },
  { path: '/emerging', label: 'Emerging Hotspots', icon: 'trending_up' },
  { path: '/offenders', label: 'Repeat Offenders', icon: 'gavel' },
  { path: '/forecast', label: 'Risk Forecast', icon: 'query_stats' },
  { path: '/optimizer', label: 'Resource Optimizer', icon: 'group_work' },
  { path: '/advisor', label: 'AI Advisor', icon: 'smart_toy' },
  { path: '/patrol', label: 'Patrol Planner', icon: 'route' },
  { path: '/simulator', label: 'ROI Simulator', icon: 'calculate' },
];

const SideNavBar = () => {
  const location = useLocation();

  return (
    <nav className="hidden md:flex flex-col h-full py-lg bg-surface/70 backdrop-blur-xl border-r border-white/10 fixed left-0 top-0 w-[280px] z-50">
      <div className="px-lg mb-xl">
        <h1 className="font-headline-md text-headline-md font-bold text-primary-container tracking-tight">ParkSight AI</h1>
        <p className="font-data-mono text-data-mono text-on-surface-variant mt-xs opacity-70">Bengaluru Authority</p>
      </div>

      <ul className="flex flex-col space-y-2 px-md flex-grow font-label-caps text-label-caps overflow-y-auto">
        {navLinks.map((link) => {
          const isActive = location.pathname === link.path;
          return (
            <li key={link.path}>
              <Link
                to={link.path}
                className={`flex items-center gap-md px-md py-sm border-l-4 transition-all duration-200 cursor-pointer active:scale-95 ${
                  isActive
                    ? 'border-primary-container bg-gradient-to-r from-primary-container/20 to-transparent text-primary-container hover:bg-white/5'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-white/5 pl-[20px]'
                }`}
              >
                <span className="material-symbols-outlined" style={isActive ? { fontVariationSettings: "'FILL' 1" } : { fontVariationSettings: "'FILL' 0" }}>
                  {link.icon}
                </span>
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto px-lg flex items-center gap-md pt-md border-t border-white/5">
        <img
          alt="Command Center Admin"
          className="w-10 h-10 rounded-full border border-white/20 object-cover"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCwJeGEVEPBGgj1C87qL38IGNRd00LR7WpiSIVs8dUHmF9Y5GScyVtPzVZeuZVcrY-rG2ONHrCI7sMBsuA3eTlRTSVbzrV-R8l2TUdUuqrWubX64OL3L5JvM86zMpjmS9qQlumuI27_68pBMfOWliRFrA96YvBMb-g35uCnLW0cxJWwa5Gnq9OPFqpMk_RZNPLx0y2SQNJeU0iHcZ0tgZ5jIz1mjKfyWWf5HYpU-vZP4cV4kKa_kgt2y3hSaAiLgqTtJOoqaV0ZNTo"
        />
        <div className="font-data-mono text-data-mono">
          <p className="text-on-surface">Admin.blr</p>
          <p className="text-on-surface-variant opacity-60 text-[10px]">L4 Access</p>
        </div>
      </div>
    </nav>
  );
};

export default SideNavBar;
