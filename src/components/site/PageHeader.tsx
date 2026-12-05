/** Title band at the top of inner pages. */
export function PageHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="leaf-pattern pt-32 pb-14 text-cream-50 sm:pt-40 sm:pb-20">
      <div className="container-x">
        <p className="eyebrow !text-leaf-200">{eyebrow}</p>
        <h1 className="mt-3 text-5xl sm:text-6xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-cream-100/85">{intro}</p>}
      </div>
    </section>
  );
}
