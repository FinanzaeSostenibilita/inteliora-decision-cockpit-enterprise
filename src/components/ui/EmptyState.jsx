import Icon from './Icon';
import Button from './Button';

export default function EmptyState({ icon = 'dashboard', title, description, actionLabel, onAction }) {
  return <section className="int-empty-state"><Icon name={icon} size={34}/><h3>{title}</h3><p>{description}</p>{actionLabel ? <Button icon="add" onClick={onAction}>{actionLabel}</Button> : null}</section>;
}
