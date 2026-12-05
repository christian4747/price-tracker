import type { ProductBody } from '@/types/product'
import { PriceBanner } from '@/components/price/PriceBanner'
import { ProductTitleDetails } from './ProductTitleDetails'

export interface ProductTitleBar {
    productBody: ProductBody
    otherStoresText?: string
    setDateToday: (newVal: Date) => void
    // Show the whole title, as in the details' header, moving the price banner under it when it doesn't fit
    wrap?: boolean
}

/**
 * Shows a product's name, store, and brand on the left of its row, and its price banner on the right. In the details'
 * header it shows the whole title instead, over as many lines as it needs.
 */
export const ProductTitleBar = ({ productBody, otherStoresText, setDateToday, wrap = false }: ProductTitleBar) => {
    return (
        // With wrap, each part centers itself on the title's first line rather than on all its lines
        <div
            className={`h-full min-h-11.25 w-full flex justify-between pr-2 ${wrap ? 'items-start flex-wrap gap-y-1' : 'items-center'}`}
        >
            <ProductTitleDetails product={productBody.product} otherStoresText={otherStoresText} wrap={wrap} />

            {/* One row tall when wrapping, to center on the title's first line. Wraps again, at the right, when even
                a line of its own is too narrow */}
            <div
                className={`flex gap-3 items-center font-bold ${wrap ? 'min-h-11.25 ml-auto flex-wrap justify-end gap-y-1' : ''}`}
            >
                <PriceBanner productBody={productBody} setDateToday={setDateToday} />
            </div>
        </div>
    )
}
