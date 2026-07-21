export default function Skeleton({ lines = 3, className = '' }) {
  return <div className={`int-skeleton ${className}`}>{Array.from({ length: lines }).map((_, index) => <span key={index} />)}</div>;
}
