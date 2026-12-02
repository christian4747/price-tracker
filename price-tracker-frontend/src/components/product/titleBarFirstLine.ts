// The space above something 1.75rem tall that centers it on a title bar's first line, which is as tall as a row
// (min-h-11.25). The name's line and the details' header buttons are both 1.75rem tall, so with this space above them
// they line up with each other and with the price, however many lines the title takes. Tailwind's own spacing unit
// keeps it in step with the row's height at every root font size.
export const TITLE_BAR_FIRST_LINE_OFFSET = 'calc((var(--spacing) * 11.25 - 1.75rem) / 2)'
