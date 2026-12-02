import type { ProductBody } from '@/types/product'
import { PriceBanner } from '@/components/price/PriceBanner'
import { ProductTitleDetails } from './ProductTitleDetails'

export interface ProductTitleBar {
    productBody: ProductBody
    otherStoresText?: string
    setDateToday: (newVal: Date) => void
    // Show the whole title, and let the banner and price wrap onto a line of their own, right-aligned, when they don't
    // fit beside it, as in the details' header
    wrap?: boolean
}

/**
 * Shows a product's name, store, and brand on the left of its row, and its price banner on the right. In the details'
 * header it shows the whole title instead, over as many lines as it needs.
 */
export const ProductTitleBar = ({ productBody, otherStoresText, setDateToday, wrap = false }: ProductTitleBar) => {
    return (
        // With wrap, a whole title can take several lines, so rather than centering on all of them, the title, the
        // price, and the header's buttons each center themselves on the first line
        <div
            className={`h-full min-h-11.25 w-full flex justify-between pr-2 ${wrap ? 'items-start flex-wrap gap-y-1' : 'items-center'}`}
        >
            <ProductTitleDetails product={productBody.product} otherStoresText={otherStoresText} wrap={wrap} />

            {/* One row tall when wrapping, so the price is centered on the title's first line. In a narrow window even
                a line of its own can be too narrow for the indicators, banner, discount, and price, so they wrap again,
                still right-aligned */}
            <div
                className={`flex gap-3 items-center font-bold ${wrap ? 'min-h-11.25 ml-auto flex-wrap justify-end gap-y-1' : ''}`}
            >
                <PriceBanner productBody={productBody} setDateToday={setDateToday} />
            </div>
        </div>
    )
}
