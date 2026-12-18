import { createContext } from 'react'

export const LiteModeContext = createContext({
  liteMode: false,
  setLiteMode: () => {},
  toggleLiteMode: () => {},
})
