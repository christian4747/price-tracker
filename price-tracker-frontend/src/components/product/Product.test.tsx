import { describe, expect } from 'vitest'
import { userEvent as pointer } from 'vitest/browser'
import {
    createPrice,
    createProduct,
    createProductBody,
    expectNothingCutOff,
    getFirstLetterBox,
    renderWithClient,
    screen,
    test,
    useViewport,
    userEvent,
    within
} from '@/test-utils'
import type { ProductBody } from '@/types/product'
import { Product } from './Product'
import { http, HttpResponse } from 'msw'
import { getPriceString } from '@/utils/priceUtils'
// The actions button fades in and out with Tailwind classes, so the visibility tests need the app's styles
import '@/styles/index.css'

const product = createProduct(1, { name: 'Product 1' })

const price1 = createPrice(1)

const productBody = createProductBody(product, { priceToday: price1 })

// Built from local times so the expected text doesn't depend on the test machine's time zone
const datedProductBody: ProductBody = {
    ...productBody,
    product: {
        ...product,
        createdAt: new Date(2026, 7, 31, 14, 5).toISOString(),
        updatedAt: new Date(2026, 9, 28, 9, 30).toISOString()
    }
}
const datesText = 'Added Aug 31, 2026 2:05 PM · Last updated Oct 28, 2026 9:30 AM'

// Long enough that each part reaches its maximum width in a row
const longProduct = createProduct(1, {
    name: 'Extra large adjustable standing desk converter with keyboard tray and monitor shelf',
    store: 'Maple Home Goods and Furniture Outlet',
    brand: 'Meridian Workspace Solutions International'
})

/**
 * Render a product's row, with its details closed.
 * @param body The product to show, the usual one unless a test needs another
 * @returns What renderWithClient returns
 */
const renderProduct = (body: ProductBody = productBody) =>
    renderWithClient(<Product productBody={body} setDateToday={() => {}} dateToday={new Date()} />)

/**
 * Get the button that makes up the top of the product's row and opens its details.
 * @returns The row's button
 */
const rowButton = () => document.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!

/**
 * Open the product's details from its row, as a click would.
 * @returns The details' window
 */
const openDetails = async () => {
    await userEvent.setup().click(rowButton())
    return screen.findByRole('dialog')
}

/**
 * Find the price list's column, which holds the list and the footer under it. The chart beside it shows an
 * "Average $X" of its own, so checking inside the column makes sure the text is the list's.
 * @returns The column, or null before the prices have loaded
 */
const priceListColumn = () => screen.queryByRole('list', { name: 'Prices' })?.parentElement ?? null

/**
 * Open the long product's details.
 * @returns The details' header title, which holds the title bar
 */
const openLongProductDetails = async () => {
    renderProduct(createProductBody(longProduct, { priceToday: price1 }))
    return within(await openDetails()).getByRole('heading')
}

/**
 * Open the long product's details and find the middle of the title's first line of text. Needs a window narrow enough
 * for the title to take several lines.
 * @returns The middle of the line the name starts on, from the top of the page
 */
const openLongProductFirstLineMiddle = async () => {
    const heading = await openLongProductDetails()
    const titleBar = heading.firstElementChild as HTMLElement
    // Several lines, so anything centered on the whole title bar would sit below the first line
    expect(titleBar.getBoundingClientRect().height).toBeGreaterThan(parseFloat(getComputedStyle(titleBar).minHeight))

    // The name's first letter, which sits on the first line however many lines follow. Measuring the title bar's
    // row-tall first line instead would miss text sitting off that line's middle
    const { top, bottom } = getFirstLetterBox(within(heading).getByText(longProduct.name).firstChild!)
    return (top + bottom) / 2
}

describe('Product title layout', () => {
    // Above 1024 px wide the root font is 18 px, so the title's parts reach their desktop maximum widths
    useViewport(1280, 900)

    // The name, store, and brand each cut off at a maximum width, but at those maximums together they need more room
    // than a row leaves beside the price, so the title has to shrink rather than push the price out
    test("should keep the price inside its row when the product's name, store, and brand are long", async () => {
        // 800 px, narrower than the three maximum widths added up (about 836 px), so a title that can't shrink has to
        // push the price out
        renderWithClient(
            <div style={{ width: 800 }}>
                <Product
                    productBody={createProductBody(longProduct, { priceToday: price1 })}
                    setDateToday={() => {}}
                    dateToday={new Date()}
                />
            </div>
        )

        const row = rowButton().parentElement!.getBoundingClientRect()
        const price = (await within(rowButton()).findByText(getPriceString(price1))).getBoundingClientRect()
        expect(price.right, `price ends at ${price.right} px, row at ${row.right} px`).toBeLessThanOrEqual(row.right)
    })
})

