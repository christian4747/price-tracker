/**
 * Get the box around the first letter of some text. An element's own box spans every line its text takes, so the first
 * letter is what shows where the text's first line is.
 * @param text The text node to measure
 * @returns The first letter's box, relative to the viewport
 */
export const getFirstLetterBox = (text: Node) => {
    const firstLetter = document.createRange()
    firstLetter.setStart(text, 0)
    firstLetter.setEnd(text, 1)
    return firstLetter.getBoundingClientRect()
}
