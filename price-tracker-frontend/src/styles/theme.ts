import { Button, createTheme, Modal, TextInput } from '@mantine/core'

export const theme = createTheme({
    fontFamily: 'Inter, sans-serif',
    components: {
        Button: Button.extend({
            defaultProps: {
                radius: 'xl',
                color: 'var(--color-raisin)'
            }
        }),
        Modal: Modal.extend({
            styles: {
                // Keeps room for the scrollbar even before it appears, so the content doesn't narrow and shift when
                // it does. The room is kept on both sides, so the margins stay even. Mantine's ScrollArea would avoid
                // the room altogether, but it stretches the modal to fit wide rows
                content: {
                    scrollbarGutter: 'stable both-edges'
                },
                title: {
                    fontSize: '1.875rem',
                    lineHeight: 2.25 / 1.875,
                    fontWeight: 700
                }
            },
            defaultProps: {
                removeScrollProps: { enabled: false },
                yOffset: '10vh'
            }
        }),
        // A modal built from Mantine's parts, such as a product's details, reads its defaults from here rather than
        // from Modal above. The page always keeps room for its scrollbar (scrollbar-gutter in index.css), so locking
        // the page's scrolling would add a second scrollbar's width of margin, shifting the page left and leaving a
        // white bar on the right.
        ModalRoot: {
            defaultProps: {
                removeScrollProps: { enabled: false }
            }
        },
        TextInput: TextInput.extend({
            defaultProps: {
                radius: 'xl'
            }
        })
    }
})
