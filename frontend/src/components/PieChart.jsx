import React from 'react';

const R = 100;

// Point on the circle at a 0-1 fraction, clockwise from the top.
function point(fraction) {
  const a = fraction * 2 * Math.PI - Math.PI / 2;
  return `${R * Math.cos(a)} ${R * Math.sin(a)}`;
}

// slices: [{ key, label, count, color }], with counts adding up to total.
export default function PieChart({ slices, total, selected, onSelect }) {
  let start = 0;
  return (
    <svg
      className="pie"
      viewBox="-104 -104 208 208"
      role="img"
      aria-label={slices.map((s) => `${s.label}: ${s.count}`).join(', ')}
    >
      {slices.map((s) => {
        const share = s.count / total;
        const from = start;
        start += share;
        const props = {
          fill: s.color,
          className: selected && selected !== s.key ? 'slice dim' : 'slice',
          onClick: () => onSelect(s.key),
        };
        const title = <title>{`${s.label}: ${s.count} (${Math.round(share * 100)}%)`}</title>;
        // An arc can't draw a full circle.
        if (slices.length === 1) return <circle key={s.key} r={R} {...props}>{title}</circle>;
        const d = `M0 0 L${point(from)} A${R} ${R} 0 ${share > 0.5 ? 1 : 0} 1 ${point(start)} Z`;
        return <path key={s.key} d={d} {...props}>{title}</path>;
      })}
    </svg>
  );
}
