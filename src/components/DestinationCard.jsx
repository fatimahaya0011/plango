import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar } from 'lucide-react';
import { getDestinationTheme } from '../themes/destinationThemes';
import { getDestinationSummary } from '../services/imageService';

export default function DestinationCard({ destination, isSelected, onSelect }) {
  const cardTheme = getDestinationTheme(destination.id);
  const [imgSrc, setImgSrc] = useState(destination.image);

  useEffect(() => {
    let active = true;
    setImgSrc(destination.image);

    getDestinationSummary(destination)
      .then((summary) => {
        if (active && summary?.imageUrl) {
          setImgSrc(summary.imageUrl);
        }
      })
      .catch(() => {
        // Keep local fallback image
      });

    return () => {
      active = false;
    };
  }, [destination]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.25 }}
      className="h-full"
    >
      <button
        type="button"
        onClick={() => onSelect(destination)}
        aria-pressed={isSelected}
        className="group flex h-full w-full flex-col text-left transition-all duration-300 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        {/* Clean Rounded Photo Frame */}
        <div
          className="relative h-56 w-full overflow-hidden rounded-md bg-slate-900 shadow-sm transition-shadow duration-300 group-hover:shadow-lg"
          style={
            isSelected
              ? { boxShadow: `0 0 0 2.5px ${cardTheme.primary}, 0 14px 28px -10px rgba(15,23,42,0.2)` }
              : undefined
          }
        >
          <img
            src={imgSrc}
            alt={`${destination.name} in ${destination.region}`}
            loading="lazy"
            onError={() => {
              if (imgSrc !== destination.image) {
                setImgSrc(destination.image);
              }
            }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />

          <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
            {isSelected && (
              <span
                className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm"
                style={{ backgroundColor: cardTheme.primary }}
              >
                Active
              </span>
            )}
          </div>
        </div>

        {/* Minimal Editorial Caption */}
        <div className="flex flex-1 flex-col justify-between pt-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3
                className="font-display text-lg font-bold transition-colors"
                style={{ color: isSelected ? cardTheme.primary : 'var(--theme-heading)' }}
              >
                {destination.name}
              </h3>
              <div
                className="flex items-center gap-1"
                title={cardTheme.paletteLabel}
                aria-label={`Color palette: ${cardTheme.paletteLabel}`}
              >
                {cardTheme.swatches.slice(0, 3).map((hex) => (
                  <span
                    key={hex}
                    className="h-2.5 w-2.5 rounded-full border"
                    style={{
                      backgroundColor: hex,
                      borderColor: cardTheme.borderStrong,
                    }}
                  />
                ))}
              </div>
            </div>

            <p className="mt-1 line-clamp-2 text-sm leading-relaxed" style={{ color: 'var(--theme-body)' }}>
              {destination.description}
            </p>
          </div>

          <p
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--theme-muted)' }}
          >
            <Calendar className="h-3.5 w-3.5" style={{ color: cardTheme.primary }} aria-hidden="true" />
            <span>Best: {destination.bestSeason}</span>
            <span>·</span>
            <span style={{ color: cardTheme.primary }}>{cardTheme.name}</span>
          </p>
        </div>
      </button>
    </motion.div>
  );
}
