interface PageStepperProps {
  onDelta: (delta: number) => void
}

export function PageStepper({ onDelta }: PageStepperProps) {
  const steps = [
    { label: '−1', delta: -1 },
    { label: '+1', delta: 1 },
    { label: '+10', delta: 10 },
  ] as const
  return (
    <div
      className="flex flex-1 min-w-0 rounded-xl overflow-hidden border border-black/10 dark:border-white/15 bg-ios-light-surface-1 dark:bg-ios-dark-surface-1"
      role="group"
      aria-label="Ajustar página"
    >
      {steps.map((step, index) => (
        <button
          key={step.label}
          type="button"
          className={`flex-1 min-w-0 py-2.5 text-sm font-semibold text-indigo-600 dark:text-indigo-300 active:bg-black/5 dark:active:bg-white/10 ${
            index > 0 ? 'border-l border-black/10 dark:border-white/15' : ''
          }`}
          onClick={() => onDelta(step.delta)}
        >
          {step.label}
        </button>
      ))}
    </div>
  )
}