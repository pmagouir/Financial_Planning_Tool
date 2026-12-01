import { Component, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Called by "Try again" before the boundary re-renders its children. */
  onRetry: () => void;
  /** Called after the user confirms "Reset my plan". */
  onResetPlan: () => void;
}

interface ErrorBoundaryState {
  failed: boolean;
}

// Keeps one failing view (a render error, or a screen whose code chunk failed to download) from
// emptying the whole app (QA-R-04). Navigation stays mounted; the panel shows a calm recover screen.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Kept in the console for debugging; nothing leaves the browser.
    console.error('A view failed to render', error, info.componentStack);
  }

  private retry = () => {
    this.props.onRetry();
    this.setState({ failed: false });
  };

  private resetPlan = () => {
    this.props.onResetPlan();
    this.setState({ failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return <RecoverScreen onRetry={this.retry} onResetPlan={this.resetPlan} />;
  }
}

function RecoverScreen({ onRetry, onResetPlan }: { onRetry: () => void; onResetPlan: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="fintech-card mx-auto max-w-xl p-6 sm:p-8" role="alert">
      <h2 className="text-xl font-semibold text-text-primary">This page could not load</h2>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        Your plan is still saved in this browser. Try again first. If this page keeps failing, you
        can reset your plan to the starting values.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={onRetry}>Try again</Button>
        <Button variant="ghost" onClick={() => setConfirming(true)}>
          Reset my plan
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Reset your plan?"
        body="This deletes every value you entered in this browser and starts over. It cannot be undone. You can export your plan first from the plan data menu."
        confirmLabel="Reset my plan"
        cancelLabel="Keep my plan"
        onConfirm={() => {
          setConfirming(false);
          onResetPlan();
        }}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
