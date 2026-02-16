'use client'

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { motion, useSpring } from 'framer-motion'

const SPRING_CONFIG = { stiffness: 400, damping: 30 }
const RUBBER_SPRING = { stiffness: 200, damping: 12, mass: 0.6 }
const INDICATOR_OFFSET = 8

export type OptionId = 'red' | 'blue' | 'green'

const OPTIONS: { id: OptionId; label: string }[] = [
  { id: 'red', label: 'Red' },
  { id: 'blue', label: 'Blue' },
  { id: 'green', label: 'Green' },
]

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

export function DraggableSelectionIndicator() {
  const [selectedId, setSelectedId] = useState<OptionId>('red')
  const [indicatorDragging, setIndicatorDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<Map<OptionId, HTMLButtonElement>>(new Map())
  const [indicatorBounds, setIndicatorBounds] = useState<Bounds | null>(null)
  const dragOffsetRef = useRef({ x: 0, y: 0 })

  const xSpring = useSpring(0, RUBBER_SPRING)
  const ySpring = useSpring(0, RUBBER_SPRING)
  const widthSpring = useSpring(0, RUBBER_SPRING)
  const heightSpring = useSpring(0, RUBBER_SPRING)

  const measureAndUpdateIndicator = useCallback(() => {
    const container = containerRef.current
    const optionEl = optionRefs.current.get(selectedId)
    if (!container || !optionEl) return

    const containerRect = container.getBoundingClientRect()
    const optionRect = optionEl.getBoundingClientRect()

    const bounds: Bounds = {
      x: optionRect.left - containerRect.left - INDICATOR_OFFSET,
      y: optionRect.top - containerRect.top - INDICATOR_OFFSET,
      width: optionRect.width + INDICATOR_OFFSET * 2,
      height: optionRect.height + INDICATOR_OFFSET * 2,
    }

    setIndicatorBounds(bounds)
    xSpring.set(bounds.x)
    ySpring.set(bounds.y)
    widthSpring.set(bounds.width)
    heightSpring.set(bounds.height)
  }, [selectedId, xSpring, ySpring, widthSpring, heightSpring])

  useLayoutEffect(() => {
    if (!indicatorDragging) {
      measureAndUpdateIndicator()
    }
  }, [measureAndUpdateIndicator, indicatorDragging])

  const findOptionUnderIndicator = useCallback((): OptionId | null => {
    const container = containerRef.current
    if (!container) return null
    const rect = container.getBoundingClientRect()
    const centerX = rect.left + xSpring.get() + widthSpring.get() / 2
    const centerY = rect.top + ySpring.get() + heightSpring.get() / 2

    for (const id of (['red', 'blue', 'green'] as OptionId[])) {
      const el = optionRefs.current.get(id)
      if (!el) continue
      const optionRect = el.getBoundingClientRect()
      if (
        centerX >= optionRect.left &&
        centerX <= optionRect.right &&
        centerY >= optionRect.top &&
        centerY <= optionRect.bottom
      ) {
        return id
      }
    }
    return null
  }, [xSpring, ySpring, widthSpring, heightSpring])

  const getContainerPoint = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current
    if (!container) return { x: 0, y: 0 }
    const rect = container.getBoundingClientRect()
    return { x: clientX - rect.left, y: clientY - rect.top }
  }, [])

  const handleOptionClick = useCallback(
    (optionId: OptionId) => {
      if (selectedId !== optionId) setSelectedId(optionId)
    },
    [selectedId]
  )

  const handleIndicatorPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      const container = containerRef.current
      if (!container) return
      const rect = container.getBoundingClientRect()
      const springX = xSpring.get()
      const springY = ySpring.get()
      dragOffsetRef.current = {
        x: e.clientX - rect.left - springX,
        y: e.clientY - rect.top - springY,
      }
      setIndicatorDragging(true)
    },
    [xSpring, ySpring]
  )

  const handleIndicatorPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!indicatorDragging) return
      const { x, y } = getContainerPoint(e.clientX, e.clientY)
      const targetX = x - dragOffsetRef.current.x
      const targetY = y - dragOffsetRef.current.y
      xSpring.set(targetX)
      ySpring.set(targetY)
    },
    [indicatorDragging, getContainerPoint, xSpring, ySpring]
  )

  const handleIndicatorPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      e.currentTarget.releasePointerCapture(e.pointerId)
      if (!indicatorDragging) return
      setIndicatorDragging(false)

      const targetId = findOptionUnderIndicator()
      if (targetId && targetId !== selectedId) {
        setSelectedId(targetId)
      }
    },
    [indicatorDragging, selectedId, findOptionUnderIndicator]
  )

  const registerRef = useCallback((id: OptionId, el: HTMLButtonElement | null) => {
    if (el) {
      optionRefs.current.set(id, el)
    } else {
      optionRefs.current.delete(id)
    }
  }, [])

  return (
    <div ref={containerRef} className="relative flex items-center gap-4 p-2">
      {OPTIONS.map((option) => (
        <OptionButton
          key={option.id}
          option={option}
          isSelected={selectedId === option.id}
          ref={(el) => registerRef(option.id, el)}
          onClick={handleOptionClick}
        />
      ))}

      {indicatorBounds && (
        <motion.div
          className="absolute left-0 top-0 cursor-grab rounded-xl border-2 border-dashed border-zinc-400 bg-zinc-100/80 shadow-lg backdrop-blur-sm active:cursor-grabbing"
          style={{
            x: xSpring,
            y: ySpring,
            width: widthSpring,
            height: heightSpring,
            boxShadow: '0 0 16px rgba(0,0,0,0.08)',
          }}
          initial={false}
          onPointerDown={handleIndicatorPointerDown}
          onPointerMove={handleIndicatorPointerMove}
          onPointerUp={handleIndicatorPointerUp}
          onPointerLeave={handleIndicatorPointerUp}
        />
      )}
    </div>
  )
}

interface OptionButtonProps {
  option: (typeof OPTIONS)[number]
  isSelected: boolean
  onClick: (id: OptionId) => void
}

const OptionButton = React.forwardRef<HTMLButtonElement, OptionButtonProps>(
  function OptionButton({ option, isSelected, onClick }, ref) {
    return (
      <button
        ref={ref}
        data-option-id={option.id}
        type="button"
        onClick={() => onClick(option.id)}
        className={`
          relative z-10 flex min-w-[100px] items-center justify-center rounded-xl
          border-2 px-6 py-4 font-medium text-zinc-800 transition-all
          ${isSelected ? 'border-zinc-800 bg-zinc-200 shadow-[0_0_20px_rgba(0,0,0,0.12)]' : 'border-zinc-300 bg-white hover:bg-zinc-50'}
        `}
      >
        {option.label}
      </button>
    )
  }
)
