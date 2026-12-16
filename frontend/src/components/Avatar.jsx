import { initials } from '../lib/format.js';

const PALETTES = [
  ['#dff3ea', '#0b5a44'],
  ['#e6edff', '#2c4cb8'],
  ['#fde9df', '#a4471b'],
  ['#f1e6ff', '#6433a8'],
  ['#ffe9ef', '#a83254'],
  ['#fff3d6', '#8a5a00']
];

function paletteFor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length];
}

export default function Avatar({ name = '', size = 'md', className = '' }) {
  const [background, color] = paletteFor(name);

  return (
    <span
      className={`avatar avatar-${size}${className ? ' ' + className : ''}`}
      style={{ background, color }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
