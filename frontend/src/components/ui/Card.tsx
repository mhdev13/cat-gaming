import { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
}

export default function Card({ glow = false, className = '', children, ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl bg-zinc-900 border border-zinc-800 p-5 ${
        glow ? 'shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 transition-shadow' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
