import { useContext } from 'react'
import { I18nContext } from './context'

export const useT = () => useContext(I18nContext)
