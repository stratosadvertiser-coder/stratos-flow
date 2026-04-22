export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-brand-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center mb-6 gap-2">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-bold">S</div>
          <div>
            <div className="text-base font-semibold leading-none">StratosFlow</div>
            <div className="text-[11px] text-slate-500 mt-1">Internal Ticketing</div>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
