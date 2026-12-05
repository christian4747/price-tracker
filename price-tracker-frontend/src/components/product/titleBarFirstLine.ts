// Space above a 1.75rem-tall line (the name's, or the header's buttons) that centers it on the title bar's row-tall
// first line (min-h-11.25), so both line up with the price however many lines the title takes. Built from Tailwind's
// spacing unit, so it holds at every root font size.
export const TITLE_BAR_FIRST_LINE_OFFSET = 'calc((var(--spacing) * 11.25 - 1.75rem) / 2)'
