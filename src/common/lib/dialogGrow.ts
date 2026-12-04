export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface Viewport {
  width: number
  height: number
}

/** A trigger that is hidden, collapsed or scrolled out of the window gives the dialog nothing to grow from. */
export function isUsableTrigger(trigger: Box, panel: Box, viewport: Viewport): boolean {
  const centreX = trigger.left + trigger.width / 2
  const centreY = trigger.top + trigger.height / 2
  const hasSize = trigger.width > 0 && trigger.height > 0 && panel.width > 0 && panel.height > 0
  return hasSize && centreX >= 0 && centreX <= viewport.width && centreY >= 0 && centreY <= viewport.height
}

/** The transform that makes the panel, at its final place, cover exactly the trigger's rectangle. */
export function coverTransform(trigger: Box, panel: Box): string {
  const shiftX = trigger.left + trigger.width / 2 - (panel.left + panel.width / 2)
  const shiftY = trigger.top + trigger.height / 2 - (panel.top + panel.height / 2)
  return `translate(${shiftX}px, ${shiftY}px) scale(${trigger.width / panel.width}, ${trigger.height / panel.height})`
}
