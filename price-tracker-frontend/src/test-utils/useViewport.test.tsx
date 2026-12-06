import { useEffect } from 'react'
import { describe, expect } from 'vitest'
import { page } from 'vitest/browser'
import { render, test } from '@/test-utils'
import { restoreViewport } from './useViewport'

/**
 * Counts each change to the window's size while it's on the page, as the price chart redraws on each one.
 * @param onResize Called on each change to the window's size
 */
function ResizeCounter({ onResize }: { onResize: () => void }) {
    useEffect(() => {
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [onResize])

    return null
}

describe('restoreViewport', () => {
    // A chart still drawn when the size changes back redraws outside act(), which printed thousands of warnings
    test("should clear the test's page before putting the size back", async () => {
        const defaultViewport = { width: window.innerWidth, height: window.innerHeight }
        let resizesWhileRendered = 0
        await page.viewport(800, 900)
        render(<ResizeCounter onResize={() => resizesWhileRendered++} />)

        await restoreViewport(defaultViewport)
        // Gives a resize event fired by the size change time to arrive
        await new Promise((resolve) => setTimeout(resolve, 100))

        expect(window.innerWidth).toBe(defaultViewport.width)
        expect(resizesWhileRendered).toBe(0)
    })
})
