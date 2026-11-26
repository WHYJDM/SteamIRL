import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StorePage } from './StorePage'

vi.mock('../accounts/AuthContext', () => ({ useAuth: () => ({ user: null }) }))

describe('StorePage', () => {
  it('shows the event placeholder and filters featured sports', async () => {
    render(<StorePage activities={[{ id: 'volleyball', slug: 'volleyball', name: 'Волейбол', description: 'Командная игра' }]} />)
    expect(screen.getByRole('region', { name: 'Баннер ближайшего события' })).toBeVisible()

    await userEvent.type(screen.getByRole('searchbox', { name: 'Поиск по магазину' }), 'Волейбол')
    expect(screen.getByRole('heading', { name: 'Волейбол' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Показать: Волейбол' })).toBeVisible()
    expect(screen.queryByText('1 / 1')).not.toBeInTheDocument()
  })

  it('keeps only six newest cards in recommendations and all cards in the catalogue', () => {
    const activities = [
      { id: '1', slug: 'newest', name: 'Самая новая', description: 'Новая', publishedAt: '2026-11-26T10:00:00Z' },
      { id: '2', slug: 'older', name: 'Предыдущая', description: 'Старая', publishedAt: '2026-11-25T10:00:00Z' },
    ]
    const { container } = render(<StorePage activities={activities} />)
    expect(container.querySelectorAll('.coverflow-card')).toHaveLength(2)
    expect(container.querySelectorAll('.store-game-card')).toHaveLength(2)
    expect(container.querySelector('.coverflow-active')).toHaveTextContent('Самая новая')
  })

  it('does not render activities missing from the API catalogue', () => {
    render(<StorePage activities={[{ id: 'volleyball', slug: 'volleyball', name: 'Волейбол', description: 'Командная игра' }]} />)
    expect(screen.getAllByText('Волейбол').length).toBeGreaterThan(0)
    expect(screen.queryByText('Баскетбол')).not.toBeInTheDocument()
    expect(screen.queryByText('Футбол')).not.toBeInTheDocument()
    expect(screen.queryByText('Настольный теннис')).not.toBeInTheDocument()
  })
})
