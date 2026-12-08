import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { I18nProvider } from '../i18n/I18nProvider'
import useDirtyGuard from './useDirtyGuard'

function Form() {
  const dialogProps = useDirtyGuard(true)
  return <><Link to="/next">Go</Link><ConfirmDialog {...dialogProps} /></>
}

it('keeps changes on cancel and leaves after confirmation', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => {} })
  const router = createMemoryRouter([{ path: '/', element: <Form /> }, { path: '/next', element: <p>Destination</p> }])
  render(<I18nProvider><RouterProvider router={router} /></I18nProvider>)
  const user = userEvent.setup()
  await user.click(screen.getByText('Go'))
  await user.click(await screen.findByRole('button', { name: 'Stay' }))
  expect(screen.getByText('Go')).toBeInTheDocument()
  await user.click(screen.getByText('Go'))
  await user.click(await screen.findByRole('button', { name: 'Leave' }))
  expect(await screen.findByText('Destination')).toBeInTheDocument()
})
