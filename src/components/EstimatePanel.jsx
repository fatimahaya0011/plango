import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  BedDouble,
  Car,
  Info,
  RefreshCw,
  Route,
  Utensils,
} from 'lucide-react';

function formatPkr(amount) {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

function getSourceLabel(source) {
  switch (source) {
    case 'live-osrm':
      return 'Live OSRM Route';
    case 'live-ors':
      return 'Live OpenRouteService';
    case 'cache':
      return 'Session Cache';
    case 'fallback-json':
      return 'Offline Distance Fallback';
    default:
      return 'Route Estimate';
  }
}

export default function EstimatePanel({
  departureCity,
  destination,
  days,
  travelers,
  budgetStyle,
  estimate,
  hasValidationError,
}) {
  const { distanceKm, durationHours, distanceSource, breakdown, loading, error, refetch } = estimate;

  const budgetLabels = {
    economy: 'Economy',
    midRange: 'Mid-Range',
    luxury: 'Luxury',
  };

  const rows = breakdown
    ? [
        {
          id: 'transport',
          label: 'Transport (Round-Trip)',
          detail: `${distanceKm.toLocaleString('en-PK')} km × 2 × ${travelers} traveler${
            travelers > 1 ? 's' : ''
          } @ PKR ${breakdown.tierRates.transportPerKm}/km`,
          amount: breakdown.transport,
          icon: Car,
          barColor: 'var(--theme-primary)',
        },
        {
          id: 'accommodation',
          label: 'Accommodation',
          detail: `${days} night${days > 1 ? 's' : ''} × ${breakdown.roomsNeeded} room${
            breakdown.roomsNeeded > 1 ? 's' : ''
          } @ PKR ${breakdown.tierRates.stayPerNight.toLocaleString('en-PK')}/night`,
          amount: breakdown.accommodation,
          icon: BedDouble,
          barColor: 'var(--theme-secondary)',
        },
        {
          id: 'food',
          label: 'Food & Miscellaneous',
          detail: `${days} day${days > 1 ? 's' : ''} × ${travelers} traveler${
            travelers > 1 ? 's' : ''
          } @ PKR ${breakdown.tierRates.foodPerDay.toLocaleString('en-PK')}/day`,
          amount: breakdown.food,
          icon: Utensils,
          barColor: 'var(--theme-tertiary)',
        },
      ]
    : [];

  return (
    <motion.section
      layout
      aria-labelledby="estimate-heading"
      className="theme-surface flex h-full flex-col justify-between rounded-md p-6 sm:p-7"
    >
      <div>
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"
          style={{ borderColor: 'var(--theme-border)' }}
        >
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--theme-primary)' }}
            >
              02 / Expense Estimate
            </p>
            <h2
              id="estimate-heading"
              className="mt-1 font-display text-xl font-bold"
              style={{ color: 'var(--theme-heading)' }}
            >
              PKR Cost Breakdown
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              <Info className="h-3 w-3" aria-hidden="true" />
              Estimate Only · Not a Live Quote
            </span>
            {distanceSource && !loading && !error && !hasValidationError && (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-text)',
                }}
              >
                <Route className="h-3 w-3" aria-hidden="true" />
                {getSourceLabel(distanceSource)}
              </span>
            )}
          </div>
        </div>

        {hasValidationError ? (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Resolve the form validation errors to calculate your PKR estimate.
          </div>
        ) : loading ? (
          <div className="mt-5 space-y-3" aria-busy="true" aria-label="Calculating route and budget">
            <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-semibold">Distance &amp; Estimate Unavailable</p>
                <p className="mt-1 text-xs text-rose-800">{error}</p>
                <button
                  type="button"
                  onClick={refetch}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Route Lookup
                </button>
              </div>
            </div>
          </div>
        ) : breakdown ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${departureCity?.name}-${destination?.id}-${days}-${travelers}-${budgetStyle}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22 }}
              className="mt-5 space-y-4"
            >
              {/* Clean Trip Summary */}
              <div
                className="rounded-xl border p-5"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--theme-muted)' }}>
                  <span
                    className="rounded-full border px-2.5 py-1 font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--theme-surface)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-accent-text)',
                    }}
                  >
                    {budgetLabels[budgetStyle]} Tier
                  </span>
                  <span className="tabular-nums font-medium">
                    {departureCity?.name} → {destination?.name} ·{' '}
                    {distanceKm.toLocaleString('en-PK')} km
                    {durationHours ? ` (~${durationHours} hrs)` : ''}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
                  <p className="font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl" style={{ color: 'var(--theme-heading)' }}>
                    {formatPkr(breakdown.total)}
                  </p>
                  <p className="text-sm font-semibold tabular-nums" style={{ color: 'var(--theme-body)' }}>
                    {formatPkr(breakdown.perTraveler)} / traveler
                  </p>
                </div>
              </div>

              {/* Breakdown Items */}
              <ul
                className="divide-y overflow-hidden rounded-xl border"
                style={{
                  borderColor: 'var(--theme-border)',
                  backgroundColor: 'var(--theme-surface)',
                }}
                aria-label="Expense breakdown items"
              >
                {rows.map((item) => {
                  const Icon = item.icon;
                  const sharePct =
                    breakdown.total > 0 ? Math.round((item.amount / breakdown.total) * 100) : 0;

                  return (
                    <li
                      key={item.id}
                      className="p-4"
                      style={{ borderColor: 'var(--theme-border)' }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span
                            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                            style={{
                              backgroundColor: 'var(--theme-accent-soft)',
                              borderColor: 'var(--theme-border)',
                              color: 'var(--theme-primary)',
                            }}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <p
                              className="text-sm font-semibold"
                              style={{ color: 'var(--theme-heading)' }}
                            >
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-xs" style={{ color: 'var(--theme-muted)' }}>
                              {item.detail}
                            </p>
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <p
                            className="text-sm font-bold"
                            style={{ color: 'var(--theme-heading)' }}
                          >
                            {formatPkr(item.amount)}
                          </p>
                          <p
                            className="text-[11px] font-semibold"
                            style={{ color: 'var(--theme-muted)' }}
                          >
                            {sharePct}%
                          </p>
                        </div>
                      </div>

                      <div
                        className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: 'var(--theme-surface-muted)' }}
                      >
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${sharePct}%` }}
                          transition={{ duration: 0.4, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: item.barColor }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </AnimatePresence>
        ) : null}
      </div>

      <p
        className="mt-5 border-t pt-3.5 text-xs leading-relaxed"
        style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-muted)' }}
      >
        Computed from <code className="font-mono font-semibold">rates.json</code> and driving
        distance. Seasonal surges, local 4×4 jeeps, and tolls are not included.
      </p>
    </motion.section>
  );
}
