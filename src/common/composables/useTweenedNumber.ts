import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { prefersReducedMotion } from '@/common/lib/motionPreference'
import { durationToken } from '@/common/lib/motionTokens'
import { tweenFrame } from '@/common/lib/tween'

/**
 * Follows `source`, gliding to each new value instead of jumping. A null source means "nothing
 * loaded yet": the first value after it, and every value under reduced motion, appears at once.
 */
export function useTweenedNumber(source: () => number | null): Ref<number> {
  const shown = ref(source() ?? 0)
  let previous = source()
  let frame = 0

  function glideTo(target: number): void {
    const from = shown.value
    const duration = durationToken('--duration-glide', 300)
    const startedAt = performance.now()
    const step = (now: number): void => {
      shown.value = tweenFrame(from, target, now - startedAt, duration)
      if (shown.value !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }

  watch(source, (next) => {
    cancelAnimationFrame(frame)
    const appearsAtOnce = next === null || previous === null || prefersReducedMotion()
    previous = next
    if (next === null) shown.value = 0
    else if (appearsAtOnce) shown.value = next
    else glideTo(next)
  })

  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return shown
}
