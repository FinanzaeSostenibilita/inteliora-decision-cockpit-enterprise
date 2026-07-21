const glyphs = {
  dashboard: 'M4 6h7v6H4V6Zm9 0h7v4h-7V6ZM4 14h7v4H4v-4Zm9-2h7v6h-7v-6Z',
  ai: 'M12 3l1.4 4.2L18 8.6l-4.6 1.4L12 15l-1.4-5L6 8.6l4.6-1.4L12 3Zm6 10l.8 2.2L21 16l-2.2.8L18 19l-.8-2.2L15 16l2.2-.8L18 13ZM6 13l.8 2.2L9 16l-2.2.8L6 19l-.8-2.2L3 16l2.2-.8L6 13Z',
  alert: 'M12 3 2.8 20h18.4L12 3Zm0 5.5c.6 0 1 .4 1 1V14c0 .6-.4 1-1 1s-1-.4-1-1V9.5c0-.6.4-1 1-1Zm0 9.8a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z',
  search: 'M10.5 4a6.5 6.5 0 0 1 5.1 10.5l4 4-1.4 1.4-4-4A6.5 6.5 0 1 1 10.5 4Zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z',
  export: 'M12 3l4 4h-3v7h-2V7H8l4-4ZM5 13h2v5h10v-5h2v7H5v-7Z',
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4 6.4 5Z',
  add: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z',
  settings: 'M19.4 13.5a7.8 7.8 0 0 0 .1-1.5 7.8 7.8 0 0 0-.1-1.5l2-1.5-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2h-4l-.4 2.6A7.6 7.6 0 0 0 7 6.1l-2.4-1-2 3.4 2 1.5a7.8 7.8 0 0 0-.1 1.5c0 .5 0 1 .1 1.5l-2 1.5 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5L10 22h4l.4-2.6a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.5ZM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 8a8 8 0 0 1 16 0H4Z',
  table: 'M4 5h16v14H4V5Zm2 2v3h12V7H6Zm0 5v5h5v-5H6Zm7 0v5h5v-5h-5Z',
  chart: 'M5 19V5h2v14H5Zm6 0V9h2v10h-2Zm6 0V3h2v16h-2Z',
  risk: 'M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3Zm0 3.2 5.5 2.1V11c0 3.5-2.2 6.8-5.5 8-3.3-1.2-5.5-4.5-5.5-8V7.3L12 5.2Z',
  finance: 'M4 19h16v2H4v-2Zm2-8h3v6H6v-6Zm5-5h3v11h-3V6Zm5 3h3v8h-3V9ZM4 4h16v2H4V4Z'
};

export default function Icon({ name = 'dashboard', size = 18, className = '', title }) {
  const path = glyphs[name] || glyphs.dashboard;
  return (
    <svg className={`int-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" role={title ? 'img' : 'presentation'} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <path d={path} />
    </svg>
  );
}
