import React, { MouseEvent, TouchEvent } from 'react';
import classNames from 'classnames';

import styles from './MainView.module.css'

type DrawState = {
  isDrawing: boolean
  lastX?: number
  lastY?: number
}

type Point = {
  x: number
  y: number
  hue: number
}

const GLOW_WIDTHS = [30, 15, 10, 5, 2]

const drawGlowLine = (
  ctx: CanvasRenderingContext2D,
  hue: number,
  startX: number,
  startY: number, 
  endX: number, 
  endY: number
) => {
  for (let i = 0; i < GLOW_WIDTHS.length; i++) {
    ctx.beginPath()
    if (i === GLOW_WIDTHS.length - 1) {
      ctx.strokeStyle = 'rgb(255, 255, 255)'
    } else {
      ctx.strokeStyle = `hsla(${hue % 360}, 100%, 50%, 0.2)`
    }
    ctx.lineWidth = GLOW_WIDTHS[i]
    ctx.moveTo(startX, startY)
    ctx.lineTo(endX, endY)
    ctx.stroke()
  }
}

const drawGlowLine2 = (
  ctx: CanvasRenderingContext2D,
  points: Point[]
) => {
  for (let i = 0; i < GLOW_WIDTHS.length; i++) {
    ctx.beginPath()
    ctx.lineWidth = GLOW_WIDTHS[i]
    drawGlowLinePoints(ctx, points, i === GLOW_WIDTHS.length - 1);
    ctx.stroke()
  }
}

const drawGlowLinePoints = (ctx: CanvasRenderingContext2D, points: Point[], isWhite: boolean) => {
  if (points.length <= 1) {
    return
  }

  ctx.moveTo(points[0].x, points[0].y)
  
  for (let i = 1; i < points.length; i++ ) {
    const point = points[i]
    if (isWhite) {
      ctx.strokeStyle = 'rgb(255, 255, 255)'
    } else {
      ctx.strokeStyle = `hsla(${point.hue % 360}, 100%, 50%, 0.2)`
    }
    ctx.lineTo(point.x, point.y)
  }
}

