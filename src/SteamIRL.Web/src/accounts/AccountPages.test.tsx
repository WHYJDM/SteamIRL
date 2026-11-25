import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AccountPage } from './AccountPages'
import { register } from './api'

const setUser = vi.fn()
vi.mock('./AuthContext', () => ({
  useAuth: () => ({ user: null, error: '', retry: vi.fn(), setUser, signOut: vi.fn() }),
}))
vi.mock('./api', async importOriginal => {
  const actual = await importOriginal<typeof import('./api')>()
  return { ...actual, register: vi.fn() }
})

describe('AccountPage registration', () => {
  it('validates password confirmation before sending data', async () => {
    const user = userEvent.setup()
    render(<AccountPage route="/register" />)

    await user.type(screen.getByLabelText('Псевдоним'), 'Synthetic Player')
    await user.type(screen.getByLabelText('Email'), 'synthetic@example.test')
    await user.type(screen.getByLabelText('Пароль'), 'StrongPass1')
    await user.type(screen.getByLabelText('Повтори пароль'), 'Different1A')
    await user.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Пароли не совпадают')
    expect(register).not.toHaveBeenCalled()
  })
})
