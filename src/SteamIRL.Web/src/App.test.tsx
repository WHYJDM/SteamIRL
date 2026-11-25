import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { getActivities } from './api'

vi.mock('./api', () => ({ getActivities: vi.fn() }))
vi.mock('./accounts/AuthContext', () => ({ useAuth: () => ({ user: null, error: '', retry: vi.fn() }) }))
vi.mock('./library/LibraryHome', () => ({ LibraryHome: () => <main>Личная библиотека</main> }))

describe('App', () => {
  beforeEach(() => { window.location.hash = '' })

  it('opens the personal library on the root route', () => {
    vi.mocked(getActivities).mockResolvedValue([])
    render(<App />)
    expect(screen.getByRole('main')).toHaveTextContent('Личная библиотека')
  })

  it('offers a retry when the catalogue request fails', async () => {
    window.location.hash = '#/activities/volleyball'
    vi.mocked(getActivities).mockRejectedValue(new Error('Сервис недоступен'))
    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Сервис недоступен')
    expect(screen.getByRole('button', { name: 'Повторить загрузку' })).toBeEnabled()
  })
})
