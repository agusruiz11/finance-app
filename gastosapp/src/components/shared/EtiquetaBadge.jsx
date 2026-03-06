import { useState } from 'react'

const SIZE_CONFIG = {
  sm: {
    padding: 'px-2 py-0.5',
    radius: 'rounded-md',
    logoSize: 16,
    text: 'text-xs',
    gap: 'gap-1',
  },
  md: {
    padding: 'px-3 py-1',
    radius: 'rounded-lg',
    logoSize: 24,
    text: 'text-sm',
    gap: 'gap-1.5',
  },
  lg: {
    padding: 'px-4 py-1.5',
    radius: 'rounded-xl',
    logoSize: 28,
    text: 'text-base',
    gap: 'gap-2',
  },
}

export default function EtiquetaBadge({ etiqueta, size = 'sm', showName = true }) {
  const [logoError, setLogoError] = useState(false)
  const [logoLoaded, setLogoLoaded] = useState(false)

  if (!etiqueta) return null

  const cfg = SIZE_CONFIG[size] || SIZE_CONFIG.sm
  const fontWeight = etiqueta.bold ? 'font-bold' : 'font-medium'

  const style = {
    backgroundColor: etiqueta.bg_color,
    color: etiqueta.font_color,
  }

  const hasEmoji = etiqueta.emoji && etiqueta.emoji.trim() !== ''
  const hasClearbit = etiqueta.clearbit_domain && !logoError

  const renderLogo = () => {
    if (hasEmoji) {
      return (
        <span style={{ fontSize: cfg.logoSize * 0.75 }} className="leading-none select-none">
          {etiqueta.emoji}
        </span>
      )
    }
    if (hasClearbit) {
      return (
        <img
          src={`https://logo.clearbit.com/${etiqueta.clearbit_domain}`}
          alt=""
          width={cfg.logoSize}
          height={cfg.logoSize}
          className="rounded-sm flex-shrink-0 object-contain"
          style={{ opacity: logoLoaded ? 1 : 0, transition: 'opacity 0.2s' }}
          onLoad={() => setLogoLoaded(true)}
          onError={() => setLogoError(true)}
        />
      )
    }
    return null
  }

  return (
    <span
      className={`inline-flex items-center ${cfg.gap} ${cfg.padding} ${cfg.radius} ${cfg.text} ${fontWeight} leading-none whitespace-nowrap select-none`}
      style={style}
    >
      {renderLogo()}
      {showName && <span>{etiqueta.nombre}</span>}
    </span>
  )
}
