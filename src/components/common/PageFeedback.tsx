import { CircleAlert, LoaderCircle, RotateCw } from 'lucide-react';

interface PageFeedbackProps {
  title: string;
  state: 'loading' | 'error';
  loading: string;
  error: string;
  onRetry: () => void;
}

export default function PageFeedback({ title, state, loading, error, onRetry }: PageFeedbackProps) {
  const failed = state === 'error';
  return (
    <div className="space-y-4" role={failed ? 'alert' : 'status'}>
      <h1 className="font-bold text-panda-black">{title}</h1>
      <div className="card-pixel page-feedback">
        {failed ? <CircleAlert className="text-danger" /> : <LoaderCircle className="animate-spin" />}
        <p>{failed ? error : loading}</p>
        {failed && <button type="button" className="btn-secondary" onClick={onRetry}><RotateCw size={14} />重试</button>}
      </div>
    </div>
  );
}
