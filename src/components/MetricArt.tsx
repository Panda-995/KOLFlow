import { Check } from 'lucide-react';

// 纸张逐层展开，保留纯装饰图形，避免把装饰误读为商单历史数据。
export function OrderStack() {
  return (
    <svg className="order-stack" aria-hidden="true" viewBox="0 0 88 86" fill="none">
      {[22, 11, 0].map((y, index) => (
        <g key={y} transform={'translate(0 ' + y + ')'}>
          <g className="order-sheet">
            <path d="M6 27v6q0 3 4 5l29 16q5 3 10 0l29-16q4-2 4-5v-6" fill={['#97abf5','#647be1','#384fba'][index]} />
            <path d="M10 22 39 6q5-3 10 0l29 16q8 5 0 10L49 48q-5 3-10 0L10 32q-8-5 0-10Z" fill={['#e1e8ff','#a0b2ff','#627df1'][index]} />
            {index === 2 && <path d="m28 26 13-7m-7 11 18-10m-11 14 18-10" stroke="white" strokeWidth="3" strokeLinecap="round" />}
          </g>
        </g>
      ))}
    </svg>
  );
}

export function CompletionDial({ percent }: { percent: number }) {
  return (
    <span className="completion-dial" aria-hidden="true">
      <svg className="progress-ring" viewBox="0 0 42 42">
        <circle cx="21" cy="21" r="17" stroke="#dcedea" />
        <circle pathLength="100" cx="21" cy="21" r="17" stroke="currentColor"
          strokeLinecap={percent ? 'round' : 'butt'} strokeDasharray="100" strokeDashoffset={100 - percent} />
      </svg>
      <Check size={23} strokeWidth={3} />
    </span>
  );
}
