export interface StepWizardProps {
  steps: string[];
  currentStep: number; // 1-indexed
}

/** §6.2.4 StepWizard — 4-step item wizard, `.wizard-steps`. */
export function StepWizard({ steps, currentStep }: StepWizardProps) {
  return (
    <ol className="wizard-steps">
      {steps.map((label, i) => {
        const step = i + 1;
        const cls = step < currentStep ? 'is-done' : step === currentStep ? 'is-active' : '';
        return (
          <li key={label} className={cls} data-step={step}>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
