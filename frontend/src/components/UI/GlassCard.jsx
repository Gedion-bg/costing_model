import React from 'react';

/**
 * GlassCard – The fundamental surface component for the Liquid Glass design system.
 * Provides a frosted glass appearance with a subtle border and backdrop blur.
 *
 * @param {React.ReactNode} children - Content to be placed inside the card.
 * @param {string} className - Additional Tailwind classes to extend or override default styles.
 * @param {boolean} hoverable - If true, adds a hover effect (scale and border color change).
 * @param {function} onClick - Optional click handler.
 */
export default function GlassCard({ children, className = '', hoverable = false, onClick }) {
  return (
    <div
      className={`
        bg-navy/30 backdrop-blur-xl 
        border border-white/10 
        rounded-2xl 
        shadow-2xl shadow-black/20
        ${hoverable ? 'hover:scale-[1.01] hover:border-emerald-500/30 transition-all duration-200 cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
}