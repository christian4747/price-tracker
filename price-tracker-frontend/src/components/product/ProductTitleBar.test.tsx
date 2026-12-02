import { describe, expect } from 'vitest'
import { createPrice, createProduct, createProductBody, renderWithClient, screen, test } from '@/test-utils'
import { getPriceString } from '@/utils/priceUtils'
import { ProductTitleBar } from './ProductTitleBar'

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

describe('Product Title Bar Component', () => {
    // Too narrow for a readable title with the price beside it, as the details' header gets in a small window
    test('should move the price under the whole title, at the right, when they do not fit side by side', async () => {
        renderWithClient(
            <div style={{ width: 360 }}>
                <ProductTitleBar productBody={longProductBody} setDateToday={() => {}} wrap />
            </div>
        )

        const name = screen.getByText(longProductBody.product.name)
        const title = name.parentElement!.getBoundingClientRect()
        const bar = name.parentElement!.parentElement!
        const price = screen.getByText(getPriceString(price1)).getBoundingClientRect()
        // On a line of its own, under the title rather than squeezing it
        expect(price.top).toBeGreaterThanOrEqual(title.bottom)
        // At the right end, where the row keeps it, inside the title bar's own right padding
        expect(
            bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight) - price.right
        ).toBeLessThan(1)
    })

    // A badge, a discount, and the price can be too wide even for a line of their own, so they wrap again rather
    // than reach past the header
    test('should wrap the banner again, at the right, when even its own line is too narrow for it', async () => {
        const dealProductBody = createProductBody(createProduct(1, { name: 'Mug' }), {
            priceToday: createPrice(1, { totalPercentage: 0.25 }),
            priceCategory: 'all-time'
        })
        // Narrower than the badge, the discount, and the price side by side
        renderWithClient(
            <div style={{ width: 200 }}>
                <ProductTitleBar productBody={dealProductBody} setDateToday={() => {}} wrap />
            </div>
        )

        const bar = screen.getByText('Mug').parentElement!.parentElement!
        const badge = screen.getByText('LOWEST EVER').getBoundingClientRect()
        const price = screen.getByText(getPriceString(dealProductBody.priceToday!)).getBoundingClientRect()
        // On a line under the badge, inside the title bar's right edge, inside its own right padding
        expect(price.top).toBeGreaterThanOrEqual(badge.bottom)
        expect(
            bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight) - price.right
        ).toBeLessThan(1)
        expect(price.right).toBeLessThanOrEqual(bar.getBoundingClientRect().right)
    })

    // A long title is given about 20rem before the price has to move under it, but a shorter title needs only its own
    // width, so the price can stay beside it in a header too narrow for 20rem and the price together. That needs
    // calc-size(), which the tests' Chromium has. Browsers without it, such as Firefox and Safari, keep the 20rem.
    test('should keep the price beside a title shorter than the room a long title gets', async () => {
        const shortProductBody = createProductBody(createProduct(1, { name: 'Mug' }), { priceToday: price1 })
        // Narrower than 20rem at any root font size, so a title given 20rem would take the whole line
        renderWithClient(
            <div style={{ width: 300 }}>
                <ProductTitleBar productBody={shortProductBody} setDateToday={() => {}} wrap />
            </div>
        )

        const title = screen.getByText('Mug').parentElement!.getBoundingClientRect()
        const price = screen.getByText(getPriceString(price1)).getBoundingClientRect()
        // On the title's line, not under it
        expect(price.top).toBeLessThan(title.bottom)
    })
})
