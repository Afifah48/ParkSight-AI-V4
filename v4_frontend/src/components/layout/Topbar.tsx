interface TopbarProps {
    title: string;
}

const Topbar = ({ title }: TopbarProps) => (
    <header className="bg-surface-container-low border-b border-outline-variant h-14 flex justify-between items-center w-full px-gutter-md z-30 shrink-0">
        <div className="flex items-center gap-4">
            <h2 className="font-headline-md text-[18px] font-semibold text-primary">{title}</h2>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-primary cursor-pointer">
                <span className="material-symbols-outlined hover:bg-surface-variant p-1.5 rounded-full transition-colors">notifications</span>
                <span className="material-symbols-outlined hover:bg-surface-variant p-1.5 rounded-full transition-colors">settings</span>
            </div>
            <img 
                className="w-8 h-8 rounded-full border border-outline-variant object-cover ml-2" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDUuIxOKWrwz40yfowUEdVVevyGxRuVVfmEjcc9nxXa19SCCa46sjDHx35Q38W9GzsZMwHWJurOGUx40zNmyE5aWRVXHJ_S8DFKpzcO0lcrhNsT30w7-jIVby20xaqmNs09keQ8UXc61TQRBjSl17-ki45cDXMkoQg2t-TW4dPA9Ah2NjL69Ii4VznurBogwRHnVdgtKhqAVFKvx5Xq84O3-57DhozJs5E-a1g46e1VWaB7eiTbD8jaPlW65J2_rjATLmIY58_3SvLf" 
                alt="Profile"
            />
        </div>
    </header>
);

export default Topbar;
