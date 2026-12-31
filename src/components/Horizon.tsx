import { useId } from 'react';

// 用同一幅像素海景连接登录页和月度目标。所有渐变都随实例生成独立的 id。
export default function Horizon() {
  const id = useId();
  return (
    <svg aria-hidden="true" className="horizon" viewBox="0 0 160 96" preserveAspectRatio="xMaxYMid slice" shapeRendering="crispEdges">
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor="#22232c" /><stop offset=".35" stopColor="#494359" />
          <stop offset=".59" stopColor="#c56767" /><stop offset=".68" stopColor="#ffae78" />
          <stop offset=".69" stopColor="#a26068" /><stop offset="1" stopColor="#292938" />
        </linearGradient>
        <linearGradient id={id + 'sun'} x2="0" y2="1">
          <stop stopColor="#fff0bf" /><stop offset="1" stopColor="#ff8064" />
        </linearGradient>
        <g id={id + 'pine'} fill="#191a26">
          <path d="M0 0h1v3h1v2h1v1H2v2h1v2h1v1H2v1h1v2h2v1H1v3H0v-3h-4v-1h2v-2h1v-1h-2v-1h1V8h1V6h-1V5h1V3h1z" />
        </g>
      </defs>
      <path fill={'url(#'+id+'sky)'} d="M0 0h160v96H0z" />
      <g className="shooting-star" fill="#ffe4bd">
        <path d="M84 25h2v2h-2zM86 24h2v1h-2zM88 23h2v1h-2zM90 22h2v1h-2zM92 21h2v1h-2z" />
      </g>
      <path className="starlight" fill="#ffdfc9" d="M66 14h1v1h-1zM84 6h1v1h-1zM130 23h1v1h-1zM106 16h1v1h-1zM146 9h1v1h-1zM78 30h1v1h-1zM93 20h1v3h-1zM92 21h3v1h-3zM137 13h1v3h-1zM136 14h3v1h-3z" />
      <g className="sunset">
        <path fill={'url(#'+id+'sun)'} d="M105 29h12v1h3v2h3v2h2v3h2v4h1v10h-1v4h-2v3h-2v2h-3v2h-3v1h-12v-1h-3v-2h-3v-2h-2v-3h-2v-4h-1V41h1v-4h2v-3h2v-2h3v-2h3z"/>
      </g>
      <path className="sun-clouds" fill="#f38972" d="M82 50h22v1H82zM117 46h37v1h-37zM121 44h8v1h-8zM95 55h38v1H95zM97 58h27v2H97zM55 42h25v1H55zM72 40h16v1H72z" />
      <path fill="#885369" d="M0 38h66v5h4v3h4v4h5v2h3v4h7v2h8v3h5v2h7v3H0zM117 66v-3h7v-2h5v-3h4v-3h5v-1h5v-4h6v-2h11v18z"/>
      <path fill="#463951" d="M0 40h41v4h7v4h6v3h6v4h8v3h9v3h5v3h11v2h4v2H0zM124 68v-2h8v-4h5v-2h6v-3h5v-4h6v-3h6v18z"/>
      <path className="sun-glints" fill="#ffb17e" d="M100 66h21v1h-21zM104 68h16v1h-16zM99 70h16v1H99zM116 70h7v1h-7zM106 72h14v1h-14zM101 74h13v1h-13zM107 76h9v1h-9zM102 79h10v1h-10zM110 82h6v1h-6zM95 84h13v1H95z" />
      <path className="sea-glints" fill="#f29482" opacity=".6" d="M72 71h15v1H72zM90 75h6v1h-6zM119 78h13v1h-13zM123 74h19v1h-19zM130 71h5v1h-5zM88 81h16v1H88zM106 87h11v1h-11z"/>
      <path fill="#282638" d="M0 56h46v3h5v2h8v4h6v2h5v3h6v2h4v2h9v2h9v1H0zM119 85v-2h8v-2h7v-4h8v-4h4v-2h6v-3h8v17z" />
      <path fill="#191a26" d="M0 62h35v4h9v4h6v3h7v4h9v2h4v4h10v4h8v2h9v3h26v-3h8v-3h6v-4h6v-5h10v-3h7v22H0z" />
      {[[44,54],[51,61],[55,54],[62,67],[69,69],[150,61],[143,69],[156,53],[135,75]].map(([x,y]) =>
        <use key={x} href={'#'+id+'pine'} x={x} y={y} />)}
    </svg>
  );
}