describe('Product details header layout at desktop width', () => {
    useViewport(1280, 900)

    // As in the row, where the price sits at the right end rather than right after the name
    test("should put the price of a short title beside the header's buttons", async () => {
        renderProduct()
        const dialog = await openDetails()

        const price = within(within(dialog).getByRole('heading'))
            .getByText(getPriceString(price1))
            .getBoundingClientRect()
        // The first of the header's buttons, before the close button
        const actions = within(dialog).getByRole('button', { name: 'Product actions' }).getBoundingClientRect()
        // The title bar's own right padding and Mantine's gap before the buttons, with room to spare
        expect(actions.left - price.right).toBeLessThan(32)
    })

    // Both sit in the middle of the title bar's first line, so they line up with each other as well as with the price
    test('should line up the actions button with the close button', async () => {
        renderProduct()
        const dialog = await openDetails()

        const actions = within(dialog).getByRole('button', { name: 'Product actions' }).getBoundingClientRect()
        const close = within(dialog).getByRole('button', { name: 'Close details' }).getBoundingClientRect()
        expect(Math.abs((actions.top + actions.bottom) / 2 - (close.top + close.bottom) / 2)).toBeLessThan(1)
    })

    // A wide header has room for the price beside even a long title, which wraps there instead
    test('should keep the price beside a long title when there is room', async () => {
        renderProduct(createProductBody(longProduct, { priceToday: price1 }))
        const heading = within(await openDetails()).getByRole('heading')
        const titleBar = heading.firstElementChild as HTMLElement

        const price = within(heading).getByText(getPriceString(price1)).getBoundingClientRect()
        const firstLineBottom = titleBar.getBoundingClientRect().top + parseFloat(getComputedStyle(titleBar).minHeight)
        expect(price.bottom).toBeLessThanOrEqual(firstLineBottom)
    })
})

describe('Product details header layout in a narrow window', () => {
    // Narrower than the title's parts at their maximum widths, so the long title needs several lines in the header
    useViewport(800, 900)

    // The header has room for more than one line, unlike the row, so nothing needs cutting off there
    test("should show the whole name, store, and brand in the details' header", async () => {
        const heading = await openLongProductDetails()

        expect(heading).toHaveTextContent(longProduct.name)
        expect(heading).toHaveTextContent(longProduct.store)
        expect(heading).toHaveTextContent(longProduct.brand!)
        // Nothing in the header hides text it can't fit, and nothing reaches past the header's edge
        expectNothingCutOff(heading)
        const headingRight = heading.getBoundingClientRect().right
        for (const element of heading.querySelectorAll<HTMLElement>('*')) {
            expect(element.getBoundingClientRect().right, element.textContent ?? '').toBeLessThanOrEqual(headingRight)
        }
    })

    // Breaking a store or brand in the middle, as in "Maple Home / Goods", reads like two different names
    test.for(['store', 'brand'] as const)("should move a long title's %s to the next line whole", async (part) => {
        const heading = await openLongProductDetails()

        // The innermost piece holding the whole store or brand, along with the dot before it
        const piece = Array.from(heading.querySelectorAll('span')).findLast((span) =>
            span.textContent?.includes(longProduct[part]!)
        )!
        // A piece split over two lines has a box on each
        expect(piece.getClientRects()).toHaveLength(1)
        // It starts a line of its own, at the title's left edge, rather than staying at the end of the line before
        const title = heading.firstElementChild!.firstElementChild!
        expect(Math.abs(piece.getBoundingClientRect().left - title.getBoundingClientRect().left)).toBeLessThan(1)
    })

    // A model number or a pasted code has no spaces to wrap at, so it has to break between letters instead
    test("should keep a single word too long for a line inside the details' header", async () => {
        const unbrokenName = 'Model' + 'X'.repeat(80)
        renderProduct(createProductBody(createProduct(1, { name: unbrokenName }), { priceToday: price1 }))
        const dialog = await openDetails()

        // Measured against the window's edge, which stays put. The header and the close button would both move out
        // along with a word that can't break.
        const name = within(dialog).getByText(unbrokenName).getBoundingClientRect()
        expect(name.right).toBeLessThanOrEqual(dialog.getBoundingClientRect().right)
    })

    // Rows stay one line tall, so the list keeps its even rhythm
    test('should still cut off a long name in the row', async () => {
        await openLongProductDetails()

        const rowName = within(rowButton()).getByText(longProduct.name)
        expect(rowName.scrollWidth).toBeGreaterThan(rowName.clientWidth)
    })

    test('should keep a long title clear of the close button', async () => {
        const heading = await openLongProductDetails()

        const close = screen.getByRole('button', { name: 'Close details' }).getBoundingClientRect()
        expect(heading.getBoundingClientRect().right).toBeLessThanOrEqual(close.left)
    })

    // Mantine centers the header's buttons on the whole header, which would leave them partway down a tall one
    test("should keep the close button on the title's first line when the title takes several lines", async () => {
        const firstLineMiddle = await openLongProductFirstLineMiddle()

        const close = screen.getByRole('button', { name: 'Close details' }).getBoundingClientRect()
        expect(Math.abs((close.top + close.bottom) / 2 - firstLineMiddle)).toBeLessThan(1)
    })

    // Beside the title, the price lines up with its first line and the buttons, as it does in a row
    test("should keep the price on the title's first line when the title takes several lines", async () => {
        const firstLineMiddle = await openLongProductFirstLineMiddle()

        const price = within(screen.getByRole('heading')).getByText(getPriceString(price1)).getBoundingClientRect()
        expect(Math.abs((price.top + price.bottom) / 2 - firstLineMiddle)).toBeLessThan(1)
    })

    // A title that can't shrink pushes the header's buttons out past the window's edge, along with itself, so the
    // window scrolls sideways and the close button is out of view
    test('should keep the close button inside the window with a long title', async () => {
        renderProduct(createProductBody(longProduct, { priceToday: price1 }))
        const dialog = await openDetails()

        const close = within(dialog).getByRole('button', { name: 'Close details' }).getBoundingClientRect()
        expect(close.right).toBeLessThanOrEqual(dialog.getBoundingClientRect().right)
    })
})

