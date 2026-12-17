import './GlassSelector.css';

export default function GlassSelector({ label, options, selected, onSelect }) {
  return (
    <div
      className="glass-selector"
      role="group"
      aria-label={label}
      style={{ '--count': options.length }}
    >
      {options.map(option => (
        <button
          type="button"
          key={option.key}
          aria-pressed={option.key === selected}
          onClick={() => onSelect(option.key)}
        >
          {option.icon}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
