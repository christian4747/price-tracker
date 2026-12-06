import { useEffect } from 'react'
import { describe, expect } from 'vitest'
import { render, test, useViewport } from '@/test-utils'

/**
 * How many times the window changed size while a ResizeCounter was on the page. Kept outside the tests, so a later
 * test can read what happened after an earlier one ended.
 */
let resizesWhileRendered = 0

/**
 * Counts each change to the window's size while it's on the page, as the price chart redraws on each one.
 */
function ResizeCounter() {
    useEffect(() => {
        const countResize = () => resizesWhileRendered++
        window.addEventListener('resize', countResize)
        return () => window.removeEventListener('resize', countResize)
    }, [])

    return null
}

// The tests run in order: the first leaves its page for useViewport to clean up, and the second checks what happened
describe('useViewport', () => {
    describe('a test at another size', () => {
        useViewport(800, 900)

        /**
         * Renders the counter at the new size and leaves it on the page, as the layout tests leave their charts.
         */
        test('should render the counter at the new size', () => {
            render(<ResizeCounter />)

            expect(window.innerWidth).toBe(800)
        })
    })

    describe('the test after it', () => {
        /**
         * Putting the size back while the last test's page was still drawn would redraw its charts outside act(),
         * which printed thousands of warnings.
         */
        test("should put the size back only after the last test's page is gone", async () => {
            // Gives a resize event fired by the size change time to arrive
            await new Promise((resolve) => setTimeout(resolve, 100))

            expect(window.innerWidth).not.toBe(800)
            expect(resizesWhileRendered).toBe(0)
        })
    })
})