describe('Product Component', () => {
    test('should render product name', async () => {
        renderProduct()

        await expect.element(within(rowButton()).getByText('Product 1')).toBeInTheDocument()
    })

    test('should keep the details closed until the row is clicked', async () => {
        renderProduct(datedProductBody)

        await expect.element(within(rowButton()).getByText('Product 1')).toBeInTheDocument()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        // A closed window keeps its content in the page, just hidden
        expect(screen.getByText(datesText)).not.toBeVisible()
        expect(rowButton()).toHaveAttribute('aria-expanded', 'false')
    })

    test('should open the details in a window when the row is clicked', async () => {
        renderProduct(datedProductBody)

        const dialog = await openDetails()

        await expect.element(within(dialog).getByText(datesText)).toBeVisible()
        expect(rowButton()).toHaveAttribute('aria-expanded', 'true')
    })

    // So the name, banner, discount, and price stay in view above the chart and price list, as they did above an
    // open row
    test("should show the row's title bar in the details' header", async () => {
        renderProduct()

        const heading = within(await openDetails()).getByRole('heading')

        expect(heading).toHaveTextContent('Product 1')
        expect(heading).toHaveTextContent(getPriceString(price1))
    })

    // The theme makes modal titles large and bold, which would make the header's title bar look unlike the row's
    test("should show the header's title bar at the row's sizes", async () => {
        renderProduct()
        const header = within(within(await openDetails()).getByRole('heading'))
        const row = within(rowButton())

        for (const text of [product.store, getPriceString(price1)]) {
            const headerStyle = getComputedStyle(header.getByText(text))
            const rowStyle = getComputedStyle(row.getByText(text))
            expect(headerStyle.fontSize, text).toBe(rowStyle.fontSize)
            expect(headerStyle.fontWeight, text).toBe(rowStyle.fontWeight)
        }
    })

    test('should close the details from the close button', async () => {
        const user = userEvent.setup()
        renderProduct()
        await openDetails()

        await user.click(screen.getByRole('button', { name: 'Close details' }))

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(rowButton()).toHaveAttribute('aria-expanded', 'false')
    })

    // A closed row kept its time range, and the details keep it the same way until the page reloads
    test('should keep the time range when the details are closed and opened again', async () => {
        const user = userEvent.setup()
        renderProduct()
        // On the chart, once the prices have loaded
        await user.click(await within(await openDetails()).findByText('All'))
        await user.click(screen.getByRole('button', { name: 'Close details' }))

        const dialog = await openDetails()

        expect(within(dialog).getByRole('radio', { name: 'All' })).toBeChecked()
    })

    // Both come from the product's whole price history, so a shorter time range doesn't change them
    test('should keep the average price and sparkle when the time range changes', async ({ worker }) => {
        const cheapOldPrice = createPrice(3, { totalAmount: 1, priceStarted: new Date(2020, 0, 1, 12).toISOString() })
        worker.use(
            http.get(import.meta.env.VITE_BACKEND_ROOT_URL + '/prices/product/:productId', ({ request }) => {
                const isAll = !new URL(request.url).searchParams.has('startDate')
                return HttpResponse.json(isAll ? [price1, cheapOldPrice] : [price1])
            })
        )
        const user = userEvent.setup()
        renderProduct({ ...productBody, averagePrice: 15, weightedAveragePrice: 17.5, belowAverage: true })
        const dialog = await openDetails()
        await expect.poll(() => priceListColumn()?.textContent).toContain('Average $15.00')

        await user.click(within(dialog).getByText('All'))
        // The old price only arrives with the All range, so seeing its row means the new range's prices have loaded,
        // and the checks below aren't made against the old range
        await within(dialog).findByText('Jan 1, 2020')

        expect(priceListColumn()).toHaveTextContent('Average $15.00')
        expect(within(rowButton()).getByRole('img', { name: 'Below average price' })).toBeInTheDocument()
    })

    // The details cover the row, and its actions menu with it
    test("should offer the product's actions in the details' header", async () => {
        const user = userEvent.setup()
        renderProduct()
        const dialog = await openDetails()

        await user.click(within(dialog).getByRole('button', { name: 'Product actions' }))

        expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeInTheDocument()
    })

    // A button or link inside the row's own button is invalid HTML, and can't be reached properly with the keyboard
    test("should keep buttons and links out of the row's button", async () => {
        renderProduct()

        expect(rowButton().querySelectorAll('button, a, [role="button"]')).toHaveLength(0)
    })

    // The actions button sits beside the row's button, so opening its menu shouldn't count as a click on the row
    test('should keep the details closed when the actions menu is opened', async () => {
        const user = userEvent.setup()
        renderProduct()

        await user.click(screen.getByRole('button', { name: 'Product actions' }))
        await screen.findByRole('menu')

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    describe('actions button visibility', () => {
        /**
         * Get the actions button in the product's row, rather than the one in the details' header.
         * @returns The row's actions button
         */
        const rowActionsButton = () =>
            within(rowButton().parentElement!).getByRole('button', { name: 'Product actions' })

        // The button's opacity once any fade has finished
        const actionsOpacity = () => expect.poll(() => getComputedStyle(rowActionsButton()).opacity)

        // Faint rather than hidden, so it's still clear each row has actions
        test('should show the actions button faintly while the row is closed and not hovered', async () => {
            renderProduct()

            await actionsOpacity().toBe('0.3')
        })

        // Moves the real mouse, since CSS :hover only follows the real pointer, not the events userEvent sends. The
        // mouse stays put between tests, so it's moved off the row before the row is removed, even if the check fails
        test('should show the actions button fully while the row is hovered', async () => {
            renderProduct()
            const name = within(rowButton()).getByText('Product 1')

            await pointer.hover(name)
            try {
                await actionsOpacity().toBe('1')
            } finally {
                await pointer.unhover(name)
            }
        })

        test("should show the actions button fully while the row's details are open", async () => {
            renderProduct()
            await openDetails()

            await actionsOpacity().toBe('1')
        })

        // Tab can reach a faint button, so it has to show fully once it has focus
        test('should show the actions button fully when Tab reaches it', async () => {
            const user = userEvent.setup()
            renderProduct()

            await user.tab()
            await user.tab()

            expect(document.activeElement).toBe(rowActionsButton())
            await actionsOpacity().toBe('1')
        })

        test('should keep the actions button showing fully while its menu is open', async () => {
            const user = userEvent.setup()
            renderProduct()

            await user.click(rowActionsButton())
            // Moving into the menu leaves the row, which is drawn apart from it
            await user.hover(await screen.findByRole('menu'))

            await actionsOpacity().toBe('1')
        })
    })
})
