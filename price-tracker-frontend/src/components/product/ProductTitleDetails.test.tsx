import { describe, expect } from 'vitest'
import { createProduct, renderWithClient, screen, test } from '@/test-utils'
import { ProductTitleDetails } from './ProductTitleDetails'

const product = createProduct(1, { name: 'Product 1' })

const deletedProduct = createProduct(1, { name: 'Product 1', deletedAt: new Date(2026, 8, 6, 12).toISOString() })

const brandedProduct = createProduct(1, { brand: 'Brand 1', name: 'Product 1' })

describe('Product Title Details Component', () => {
    test('should strike through and gray out the name of a deleted product', async () => {
        renderWithClient(<ProductTitleDetails product={deletedProduct} />)

        await expect.element(screen.getByText('Product 1')).toHaveClass('line-through', 'text-raincloud')
    })

    // The whole title, as the details' header shows it, is laid out apart from the row's, so it needs the same check
    test('should strike through and gray out the name of a deleted product in the whole title', async () => {
        renderWithClient(<ProductTitleDetails product={deletedProduct} wrap />)

        await expect.element(screen.getByText('Product 1')).toHaveClass('line-through', 'text-raincloud')
    })

    test('should not strike through the store and brand of a deleted product', async () => {
        renderWithClient(<ProductTitleDetails product={{ ...deletedProduct, store: 'Store 1', brand: 'Brand 1' }} />)

        await expect.element(screen.getByText('Store 1')).not.toHaveClass('line-through')
        await expect.element(screen.getByText('Brand 1')).not.toHaveClass('line-through')
    })

    test('should show the brand after the store', async () => {
        renderWithClient(<ProductTitleDetails product={brandedProduct} />)

        const brand = screen.getByText('Brand 1')
        await expect.element(brand).toHaveClass('text-raincloud')
        expect(screen.getByText('Store 1').compareDocumentPosition(brand)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })

    test('should separate the name, store, and brand with dots', async () => {
        renderWithClient(<ProductTitleDetails product={brandedProduct} />)

        expect(screen.getByText('Product 1').parentElement?.textContent).toBe('Product 1·Store 1·Brand 1')
    })

    test.for([null, ''])('should not show a brand when it is %j', async (brand) => {
        renderWithClient(<ProductTitleDetails product={{ ...product, brand }} />)

        // Nothing, not even an empty element or a dot, comes after the store
        expect(screen.getByText('Store 1').parentElement?.nextElementSibling).toBeNull()
    })

    // A store whose first word is too long for a line has to break inside that word. An ordinary space after the dot
    // would be the first place to break, leaving the dot alone at the end of the line, as if the title ended there.
    test('should keep the dot before a store on the same line as the store in the whole title', async () => {
        const store = 'Maplehomegoodsandfurnitureoutletwarehouse Clearance'
        renderWithClient(
            <div style={{ width: 200 }}>
                <ProductTitleDetails product={{ ...product, store }} wrap />
            </div>
        )

        const storeText = screen.getByText(store, { exact: false }).lastChild!
        const firstLetter = document.createRange()
        firstLetter.setStart(storeText, 0)
        firstLetter.setEnd(storeText, 1)
        const dot = screen.getByText('·').getBoundingClientRect()
        expect(dot.top).toBe(firstLetter.getBoundingClientRect().top)
    })

    test.for([null, ''])('should not show a brand in the whole title when it is %j', async (brand) => {
        renderWithClient(<ProductTitleDetails product={{ ...brandedProduct, brand }} wrap />)

        // Nothing, not even a dot, comes after the store
        expect(screen.getByText('Product 1').parentElement?.textContent).toBe('Product 1 · Store 1')
    })

    test('should truncate a long brand and show it in full on hover', async () => {
        const brand = 'A very long brand name that would push the product name out of its space'
        renderWithClient(<ProductTitleDetails product={{ ...product, brand }} />)

        await expect.element(screen.getByText(brand)).toHaveClass('truncate')
        await expect.element(screen.getByText(brand)).toHaveAttribute('title', brand)
    })

    test('should truncate a long store and show it in full on hover', async () => {
        const store = 'A very long store name that would push the icons out of place'
        renderWithClient(<ProductTitleDetails product={{ ...product, store }} otherStoresText="(+1 other store)" />)

        await expect.element(screen.getByText(store)).toHaveClass('truncate')
        await expect.element(screen.getByText(store)).toHaveAttribute('title', store)
        // Only the store is cut off, so the count of other stores stays visible
        await expect.element(screen.getByText('(+1 other store)', { exact: false })).not.toHaveClass('truncate')
    })

    test('should not strike through the name and store of a product', async () => {
        renderWithClient(<ProductTitleDetails product={{ ...product, store: 'Store 1' }} />)

        await expect.element(screen.getByText('Product 1')).not.toHaveClass('line-through')
        await expect.element(screen.getByText('Store 1')).not.toHaveClass('line-through')
    })
})
