export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-4xl text-forest-900">{title}</h1>
      {children && <p className="mt-1 text-sm text-pebble-600">{children}</p>}
    </div>
  );
}
