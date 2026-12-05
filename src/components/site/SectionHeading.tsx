export function SectionHeading({
  eyebrow,
  title,
  children,
  center = false,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-3 text-4xl leading-tight text-forest-900 sm:text-5xl">{title}</h2>
      {children && <div className="mt-4 text-base leading-relaxed text-forest-800/80 sm:text-lg">{children}</div>}
    </div>
  );
}
