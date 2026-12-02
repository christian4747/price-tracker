import { describe, expect } from 'vitest'
import { createPrice, createProduct, createProductBody, renderWithClient, screen, test } from '@/test-utils'
import type { ProductBody } from '@/types/product'
import { getPriceString } from '@/utils/priceUtils'
import { ProductTitleBar } from './ProductTitleBar'
// The app's styles, so the title bar is laid out as in the app
import '@/styles/index.css'

/**
 * The price the long product and the short one have today.
 */
const price1 = createPrice(1)

/**
 * A product with a price whose name, store, and brand are long enough that the whole title needs several lines in a
 * narrow header.
 */
const longProductBody = createProductBody(
    createProduct(1, {
        name: 'Extra large adjustable standing desk converter with keyboard tray and monitor shelf',
        store: 'Maple Home Goods and Furniture Outlet',
        brand: 'Meridian Workspace Solutions International'
    }),
    { priceToday: price1 }
)

/**
 * Render a product's title bar with the whole title, as the details' header shows it, in a box of the given width.
 * @param productBody The product to show
 * @param width The box's width, in pixels
 * @returns The title bar
 */
const renderWrappedTitleBar = (productBody: ProductBody, width: number) => {
    renderWithClient(
        <div data-testid="title-bar-box" style={{ width }}>
            <ProductTitleBar productBody={productBody} setDateToday={() => {}} wrap />
        </div>
    )
    return screen.getByTestId('title-bar-box').firstElementChild as HTMLElement
}

/**
 * Get how far something's right edge sits from the title bar's right end, inside its right padding, where the row keeps
 * the price.
 * @param bar The title bar
 * @param box The box of the thing to measure
 * @returns The distance, below zero when the thing reaches into the padding or past it
 */
const getDistanceFromRightEnd = (bar: HTMLElement, box: DOMRect) =>
    bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight) - box.right

describe('Product Title Bar Component', () => {
    // Too narrow for a readable title with the price beside it, as the details' header gets in a small window
    test('should move the price under the whole title, at the right, when they do not fit side by side', async () => {
        const bar = renderWrappedTitleBar(longProductBody, 360)

        const title = screen.getByText(longProductBody.product.name).parentElement!.getBoundingClientRect()
        const price = screen.getByText(getPriceString(price1)).getBoundingClientRect()
        // On a line of its own, under the title rather than squeezing it
        expect(price.top).toBeGreaterThanOrEqual(title.bottom)
        // At the right end, neither short of it nor reaching into the padding
        expect(Math.abs(getDistanceFromRightEnd(bar, price))).toBeLessThan(1)
    })

    // A badge, a discount, and the price can be too wide even for a line of their own, so they wrap again rather
    // than reach past the header
    test('should wrap the banner again, at the right, when even its own line is too narrow for it', async () => {
        const dealProductBody = createProductBody(createProduct(1, { name: 'Mug' }), {
            priceToday: createPrice(1, { totalPercentage: 0.25 }),
            priceCategory: 'all-time'
        })
        // Narrower than the badge, the discount, and the price side by side
        const bar = renderWrappedTitleBar(dealProductBody, 200)

        const badge = screen.getByText('LOWEST EVER').getBoundingClientRect()
        const price = screen.getByText(getPriceString(dealProductBody.priceToday!)).getBoundingClientRect()
        // On a line under the badge, at the right end, neither short of it nor reaching into the padding
        expect(price.top).toBeGreaterThanOrEqual(badge.bottom)
        expect(Math.abs(getDistanceFromRightEnd(bar, price))).toBeLessThan(1)
    })

    // A long title is given about 20rem before the price has to move under it, but a shorter title needs only its own
    // width, so the price can stay beside it in a header too narrow for 20rem and the price together. That needs
    // calc-size(), which the tests' Chromium has. Browsers without it, such as Firefox and Safari, keep the 20rem.
    test('should keep the price beside a title shorter than the room a long title gets', async () => {
        const shortProductBody = createProductBody(createProduct(1, { name: 'Mug' }), { priceToday: price1 })
        // Narrower than 20rem at both of the app's root font sizes, 16 px and 18 px, so a title given 20rem would take
        // the whole line
        renderWrappedTitleBar(shortProductBody, 300)

        const title = screen.getByText('Mug').parentElement!.getBoundingClientRect()
        const price = screen.getByText(getPriceString(price1)).getBoundingClientRect()
        // On the title's line, not under it
        expect(price.top).toBeLessThan(title.bottom)
    })
})
