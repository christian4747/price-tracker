import { Modal, getDefaultZIndex } from '@mantine/core'
import { useWindowEvent } from '@mantine/hooks'
import { useRef } from 'react'
import { TITLE_BAR_FIRST_LINE_OFFSET } from './titleBarFirstLine'

interface ProductDetailsModal {
    opened: boolean
    onClose: () => void
    header: React.ReactNode
    // Buttons for the product, shown beside the close button, such as its actions menu
    actions?: React.ReactNode
    children: React.ReactNode
}

// A product's details in a large window of their own, opened from the product's row. The header shows the row's
// title bar, with room for the whole name, store, and brand, so they stay in view above the chart and price list along
// with the banner, discount, and price, and the product's actions sit beside it, since the window covers the row's own.
export const ProductDetailsModal = ({ opened, onClose, header, actions, children }: ProductDetailsModal) => {
    // Something inside this modal's own window, to find the window from
    const bodyRef = useRef<HTMLDivElement>(null)
    // The latest key press whose target said the Escape was its own, noted before the target handled it
    const markedKeyPress = useRef<KeyboardEvent | null>(null)

    /**
     * Note whether a key press's target says an Escape is its own, before the target handles the press. Mantine marks
     * menus, and inputs with an open dropdown, which close themselves on this Escape. A store picker's dropdown drops
     * its mark while it closes, so by the time the press comes back up to the window, the mark is gone.
     * @param event The key press, on its way down to its target
     */
    const noteMarkedTarget = (event: KeyboardEvent) => {
        const marked =
            event.target instanceof Element && event.target.getAttribute('data-mantine-stop-propagation') === 'true'
        if (marked) markedKeyPress.current = event
    }
    useWindowEvent('keydown', noteMarkedTarget, { capture: true })

    /**
     * Close the details on Escape, unless the Escape belongs to something open on top of them. Mantine closes every
     * open modal on an Escape anywhere in the window, so with its own handling, Escape in a price modal opened from
     * these details would close both. So this modal turns that off and decides here instead. It decides once the press
     * comes back up to the window, so anything that stops the press on the way, such as a tooltip hiding on Escape,
     * keeps it from the details.
     * @param event The key press, from anywhere in the window
     */
    const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.isComposing || !opened) return
        if (!(event.target instanceof Element)) return
        // Its target said the Escape was its own before it handled it
        if (markedKeyPress.current === event) return
        // The innermost window around the key press. Focus can also fall back to the page itself, outside any window,
        // as after picking a store from a dropdown, and Escape should still close the details then
        const dialog = bodyRef.current?.closest('[role=dialog]')
        const targetDialog = event.target.closest('[role=dialog]')
        if (!targetDialog || targetDialog === dialog) onClose()
    }
    useWindowEvent('keydown', closeOnEscape)

    return (
        // Built from Mantine's modal parts rather than its one Modal, so the actions can sit beside the close button
        // instead of inside the title, where screen readers would read them as part of the window's name
        <Modal.Root
            opened={opened}
            onClose={onClose}
            closeOnEscape={false}
            // Kept in the page while closed, as the rows' panels were, so each product keeps its time range until the
            // page reloads. Mantine pauses what it keeps, so closed details don't fetch prices.
            keepMounted
            // One step under every other modal, so whatever opens over the details is drawn on top of them, even a modal
            // that comes earlier in the page. Modals share one layer and otherwise stack in page order, and the page's
            // own product modals, such as Delete Product, mount with the list, before the rows and their details.
            zIndex={getDefaultZIndex('modal') - 1}
            size="70rem"
            centered
            // The title takes the header's width beside the buttons, so the price sits at its right end, as in the row.
            // It can also shrink below its text's width, so a long title wraps instead of pushing the buttons out of the
            // window. It draws no focus ring, since it only takes focus when the window opens.
            classNames={{ title: 'flex-1 min-w-0 outline-none' }}
            styles={{
                // The buttons stay at the top when the title takes several lines, instead of Mantine's centering
                header: { alignItems: 'flex-start' },
                // The theme makes modal titles large and bold as inline styles, which classes can't override. The
                // title bar brings the row's own sizes and weights instead.
                title: { fontSize: '1rem', lineHeight: 'normal', fontWeight: 400 },
                // The same space under the dates line as above it (pt-3 in ProductDetails), so the dates sit centered
                // between the chart and price list and the bottom of the window. Tailwind's own spacing unit keeps the
                // two in step at every root font size.
                body: { paddingBottom: 'calc(var(--spacing) * 3)' }
            }}
        >
            <Modal.Overlay />
            {/* Ignores the pointer while fading out, so nothing in it can be hovered then. The window stays in the page
                once closed, hidden, but a tooltip sits in its own layer outside it, so one that opened during the fade
                would be left on the page, pointing at nothing, with its icon hidden so moving away never closes it. */}
            <Modal.Content style={opened ? undefined : { pointerEvents: 'none' }}>
                <Modal.Header>
                    {/* Focused when the window opens, rather than the first button, which a key press would then draw a
                        focus ring on. The title names the window, so screen readers read the product, and Tab goes on to
                        the buttons, since it can't be reached with Tab itself. */}
                    <Modal.Title data-autofocus tabIndex={-1}>
                        {header}
                    </Modal.Title>
                    {/* Centered on the title's first line, beside the price, however many lines the title takes */}
                    <div
                        className="flex shrink-0 items-center gap-1"
                        style={{ marginTop: TITLE_BAR_FIRST_LINE_OFFSET }}
                    >
                        {actions}
                        {/* Mantine's close button is only an icon, so it needs a name for screen readers */}
                        <Modal.CloseButton aria-label="Close details" />
                    </div>
                </Modal.Header>
                <Modal.Body>
                    <div ref={bodyRef}>{children}</div>
                </Modal.Body>
            </Modal.Content>
        </Modal.Root>
    )
}
