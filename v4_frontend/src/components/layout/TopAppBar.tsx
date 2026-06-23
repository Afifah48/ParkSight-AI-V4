const TopAppBar = () => {
  return (
    <header className="flex justify-between items-center px-lg h-20 bg-surface/70 backdrop-blur-xl border-b border-white/10 shadow-[0_0_15px_rgba(0,242,255,0.1)] fixed top-0 right-0 w-full md:w-[calc(100%-280px)] z-40 focus-within:ring-1 focus-within:ring-primary-container">
      {/* Mobile Brand (Hidden on Desktop) */}
      <div className="md:hidden">
        <h1 className="font-headline-md text-headline-md font-bold text-primary-container tracking-tight">ParkSight AI</h1>
      </div>

      {/* Search Area */}
      <div className="hidden md:flex items-center bg-black/40 border border-white/10 rounded px-sm py-xs w-64 focus-within:border-primary-container/50 transition-colors">
        <span className="material-symbols-outlined text-on-surface-variant text-sm mr-sm">search</span>
        <input 
          className="bg-transparent border-none outline-none text-data-mono font-data-mono text-on-surface w-full placeholder:text-on-surface-variant/50 focus:ring-0 p-0 text-sm" 
          placeholder="Search entity or location..." 
          type="text"
        />
      </div>

      {/* Context Links */}
      <div className="hidden lg:flex items-center gap-xl font-label-caps text-label-caps text-on-surface-variant">
        <a className="hover:text-primary-fixed transition-colors" href="#">Zone</a>
        <a className="hover:text-primary-fixed transition-colors" href="#">Station</a>
        <a className="hover:text-primary-fixed transition-colors" href="#">Time Window</a>
      </div>

      {/* Trailing Actions */}
      <div className="flex items-center gap-md text-on-surface-variant">
        <button className="hover:text-primary-fixed transition-colors relative">
          <span className="material-symbols-outlined">notifications</span>
          <span className="absolute top-0 right-0 w-2 h-2 bg-error rounded-full animate-pulse"></span>
        </button>
        <button className="hover:text-primary-fixed transition-colors">
          <span className="material-symbols-outlined">sensors</span>
        </button>
        <button className="hover:text-primary-fixed transition-colors">
          <span className="material-symbols-outlined">settings</span>
        </button>
        <img 
          alt="Admin Avatar" 
          className="w-8 h-8 rounded border border-white/20 object-cover ml-sm md:hidden" 
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCVBM7Ah7yBiNMuKDNjcXKLXsa3QwYm8_6LreQ9_07mAFoWEqfPrYBk7c2_yAo0lmsrzvYrjHG-C-sc4w3FWUKow60nwTpMs7ddMR4mM1nNsCP207I7pTpnQfJWAIiIg0pWW0bW2luN8CRRZhJHrCoUItDTF1bgC9mOjx9ySSOxokFpJISIDhLnHY0hfcflNmBlYB_sDK-RIG7g5OAPpoWStynItrfDAlCINw38O2EjeIlIfuMB-CSkezOXNZA2H8bI83U5IQkKawI"
        />
      </div>
    </header>
  );
};

export default TopAppBar;
