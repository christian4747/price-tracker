import { expect } from 'vitest'

/**
 * Expect nothing inside an element to hide text it can't fit. Only an element that clips its overflow, as a truncated
 * one does, can hide text, and its content is then wider than its box.
 * @param container The element whose contents to check
 */
export const expectNothingCutOff = (container: HTMLElement) => {
    for (const element of container.querySelectorAll<HTMLElement>('*')) {
        if (getComputedStyle(element).overflowX !== 'visible') {
            // Named by its text, so a failure says which piece was cut off
            expect(element.scrollWidth, element.textContent ?? '').toBeLessThanOrEqual(element.clientWidth)
        }
    }
}
