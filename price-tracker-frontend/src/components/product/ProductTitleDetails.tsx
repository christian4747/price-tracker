import type { ProductType } from '@/types/product'
import { TitleSeparator } from '@/components/common/TitleSeparator'
import { TITLE_BAR_FIRST_LINE_OFFSET } from './titleBarFirstLine'

export interface ProductTitleDetails {
    product: ProductType
    otherStoresText?: string
    // Show the whole title, wrapping over as many lines as it needs, as in the details' header, which has room for
    // more than one line where a row doesn't
    wrap?: boolean
}

/**
 * Shows a product's name, store, and brand, separated by dots: cut off to fit a row, or in full over as many lines as
 * they need with `wrap`, as in the details' header.
 */
export const ProductTitleDetails = ({ product, otherStoresText, wrap = false }: ProductTitleDetails) => {
    // Strike through and gray out the name of deleted products so they stand out when deleted products are shown.
    // The store and brand are already gray, and striking them too would only make them harder to read
    const deletedClassName = product.deletedAt !== null ? 'line-through text-raincloud' : ''

    if (wrap) {
        return (
            // Flowing text rather than a flex row, so the name, store, and brand wrap like a sentence, all in full,
            // with nothing cut off. The basis keeps the banner and price beside it while there's room for a readable
            // title, about 20rem, and sends them to a line of their own once there isn't. A shorter title asks only for
            // its own width, so a wide banner can still fit beside it; browsers without calc-size() skip that and keep
            // the class's 20rem. Every character is a possible break, so even a single very long word can't overflow,
            // and the title can shrink to any width. The space above centers the first line on the title bar's first
            // line, where the price and the header's buttons sit.
            <div
                className="flex-[1_1_20rem] [overflow-wrap:anywhere]"
                style={{
                    flexBasis: 'calc-size(max-content, min(size, 20rem))',
                    paddingTop: TITLE_BAR_FIRST_LINE_OFFSET
                }}
            >
                <span className={`text-lg ${deletedClassName}`}>{product.name}</span>{' '}
                {/* The store and the brand each move to the next line whole, rather than breaking in the middle, unless
                    one is longer than a whole line. The non-breaking space keeps each dot with the word after it even
                    then */}
                <span className="inline-block max-w-full text-raincloud">
                    <TitleSeparator />
                    &nbsp;
                    {product.store}
                    {otherStoresText && ` ${otherStoresText}`}
                </span>
                {product.brand && (
                    <>
                        {' '}
                        <span className="inline-block max-w-full text-raincloud">
                            <TitleSeparator />
                            &nbsp;
                            {product.brand}
                        </span>
                    </>
                )}
            </div>
        )
    }

    return (
        // Close together, so the dots between them read like the added and updated dates. min-w-0 lets it shrink below
        // its parts' maximum widths added up, which a flex item otherwise won't, so a long title gives up room to the
        // icons and price beside it instead of pushing them out of the row.
        <div className="flex min-w-0 gap-1.5 items-baseline-last">
            <div title={product.name} className={`text-lg max-w-100 truncate ${deletedClassName}`}>
                {product.name}
            </div>

            <TitleSeparator />

            <div className="text-raincloud">
                {/* Only the store is truncated, so the count of other stores stays visible */}
                <span title={product.store} className="inline-block max-w-40 truncate align-bottom">
                    {product.store}
                </span>
                {otherStoresText && ` ${otherStoresText}`}
            </div>

            {product.brand && (
                <>
                    <TitleSeparator />

                    <div title={product.brand} className="text-raincloud max-w-40 truncate">
                        {product.brand}
                    </div>
                </>
            )}
        </div>
    )
}
