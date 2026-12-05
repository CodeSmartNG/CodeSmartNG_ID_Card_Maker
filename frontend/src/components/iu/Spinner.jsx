// frontend/src/components/ui/Spinner.jsx
const sizeClasses = {
  sm: 'w-5 h-5 border-2',
  md: 'w-10 h-10 border-[3px]',
  lg: 'w-14 h-14 border-4',
};

export default function Spinner({ fullScreen = false, size = 'md', className = '' }) {
  const spinner = (
    <div
      role="status"
      aria-label="Loading"
      className={`${sizeClasses[size] || sizeClasses.md} rounded-full border-slate-200 border-t-indigo-600 animate-spin ${className}`}
    />
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-br from-slate-50 to-indigo-50/50 font-sans">
        <div className="flex flex-col items-center gap-4">
          {spinner}
          <p className="text-sm font-semibold text-slate-500 tracking-wide">
            Loading…
          </p>
        </div>
      </div>
    );
  }

  return spinner;
}
