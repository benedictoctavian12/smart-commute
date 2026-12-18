import { createContext } from 'react'

export const LiteModeContext = createContext({
  liteMode: true,
  setLiteMode: () => {},
  toggleLiteMode: () => {},
})
