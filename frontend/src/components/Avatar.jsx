import { getInitials } from '../utils/text';

const COLORS = ['blue', 'green', 'amber', 'purple', 'rose', 'teal'];

/** Initials in a coloured circle. The colour is chosen from the id, so a person always looks the same. */
export default function Avatar({ name, seed = 0, size = 'sm' }) {
  const color = COLORS[Math.abs(Number(seed) || 0) % COLORS.length];
  return (
    <span className={`avatar-chip avatar-${size} avatar-${color}`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}