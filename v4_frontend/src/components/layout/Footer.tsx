const Footer = () => {
  return (
    <footer className="flex justify-between items-center px-lg py-sm bg-surface-container-lowest border-t border-white/5 fixed bottom-0 right-0 w-full md:w-[calc(100%-280px)] z-40 opacity-80 hover:opacity-100 transition-opacity">
      <div className="font-data-mono text-data-mono text-outline">
        © 2024 Government of Karnataka | Data Refresh: Real-time
      </div>
      <div className="flex gap-md font-data-mono text-data-mono text-outline">
        <a className="hover:text-on-surface transition-colors" href="#">Legal Disclaimer</a>
        <a className="hover:text-on-surface transition-colors" href="#">System Status</a>
        <a className="hover:text-on-surface transition-colors" href="#">Privacy Policy</a>
      </div>
    </footer>
  );
};

export default Footer;
