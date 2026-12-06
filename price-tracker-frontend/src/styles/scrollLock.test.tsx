import { afterEach, describe, expect } from 'vitest'
import { userEvent as pointer } from 'vitest/browser'
import { Button, Modal } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { act, renderWithClient, screen, test, userEvent, waitFor } from '@/test-utils'
// The app's styles: the rule that cancels the lock's margin, and Tailwind for the Open button's fixed place
import '@/styles/index.css'

/**
 * The two ways the app builds a modal: Mantine's one Modal, and Modal.Root with its parts, as the product details are.
 * Modal.Root reads its theme defaults from ModalRoot, not Modal, so a setting on one would miss the other.
 */
const modalKinds = ['Modal', 'Modal.Root'] as const

/**
 * A page long enough to scroll, with a button that opens a modal of the given kind. The modal holds a list that scrolls
 * on its own, as the details' price list does.
 */
function ScrollLockHarness({ kind }: { kind: (typeof modalKinds)[number] }) {
    const [opened, { open, close }] = useDisclosure(false)
    const list = (
        <div data-testid="modal-list" style={{ height: 100, overflowY: 'auto' }}>
            <div style={{ height: 1000 }} />
        </div>
    )

    return (
        <>
            <div data-testid="page" style={{ height: 3000 }}>
                {/* Fixed, so focusing it on click or on close never scrolls the page to it */}
                <Button className="fixed top-0 left-0" onClick={open}>
                    Open
                </Button>
            </div>
            {kind === 'Modal' ? (
                <Modal opened={opened} onClose={close} title="Scroll lock test">
                    {list}
                </Modal>
            ) : (
                <Modal.Root opened={opened} onClose={close}>
                    <Modal.Overlay />
                    <Modal.Content>
                        <Modal.Header>
                            <Modal.Title>Scroll lock test</Modal.Title>
                            <Modal.CloseButton />
                        </Modal.Header>
                        <Modal.Body>{list}</Modal.Body>
                    </Modal.Content>
                </Modal.Root>
            )}
        </>
    )
}

/**
 * Open the modal and wait for it to show.
 */
const openModal = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    await screen.findByRole('dialog')
    // Mantine's opening transition (200 ms) is still running when the modal shows. Waiting it out inside act keeps its
    // updates from warning during the wheel turns, which run outside act
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)))
}

/**
 * Wheel down over the middle of the given element, then wait for the scroll a wheel starts, which isn't instant.
 */
const wheelDownOver = async (element: Element) => {
    await pointer.wheel(element, { delta: { y: 300 } })
    await new Promise((resolve) => setTimeout(resolve, 300))
}

describe.for(modalKinds)('%s scroll lock', (kind) => {
    afterEach(() => {
        window.scrollTo(0, 0)
    })

    // The title has nothing to scroll, so without a lock the page would scroll instead
    test('should not scroll the page when the wheel turns over the modal', async () => {
        renderWithClient(<ScrollLockHarness kind={kind} />)
        window.scrollTo(0, 200)
        await openModal()

        await wheelDownOver(screen.getByText('Scroll lock test'))

        expect(window.scrollY).toBe(200)
    })

    // The wheel turns over the overlay's middle, which the short modal near the top leaves uncovered
    test('should not scroll the page when the wheel turns over the overlay', async () => {
        renderWithClient(<ScrollLockHarness kind={kind} />)
        window.scrollTo(0, 200)
        await openModal()
        const overlay = document.querySelector('.mantine-Modal-overlay')!
        const box = overlay.getBoundingClientRect()
        expect(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)).toBe(overlay)

        await wheelDownOver(overlay)

        expect(window.scrollY).toBe(200)
    })

    // A page that can't scroll shouldn't look like it can, and with no scrollbar there's nothing to drag
    test("should hide the page's scrollbar while the modal is open", async () => {
        renderWithClient(<ScrollLockHarness kind={kind} />)

        await openModal()

        expect(getComputedStyle(document.body).overflowY).toBe('hidden')
    })

    // Mantine's lock adds a margin as wide as the scrollbar it hides, but the page keeps the scrollbar's room anyway
    // (scrollbar-gutter), so that margin would move the page left. The tests' browser draws no scrollbars, so the test
    // makes the lock measure one 15 px wide, as Chrome on Windows draws it, or the lock's margin would be 0 px either way
    test('should not add a margin where the scrollbar was', async () => {
        Object.defineProperty(document.documentElement, 'clientWidth', {
            configurable: true,
            get: () => window.innerWidth - 15
        })
        try {
            renderWithClient(<ScrollLockHarness kind={kind} />)

            await openModal()

            expect(getComputedStyle(document.body).marginRight).toBe('0px')
        } finally {
            // Brings back the browser's own clientWidth
            delete (document.documentElement as { clientWidth?: number }).clientWidth
        }
    })

    test('should still scroll a list inside the modal', async () => {
        renderWithClient(<ScrollLockHarness kind={kind} />)
        await openModal()
        const list = screen.getByTestId('modal-list')

        await pointer.wheel(list, { delta: { y: 300 } })

        await expect.poll(() => list.scrollTop).toBeGreaterThan(0)
    })

    // Closing takes the lock's hidden overflow off the page again, so a lock that doesn't put the page back where it
    // was would jump it on close, even though nothing moved while the modal was open
    test('should leave the page where it was after the modal closes', async () => {
        renderWithClient(<ScrollLockHarness kind={kind} />)
        window.scrollTo(0, 200)
        await openModal()

        await userEvent.keyboard('{Escape}')
        // Mantine lets go of the page a moment after the modal goes, once its closing transition would have ended
        await waitFor(() => expect(getComputedStyle(document.body).overflowY).not.toBe('hidden'))

        expect(window.scrollY).toBe(200)
    })
})
