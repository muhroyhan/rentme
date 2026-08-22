export interface RatingStarsProps {
  value: number;
  count?: number;
}

/** §6.2.4 RatingStars — `.rating`. */
export function RatingStars({ value, count }: RatingStarsProps) {
  const full = Math.round(value);
  return (
    <span className="rating">
      <span className="stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) =>
          i < full ? '★' : <span key={i} className="star-off">★</span>,
        )}
      </span>
      <span className="count">
        {value.toFixed(1).replace('.', ',')}
        {count !== undefined && ` (${count})`}
      </span>
    </span>
  );
}
