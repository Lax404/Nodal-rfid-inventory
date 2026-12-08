import { ArrowDownRight, ArrowUpRight } from '@phosphor-icons/react'
import type { CSSProperties } from 'react'
import { CATEGORIES, CATEGORY_COLORS } from '../types'
import type { Asset, Category } from '../types'
import { formatInt } from '../lib/format'

interface SparklineProps {
  data: number[]
  color?: string
  width?: number
  height?: number
}

export function Sparkline({
  data,
  color = 'var(--volt)',
  width = 84,
  height = 30,
}: SparklineProps) {
  const values = data.length > 1 ? data : [0, 1]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = width / (values.length - 1)
  const points = values.map((value, index) => {
    const x = index * step
    const y = height - 3 - ((value - min) / range) * (height - 6)
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  })
  const line = points.join(' ')
  const area = `${line} L${width} ${height} L0 ${height} Z`

  return (
    <svg
      className="spark"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <path d={area} fill={color} opacity="0.13" />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface ReadVolumeChartProps {
  history: number[]
  readsToday: number
  readsDelta: number
}

export function ReadVolumeChart({ history, readsToday, readsDelta }: ReadVolumeChartProps) {
  const max = Math.max(...history, 1)
  const up = readsDelta >= 0

  return (
    <section className="panel chart-panel" data-reveal>
      <header className="panel-head">
        <div className="panel-heading">
          <span className="panel-eyebrow">Throughput</span>
          <h2>Read volume</h2>
        </div>
        <div className="panel-side">
          <span className="chip chip-quiet">24 h</span>
        </div>
      </header>

      <div className="chart-summary">
        <span className="chart-value">{formatInt(readsToday)}</span>
        <span className={`delta ${up ? 'up' : 'down'}`}>
          {up ? (
            <ArrowUpRight size={12} weight="light" />
          ) : (
            <ArrowDownRight size={12} weight="light" />
          )}
          {up ? '+' : ''}
          {readsDelta.toFixed(1)}%
        </span>
        <span className="chart-caption">tag reads today</span>
      </div>

      <div className="bars">
        {history.map((value, index) => (
          <div
            key={index}
            className={`bar-col ${index === history.length - 1 ? 'is-current' : ''}`}
            title={`${value.toLocaleString('en-US')} reads`}
          >
            <div
              className="bar"
              style={{ '--level': Math.max(0.04, value / max) } as CSSProperties}
            />
          </div>
        ))}
      </div>

      <div className="bar-axis">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>now</span>
      </div>
    </section>
  )
}

interface CategoryDonutProps {
  assets: Asset[]
}

export function CategoryDonut({ assets }: CategoryDonutProps) {
  const counts = CATEGORIES.map((category) => ({
    category,
    count: assets.filter((asset) => asset.category === category).length,
  })).sort((a, b) => b.count - a.count)

  const total = assets.length || 1
  const circumference = 2 * Math.PI * 46
  let offset = 0

  return (
    <section className="panel donut-panel" data-reveal>
      <header className="panel-head">
        <div className="panel-heading">
          <span className="panel-eyebrow">Composition</span>
          <h2>By category</h2>
        </div>
        <div className="panel-side">
          <span className="chip chip-quiet">{assets.length} assets</span>
        </div>
      </header>

      <div className="donut-body">
        <div className="donut-wrap">
          <svg className="donut" viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="rgba(32,26,20,0.08)"
              strokeWidth="11"
            />
            {counts.map(({ category, count }) => {
              if (count === 0) return null
              const share = count / total
              const length = Math.max(share * circumference - 4, 1)
              const dashOffset = -offset * circumference
              offset += share
              return (
                <circle
                  key={category}
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke={CATEGORY_COLORS[category as Category]}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={`${length} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              )
            })}
          </svg>
          <div className="donut-center">
            <strong>{assets.length}</strong>
            <span>assets</span>
          </div>
        </div>

        <div className="legend">
          {counts.map(({ category, count }) => (
            <div className="legend-row" key={category}>
              <span
                className="legend-dot"
                style={{ background: CATEGORY_COLORS[category as Category] }}
              />
              <span className="legend-name">{category}</span>
              <span className="legend-val">
                {count} · {Math.round((count / total) * 100)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
