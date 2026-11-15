import { comparisonProducts } from './product-comparison'

export function ProductCards() {
  return (
    <div
      className="grid gap-4 lg:grid-cols-3"
      aria-label="Headphone comparison"
    >
      {comparisonProducts.map((product) => (
        <article
          key={product.name}
          className="rounded-2xl border border-slate-200 p-5"
          aria-label={product.name}
        >
          <h4 className="text-lg font-bold text-slate-950">{product.name}</h4>
          <dl className="mt-4 space-y-3">
            {product.facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-xs text-slate-500">{fact.label}</dt>
                <dd className="mt-1 text-sm font-medium text-slate-800">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  )
}
