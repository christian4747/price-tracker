import { describe, expect } from 'vitest'
import { Button, MantineProvider, Menu, Modal, TextInput, Tooltip } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { act, fireEvent, render, renderWithClient, screen, test, userEvent, within } from '@/test-utils'
import { theme } from '@/styles/theme'
import { ProductDetailsModal } from './ProductDetailsModal'
// The app's styles, so the modals are drawn as layers over the page, as they are in the app
import '@/styles/index.css'

/**
 * Details that open already, with the kinds of things the real details hold: a button beside the title, as the
 * product's actions menu is, a modal that opens on top of them, as Add Price does, and a menu, as each price's
 * actions are.
 */
function DetailsHarness() {
    const [detailsOpened, { close: closeDetails }] = useDisclosure(true)
    const [innerOpened, { open: openInner, close: closeInner }] = useDisclosure(false)

    return (
        <ProductDetailsModal
            opened={detailsOpened}
            onClose={closeDetails}
            header="Product 1"
            actions={<Button>Product actions</Button>}
        >
            <Button onClick={openInner}>Open inner</Button>
            <Modal opened={innerOpened} onClose={closeInner} title="Inner">
                <TextInput label="Amount" />
            </Modal>
            <Menu>
                <Menu.Target>
                    <Button>Price actions</Button>
                </Menu.Target>
                <Menu.Dropdown>
                    <Menu.Item>Edit</Menu.Item>
                </Menu.Dropdown>
            </Menu>
        </ProductDetailsModal>
    )
}

/**
 * Find the details' own window, as opposed to one opened on top of it.
 * @returns The details' dialog, or null once it's closed
 */
const detailsDialog = () => screen.queryByRole('dialog', { name: 'Product 1' })

const tooltipLabel = 'Price change 1 day ago'

/**
 * Details with a tooltip in their header, as the price banner's icons have, drawn as in the app: with Mantine's
 * animations and with tooltips in a layer of their own at the end of the page, which the tests' usual setup turns off.
 * @param props.opened Whether the details are open
 */
function DetailsWithTooltip({ opened }: { opened: boolean }) {
    return (
        <MantineProvider theme={theme}>
            <ProductDetailsModal
                opened={opened}
                onClose={() => {}}
                header={
                    <Tooltip label={tooltipLabel}>
                        <span>Changed</span>
                    </Tooltip>
                }
            >
                <span>Details</span>
            </ProductDetailsModal>
        </MantineProvider>
    )
}

