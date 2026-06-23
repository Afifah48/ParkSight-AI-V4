import { Link, useLocation } from 'react-router-dom';

const navItems = [
    { path: '/dashboard', icon: 'dashboard', label: 'Executive Dashboard' },
    { path: '/map', icon: 'map', label: 'Live Map' },
    { path: '/forecast', icon: 'online_prediction', label: 'Risk Forecast' },
    { path: '/advisor', icon: 'policy', label: 'Enforcement Advisor' },
    { path: '/hotspots', icon: 'local_fire_department', label: 'Emerging Hotspots' },
    { path: '/offenders', icon: 'group_remove', label: 'Repeat Offenders' },
    { path: '/planner', icon: 'route', label: 'Patrol Planner' },
    { path: '/optimizer', icon: 'group', label: 'Resource Optimizer' },
    { path: '/simulator', icon: 'science', label: 'ROI Simulator' },
];

const Sidebar = () => {
    const location = useLocation();

    return (
        <nav className="bg-surface-container dark:bg-surface-container docked left-0 h-full w-[260px] border-r border-outline-variant dark:border-outline-variant fixed top-0 flex flex-col z-40">
            <div className="p-standard-padding border-b border-outline-variant dark:border-outline-variant flex items-center gap-3">
                <img className="w-10 h-10 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC2KuKbYkpcRb5qLoUCqkdnjqE5qbODuXiDN83FUOn3zo7xKoso7EXhf7mmQRJAo4UJdQQriJd8HGRhzaWwFlR_j5R3GAEoAa9xUVVdwTMWZnUliSXlVbuoXdMjze9lx2JukgwRgJmQMHgMvy9QZvJAQUdqSc6d_mWoazLPhgUYBKFUhv2NDds_ILYCjT4tthUco8m5ZNPQ0ZY6fce912FJF-_hhtHiXU02TJl9_7eNANln5Vlsh-zlqS7_asvVdzB4_ZnFzPShEkmJ" alt="Admin" />
                <div>
                    <h1 className="font-headline-md text-headline-md text-primary">BTP Command</h1>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Operational Hub</p>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
                <ul className="space-y-1">
                    {navItems.map(item => {
                        const isActive = location.pathname.startsWith(item.path);
                        return (
                            <li key={item.path}>
                                <Link 
                                    to={item.path} 
                                    className={`flex items-center gap-compact-padding px-standard-padding py-2 cursor-pointer transition-all duration-150 border-l-2 ${isActive ? 'text-primary bg-surface-container-high border-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest border-transparent'}`}
                                >
                                    <span className="material-symbols-outlined" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
                                    <span className="text-sm">{item.label}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <div className="p-standard-padding border-t border-outline-variant">
                <button className="w-full bg-error-container text-on-error-container hover:bg-error hover:text-on-error transition-colors duration-200 font-label-md py-2 rounded flex justify-center items-center gap-2 cursor-pointer">
                    <span className="material-symbols-outlined text-sm">emergency</span>
                    Emergency Dispatch
                </button>
            </div>
        </nav>
    );
};

export default Sidebar;
