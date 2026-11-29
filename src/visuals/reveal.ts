import { createContext, useContext } from 'react'

/**
 * True once the student has answered the question a picture belongs to. A picture that must not give its answer away
 * (a sound-signal's pattern, a light's period bar) shows more when this turns on. QuestionView provides it.
 */
export const Revealed = createContext(false)
export const useRevealed = () => useContext(Revealed)
