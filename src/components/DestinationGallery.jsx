import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import DestinationCard from './DestinationCard';

export default function DestinationGallery({
  destinations,
  selectedDestinationId,
  onSelectDestination,
}) {
  const [activeTag, setActiveTag] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const availableTags = useMemo(() => {
    const tagSet = new Set();
    destinations.forEach((d) => {
      d.tags?.forEach((t) => tagSet.add(t));
    });
    return ['all', ...Array.from(tagSet)];
  }, [destinations]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchesTag = activeTag === 'all' || d.tags?.includes(activeTag);
      const matchesQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q);
      return matchesTag && matchesQuery;
    });
  }, [destinations, activeTag, searchQuery]);

  return (
    <section
      id="destinations"
      aria-labelledby="gallery-heading"
      className="theme-surface scroll-mt-20 rounded-md p-6 sm:p-10"
    >
      {/* Editorial Header + Pill Search */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <span
            className="inline-block rounded-full border px-3.5 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-accent-text)',
            }}
          >
            Highlights
          </span>
          <h2
            id="gallery-heading"
            className="mt-3 font-display text-3xl font-bold tracking-tight"
            style={{ color: 'var(--theme-heading)' }}
          >
            Choose a place for your next trip
          </h2>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--theme-body)' }}>
            Compare destinations, then apply your choice to the trip planner.
          </p>
        </div>

        {/* Pill Search Bar */}
        <div className="relative flex w-full items-center rounded-full border bg-white p-1.5 shadow-sm lg:w-80"
          style={{ borderColor: 'var(--theme-border-strong)' }}
        >
          <label htmlFor="gallery-search" className="sr-only">
            Filter destinations
          </label>
          <Search
            className="ml-3 h-4 w-4 shrink-0"
            style={{ color: 'var(--theme-muted)' }}
            aria-hidden="true"
          />
          <input
            id="gallery-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search destinations..."
            className="w-full bg-transparent px-3 py-1.5 text-sm focus:outline-none"
            style={{ color: 'var(--theme-heading)' }}
          />
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: 'var(--theme-primary)' }}
            aria-hidden="true"
          >
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Tag Filters */}
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by destination type">
        {availableTags.map((tag) => {
          const active = activeTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              aria-pressed={active}
              className="min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold capitalize transition-all duration-200 focus:outline-none focus-visible:ring-2"
              style={{
                backgroundColor: active ? 'var(--theme-primary)' : 'var(--theme-surface-muted)',
                borderColor: active ? 'var(--theme-primary)' : 'var(--theme-border)',
                color: active ? 'var(--theme-primary-contrast)' : 'var(--theme-body)',
              }}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div
          className="mt-8 rounded-md border p-10 text-center text-sm"
          style={{
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-body)',
          }}
        >
          No destinations match your filter. Clear the search or select another tag.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dest) => (
            <DestinationCard
              key={dest.id}
              destination={dest}
              isSelected={dest.id === selectedDestinationId}
              onSelect={onSelectDestination}
            />
          ))}
        </div>
      )}
    </section>
  );
}
