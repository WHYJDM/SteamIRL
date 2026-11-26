import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { SteamHeader } from './SteamHeader'

vi.mock('../accounts/AuthContext', () => ({ useAuth: () => ({
  user: { id: 'moderator-1', email: 'moderator@example.test', displayName: 'Test', isModerator: true, themeColor: '#4fa3ff' },
  error: '', retry: vi.fn(), signOut: vi.fn(),
}) }))

test('moderator menu exposes both review queues', async () => {
  render(<SteamHeader route="/store" />)
  await userEvent.click(screen.getByRole('button', { name: /модерация/i }))
  expect(screen.getByRole('menuitem', { name: 'Площадки и жалобы' })).toHaveAttribute('href', '#/moderation')
  expect(screen.getByRole('menuitem', { name: 'Предложенные активности' })).toHaveAttribute('href', '#/moderation/activities')
  expect(screen.getByRole('menuitem', { name: 'Управление активностями' })).toHaveAttribute('href', '#/moderation/catalogue')
})
