import { createContext, useContext } from 'react'

/**
 * True once the student has answered the question a picture belongs to. A picture that must not give its answer away
 * (a sound-signal's pattern, a light's period bar) shows more when this turns on. QuestionView provides it.
 */
export const Revealed = createContext(false)
export const useRevealed = () => useContext(Revealed)

/** What the student answered (the text shown as "You said"), once they have; lets a picture mark their own choice too (#379). */
export const Given = createContext<string | undefined>(undefined)
export const useGiven = () => useContext(Given)
