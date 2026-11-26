import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LibraryHome } from './LibraryHome'
import { getMyLibrary } from './api'

vi.mock('./api', () => ({ getMyLibrary: vi.fn() }))
vi.mock('../accounts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1', email: 'synthetic@example.test', displayName: 'Synthetic Player', isModerator: false }, error: '', retry: vi.fn() }),
}))

describe('LibraryHome', () => {
  it('shows only account library activities and selects a game without leaving the library', async () => {
    vi.mocked(getMyLibrary).mockResolvedValue([
      { id: 'activity-1', slug: 'volleyball', name: 'Волейбол', description: 'Командная игра', bannerUrl: 'https://example.test/volleyball-banner.jpg', addedAt: '2026-11-24T12:00:00Z' },
      { id: 'activity-2', slug: 'basketball', name: 'Баскетбол', description: 'Командная игра', bannerUrl: 'https://example.test/basketball-banner.jpg', addedAt: '2026-11-24T12:00:00Z' },
    ])
    render(<LibraryHome />)

    const volleyball = await screen.findByRole('button', { name: /Волейбол/ })
    const basketball = screen.getByRole('button', { name: /Баскетбол/ })
    expect(volleyball).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { level: 1, name: 'Волейбол' })).toBeVisible()
    expect(document.querySelector('.game-hero-image')).toHaveStyle({ backgroundImage: 'url("https://example.test/volleyball-banner.jpg")' })
    expect(screen.getByRole('link', { name: /ИГРАТЬ/ })).toHaveAttribute('href', '#/play/volleyball')

    await userEvent.click(basketball)
    expect(basketball).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { level: 1, name: 'Баскетбол' })).toBeVisible()
    expect(document.querySelector('.game-hero-image')).toHaveStyle({ backgroundImage: 'url("https://example.test/basketball-banner.jpg")' })
    expect(screen.getByRole('link', { name: /ИГРАТЬ/ })).toHaveAttribute('href', '#/play/basketball')
    expect(screen.queryByText('Футбол')).not.toBeInTheDocument()
    expect(screen.getByText(/В БИБЛИОТЕКЕ — 2/)).toBeVisible()
  })
})