function MainView() {
  const [axes, setAxes] = React.useState(4)
  const [showAxes, setShowAxes] = React.useState(false)
  const [mode, setMode] = React.useState<'reflect' | 'rotate'>('reflect')

  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const stateRef = React.useRef<DrawState>({ isDrawing: false })
  const hueRef = React.useRef<number>(0)
  const pointsRef = React.useRef<Point[]>([])

  const onClear = () => {
    const canvas = canvasRef.current

    if (!canvas) {
      return
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground()
  }

  const drawBackground = () => {
    const canvas = canvasRef.current

    if (!canvas) {
      return
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return
    }

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const onDecreaseAxes = () => {
    setAxes(Math.max(axes - 1, 1))
    setShowAxes(true)
  }

  const onIncreaseAxes = () => {
    setAxes(Math.min(axes + 1, 20))
    setShowAxes(true)
  }

  const onChangeMode = () => {
    setMode(mode === 'reflect' ? 'rotate' : 'reflect')
  }

  const onMouseDown = (event: MouseEvent<HTMLCanvasElement>) => {
    stateRef.current.isDrawing = true
    stateRef.current.lastX = event.clientX
    stateRef.current.lastY = event.clientY
    
    pointsRef.current = []
    addPoint(event.clientX, event.clientY)
  }

  const onTouchStart = (event: TouchEvent<HTMLCanvasElement>) => {
    stateRef.current.isDrawing = true
    stateRef.current.lastX = event.touches[0].clientX
    stateRef.current.lastY = event.touches[0].clientY
  }

  const onMouseMove = (event: MouseEvent<HTMLCanvasElement>) => {
    draw(event.clientX, event.clientY)
  }

  const onTouchMove = (event: TouchEvent<HTMLCanvasElement>) => {
    draw(event.touches[0].clientX, event.touches[0].clientY)
  }

  const addPoint = (x: number, y: number) => {
    if (!canvasRef.current)
    {
      return
    }

    const width = canvasRef.current.width / window.devicePixelRatio
    const height = canvasRef.current.height / window.devicePixelRatio

    pointsRef.current.push({ x: x - width / 2, y: y - height / 2, hue: hueRef.current })
  }

  const draw = (x: number, y: number) => {
    const state = stateRef.current
    if (!canvasRef.current || !state.isDrawing || !state.lastX || !state.lastY) {
      return
    }

    const ctx = canvasRef.current.getContext('2d')

    if (!ctx) {
      console.log('no context')
      return
    }

    console.log(canvasRef.current.width, canvasRef.current.width / window.devicePixelRatio)

    addPoint(x, y)

    const width = canvasRef.current.width / window.devicePixelRatio
    const height = canvasRef.current.height / window.devicePixelRatio
  
    const lastXAdj = state.lastX - width / 2
    const lastYAdj = state.lastY - height / 2
    const newXAdj = x - width / 2
    const newYAdj = y - height / 2

    // onClear()

    ctx.save()
    ctx.translate(width / 2, height / 2)

    const points: Point[] = pointsRef.current

    switch (mode)
    {
      case 'rotate': drawRotations(ctx, lastXAdj, lastYAdj, newXAdj, newYAdj); break
      case 'reflect': 
      default: drawReflections(ctx, lastXAdj, lastYAdj, newXAdj, newYAdj);
    }

    state.lastX = x
    state.lastY = y
  }

  const drawRotations = (ctx: CanvasRenderingContext2D, lastX: number, lastY: number, newX: number, newY: number) => {
    drawGlowLine(ctx, hueRef.current, lastX, lastY, newX, newY)
    //drawGlowLine2(ctx, points)

    for (let i = 1; i < axes; i++)
    {
      ctx.save()
      ctx.rotate(((2 * Math.PI) / axes) * i)
      
      drawGlowLine(ctx, hueRef.current, lastX, lastY, newX, newY)
      //drawGlowLine2(ctx, points)

      ctx.restore()
    }
    
    ctx.restore()
  }

  const drawReflections = (ctx: CanvasRenderingContext2D, lastX: number, lastY: number, newX: number, newY: number) => {    
    const iterations = axes % 2 === 0 ? axes : axes + 1
    const angle = 2 * Math.PI / iterations

    for (let i = 0; i < iterations; i++)
    {
      ctx.save()
      ctx.rotate(angle * i)
      
      drawGlowLine(ctx, hueRef.current, lastX, lastY, newX, newY)
      
      ctx.scale(-1, 1)
      
      drawGlowLine(ctx, hueRef.current, lastX, lastY, newX, newY)
      //drawGlowLine2(ctx, points)

      ctx.restore()
    }
    
    ctx.restore()
  }

  const onMouseUp = (event: MouseEvent<HTMLCanvasElement>) => {
    stateRef.current.isDrawing = false
    stateRef.current.lastX = undefined
    stateRef.current.lastY = undefined
  }

  const onTouchEnd = (event: TouchEvent<HTMLCanvasElement>) => {
    stateRef.current.isDrawing = false
    stateRef.current.lastX = undefined
    stateRef.current.lastY = undefined
  }

  const download = () => {
    if (!canvasRef.current)
    {
      return
    }

    var link = document.createElement("a");
    link.download = "image.png";

    canvasRef.current.toBlob(function(blob){
      if (!blob) {
        return
      }
      link.href = URL.createObjectURL(blob);
      console.log(blob);
      link.click();
    },'image/png');
  }

  const tick = React.useCallback(() => {
    hueRef.current = (hueRef.current + 0.3) % 360
    requestAnimationFrame(tick)
  }, [])

  React.useEffect(() => {
    requestAnimationFrame(tick)
  }, [tick])

  React.useEffect(() => {
    if (!canvasRef.current) {
      console.log('no canvas')
      return
    }

    const ctx = canvasRef.current.getContext('2d')

    if (!ctx) {
      console.log('no context')
      return
    }

    const canvas = canvasRef.current
    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr

    ctx.scale(dpr, dpr)
    ctx.lineCap = 'butt'
    ctx.lineJoin = 'round'

    drawBackground()
  }, [])

  React.useEffect(() => {
    if (!showAxes) {
      return
    }
    const timeout = setTimeout(() => setShowAxes(false), 1000)
    return () => clearTimeout(timeout)
  }, [showAxes, axes])

  return (
    <div className="App">
        <canvas
          ref={canvasRef}
          className={styles.Canvas}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        />
        <div 
          className={styles.Toolbar}>
          <button 
            className={styles.button}
            onClick={onChangeMode}>
            <div 
              className={classNames({ 
                [styles.ReflectSvg]: mode === 'reflect', 
                [styles.RotateSvg]: mode === 'rotate' })}
            >
            </div>
          </button>
          <button 
            className={styles.button}
            onClick={onDecreaseAxes}>
            <div 
              className={styles.MinusSvg}>
            </div>
          </button>
          <button 
            className={styles.button}
            onClick={onIncreaseAxes}>
            <div 
              className={styles.PlusSvg}>
            </div>
          </button>
          <button 
            className={styles.button}
            onClick={onClear}>
            <div 
              className={styles.EraserSvg}>
            </div>
          </button>
          <button 
            className={styles.button}
            onClick={download}>
            <div 
              className={styles.DownloadSvg}>
            </div>
          </button>
        </div>
        <div className={classNames({ [styles.axes]: !showAxes, [styles.axesShow]: showAxes })}>
          {axes}
        </div>
    </div>
  )
}

export default MainView
