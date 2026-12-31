import { SegmentedControl } from '../common/ListControls';
import { useState } from 'react';
import { ChartNoAxesCombined, ChartSpline, Table2 } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '../../lib/analytics';

const series = ['收入', '商单数', '推广费'] as const;
const colors = ['#5869d6', '#28a889', '#ed785a', '#e8b455', '#9895dc', '#8792a4'];
const axis = { fill: '#636976', fontSize: 11 };
const amount = (n: number) => '¥' + n.toLocaleString('zh-CN');
const tick = (n: number) => Math.abs(n) >= 10000 ? n / 10000 + '万' : n.toLocaleString('zh-CN');

export function EmptyChart({ label }: { label: string }) {
  return <div className="chart-empty"><ChartNoAxesCombined size={30} strokeWidth={1.4} />{label}</div>;
}

function PointDetails({ point }: { point?: TrendPoint }) {
  if (!point) return null;
  return <div className="trend-tip">
    <strong>{point.name}</strong>
    {series.map((key, i) => <div key={key}>
      <i style={{ background: colors[i] }} />{key}<b>{key === '商单数' ? point[key] : amount(point[key])}</b>
    </div>)}
  </div>;
}

export function TrendChart({ data, title }: { data: TrendPoint[]; title: string }) {
  const [metric, setMetric] = useState<typeof series[number]>(() =>
    series.find(key => data.some(point => point[key] !== 0)) ?? '收入');
  const [table, setTable] = useState(false);
  const peak = data.reduce((best, p) => p[metric] > best[metric] ? p : best, data[0]);
  const color = colors[series.indexOf(metric)];
  const axes = <>
    <CartesianGrid vertical={false} stroke="#e3e7ee" strokeDasharray="4 4" />
    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={axis} tickMargin={12} minTickGap={8} interval="preserveStartEnd" />
    <YAxis axisLine={false} tickLine={false} tick={axis} tickMargin={8} width="auto" allowDecimals={metric !== '商单数'} tickFormatter={tick} />
    <Tooltip cursor={{ stroke: color, strokeDasharray: '4 4', fill: '#edeff544' }}
      isAnimationActive={false} content={({ active, payload }) => active ? <PointDetails point={payload?.[0]?.payload} /> : null} />
  </>;
  return <section className="card-pixel report-panel report-trend">
    <div className="report-heading">
      <h2>{title}</h2>
      <div className="flex gap-2 items-center">
        {!table && <SegmentedControl label="趋势指标" value={metric} onChange={setMetric}
          options={series.map(key => ({ value: key, label: key }))} />}
        <button type="button" className="trend-toggle" aria-label={table ? '查看趋势图' : '查看数据表'}
          title={table ? '查看趋势图' : '查看数据表'} onClick={() => setTable(!table)}>
          {table ? <ChartSpline size={17} /> : <Table2 size={17} />}
        </button>
      </div>
    </div>
    {table ? <div className="trend-table" tabIndex={0} role="region" aria-label={title + '明细'}>
      <table><thead><tr><th>时间</th>{series.map(key => <th key={key}>{key}</th>)}</tr></thead>
        <tbody>{data.map(p => <tr key={p.name}>
          <th scope="row">{p.name}</th><td>{amount(p.收入)}</td><td>{p.商单数}</td><td>{amount(p.推广费)}</td>
        </tr>)}</tbody>
      </table>
    </div> : !data.some(p => p[metric] !== 0) ? <EmptyChart label={metric === '收入' ? '暂无该周期的收入数据' : metric === '推广费' ? '该周期暂无推广费用' : '该周期暂无商单'} /> :
      <div key={metric} className="trend-drawing">
        <div className="trend-summary"><i style={{ background: color }} />{metric}峰值
          <b>{metric === '商单数' ? peak[metric] + ' 单' : amount(peak[metric])}</b>{peak.name}
        </div>
        <div className="trend-canvas">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            {metric === '收入' && data.length > 1 ?
              <AreaChart data={data} margin={{ left: 0, right: 12, top: 8, bottom: 6 }} title={title + metric}>
                <defs>
                  <linearGradient id="report-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                {axes}
                <Area type="monotone" dataKey={metric} fill="url(#report-fill)" stroke={color} strokeWidth={2.7}
                  dot={data.length <= 12 && { r: 3.5, fill: 'white', strokeWidth: 2 }}
                  activeDot={{ r: 6, stroke: 'white', strokeWidth: 3 }} isAnimationActive="auto" animationDuration={800} />
              </AreaChart> :
              <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 6 }} title={title + metric}>
                {axes}
                <Bar dataKey={metric} fill={color} maxBarSize={25} radius={[5,5,0,0]} isAnimationActive="auto" animationDuration={520} />
              </BarChart>}
          </ResponsiveContainer>
        </div>
      </div>}
  </section>;
}

export function PlatformChart({ data }: { data: { name: string; value: number }[] }) {
  const [pinned, pin] = useState<number | null>(null);
  const [hover, preview] = useState<number | null>(null);
  const active = hover ?? pinned;
  const selected = active === null ? null : data[active];
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const toggle = (index: number) => pin(pinned === index ? null : index);
  return <section className="card-pixel report-panel platform-panel">
    <div className="report-heading"><h2>平台分布</h2><span>多平台分别计次</span></div>
    {!total ? <EmptyChart label="暂无平台数据" /> :
      <div className="platform-body" onMouseLeave={() => preview(null)}>
        <div className="platform-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {data.map(({ value }, i) => {
              const offset = data.slice(0, i).reduce((sum, d) => sum + d.value, 0) / total * 100;
              const share = value / total * 100;
              const gap = data.length > 1 ? Math.min(0.8, share / 4) : 0;
              return <circle key={i} transform="rotate(-90 60 60)" cx="60" cy="60" r="48" pathLength="100"
                fill="none" stroke={colors[i]} strokeWidth={active === i ? 20 : 15} opacity={active === null || active === i ? 1 : .35}
                strokeDasharray={(share - gap) + ' 100'} strokeDashoffset={-offset - gap / 2}
                onPointerEnter={e => { if (e.pointerType === 'mouse') preview(i); }} onPointerLeave={() => preview(null)} onClick={() => toggle(i)} />;
            })}
          </svg>
          <div key={active}><b>{selected?.value ?? total}</b><span>{selected?.name ?? '合作次数'}</span></div>
        </div>
        <div className="platform-legend">
          {data.map(({ name, value }, i) => <button type="button" key={i} title={name}
            aria-pressed={pinned === i} data-current={active === i}
            onPointerEnter={e => { if (e.pointerType === 'mouse') preview(i); }} onPointerLeave={() => preview(null)}
            onClick={() => toggle(i)}>
            <i style={{ background: colors[i] }} /><span className="truncate">{name}</span>
            <b>{value}</b><span>{+(value / total * 100).toFixed(1)}%</span>
          </button>)}
        </div>
      </div>}
  </section>;
}