describe('ProductDetailsModal', () => {
    // Screen readers say a window's name when it opens, which should be the product, not its buttons too
    test("should show the actions beside the title, outside the window's name", async () => {
        renderWithClient(<DetailsHarness />)

        const dialog = screen.getByRole('dialog')
        expect(dialog).toHaveAccessibleName('Product 1')
        expect(within(dialog).getByRole('button', { name: 'Product actions' })).toBeInTheDocument()
    })

    // Opening with a click puts no focus ring on a button, until a key press makes the browser draw one. Starting on
    // the title, which names the window, screen readers still read the product, and Tab goes on to the buttons.
    test('should start with focus on the title, then Tab to the actions', async () => {
        const user = userEvent.setup()
        renderWithClient(<DetailsHarness />)
        const title = within(detailsDialog()!).getByRole('heading', { name: 'Product 1' })

        await expect.poll(() => document.activeElement).toBe(title)

        await user.tab()
        expect(within(detailsDialog()!).getByRole('button', { name: 'Product actions' })).toHaveFocus()
    })

    test('should close from its close button', async () => {
        const user = userEvent.setup()
        renderWithClient(<DetailsHarness />)

        await user.click(within(detailsDialog()!).getByRole('button', { name: 'Close details' }))

        expect(detailsDialog()).not.toBeInTheDocument()
    })

    test('should close on Escape', async () => {
        const user = userEvent.setup()
        renderWithClient(<DetailsHarness />)
        // Mantine moves focus into the details when they open, so the Escape is pressed inside them
        await expect.poll(() => detailsDialog()?.contains(document.activeElement)).toBe(true)

        await user.keyboard('{Escape}')

        expect(detailsDialog()).not.toBeInTheDocument()
    })

    // Mantine closes every open modal on an Escape anywhere, which would close the details along with a price modal
    test('should close only the modal on top when Escape is pressed in it', async () => {
        const user = userEvent.setup()
        renderWithClient(<DetailsHarness />)
        await user.click(screen.getByRole('button', { name: 'Open inner' }))
        await user.click(await screen.findByRole('textbox', { name: 'Amount' }))

        await user.keyboard('{Escape}')

        expect(screen.queryByRole('dialog', { name: 'Inner' })).not.toBeInTheDocument()
        expect(detailsDialog()).toBeInTheDocument()
    })

    test('should close only the menu when Escape is pressed in a menu inside it', async () => {
        const user = userEvent.setup()
        renderWithClient(<DetailsHarness />)
        await user.click(screen.getByRole('button', { name: 'Price actions' }))
        await screen.findByRole('menu')

        await user.keyboard('{Escape}')

        await expect.poll(() => screen.queryByRole('menu')).not.toBeInTheDocument()
        expect(detailsDialog()).toBeInTheDocument()
    })

    // Focus can fall back to the page itself, outside any window, as it does after picking a store from a dropdown
    test('should close on Escape when focus is on the page itself', async () => {
        renderWithClient(<DetailsHarness />)

        // Pressed on the page itself. user.keyboard can't do this: it sends keys to the element it last focused, even
        // after focus has left it
        fireEvent.keyDown(document.body, { key: 'Escape' })

        await expect.poll(() => detailsDialog()).not.toBeInTheDocument()
    })

    // The details are built from Mantine's modal parts, which read their theme defaults apart from the app's other
    // modals, so they're checked on their own
    test("should lock the page's scrolling while open", async () => {
        renderWithClient(<DetailsHarness />)

        await expect.poll(() => getComputedStyle(document.body).overflowY).toBe('hidden')
    })

    // The details stay in the page once closed, hidden, so the lock has to come off when they close, not when they
    // leave the page
    test("should unlock the page's scrolling once closed", async () => {
        const user = userEvent.setup()
        renderWithClient(<DetailsHarness />)
        await expect.poll(() => getComputedStyle(document.body).overflowY).toBe('hidden')

        await user.click(within(detailsDialog()!).getByRole('button', { name: 'Close details' }))
        // Mantine lets go of the page once its closing transition (200 ms) would have ended. Waiting it out inside act
        // keeps the transition's updates from warning
        await act(() => new Promise((resolve) => setTimeout(resolve, 300)))

        expect(getComputedStyle(document.body).overflowY).not.toBe('hidden')
    })

    // The page's own product modals, such as Delete Product, mount with the list, before the rows and their details.
    // Modals share one layer, so without this the details, coming later in the page, would cover a confirmation
    // opened from their header's menu.
    test('should stay under a modal that opens over it, even one earlier in the page', async () => {
        renderWithClient(
            <>
                <Modal opened onClose={() => {}} title="Delete Product">
                    <Button>Confirm</Button>
                </Modal>
                <ProductDetailsModal opened onClose={() => {}} header="Product 1">
                    <span>Details</span>
                </ProductDetailsModal>
            </>
        )
        const confirm = screen.getByRole('button', { name: 'Confirm' })
        await expect.element(confirm).toBeVisible()

        // Whatever is drawn on top at the button's middle is what a click there would reach
        const box = confirm.getBoundingClientRect()
        const topmost = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        expect(confirm.contains(topmost)).toBe(true)
    })

    // The details stay in the page once closed, hidden, but a tooltip sits in its own layer outside them, so one that
    // opens while they fade out can be left on the page after they're hidden, pointing at nothing. Its icon is hidden,
    // so moving away never closes it.
    test("should keep a tooltip's icon in the header out of the pointer's reach while the details close", async () => {
        const { rerender } = render(<DetailsWithTooltip opened />)
        const icon = await screen.findByText('Changed')
        // Long enough for the opening animation to finish
        await new Promise((resolve) => setTimeout(resolve, 300))

        rerender(<DetailsWithTooltip opened={false} />)

        // Straight after closing starts, while the details still show as they fade out. What's drawn on top at the
        // icon's middle is what a pointer there would reach. Checked without moving the test browser's pointer,
        // which other test files share.
        const box = icon.getBoundingClientRect()
        expect(box.width).toBeGreaterThan(0)
        const reached = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        expect(icon.contains(reached)).toBe(false)
    })
})
