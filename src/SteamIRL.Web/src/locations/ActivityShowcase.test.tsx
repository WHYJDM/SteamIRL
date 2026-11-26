import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ActivityShowcase } from './ActivityShowcase'

vi.mock('../accounts/AuthContext', () => ({ useAuth: () => ({ user: null }) }))

describe('ActivityShowcase', () => {
  it('switches approved-media placeholders and links the demo creator profile', async () => {
    render(<ActivityShowcase activity={{ id: 'activity-1', slug: 'basketball', name: 'Баскетбол', description: 'Командная игра' }} />)

    expect(screen.getByRole('heading', { name: 'Баскетбол' })).toBeVisible()
    expect(screen.getByText(/должны появляться публично только после проверки модератором/)).toBeVisible()
    expect(screen.getByLabelText('Текст обзора')).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Войти, чтобы написать обзор' })).toHaveAttribute('href', '#/login?returnTo=%2Factivities%2Fbasketball')
    expect(screen.getByRole('link', { name: 'Добавить в библиотеку' })).toHaveAttribute('href', '#/login?returnTo=%2Factivities%2Fbasketball')

    const creatorLinks = screen.getAllByRole('link', { name: '[ДЕМО] Организатор' })
    expect(creatorLinks).toHaveLength(2)
    expect(creatorLinks[0]).toHaveAttribute('href', '#/profiles/eeee1111-1111-4111-8111-111111111111')

    const secondPhoto = screen.getByRole('button', { name: 'Показать: Фото 2' })
    await userEvent.click(secondPhoto)
    expect(secondPhoto).toHaveAttribute('aria-pressed', 'true')
  })
})
