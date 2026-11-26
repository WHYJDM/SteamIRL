import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { GameSession } from './api'
import { QuickPlayPage } from './SessionList'

const immediate: GameSession = {
  id: 'quick-1', locationId: 'location-1', locationName: 'Белый мост', activityId: 'activity-1', activityName: 'Баскетбол', activitySlug: 'basketball',
  organiserId: 'user-1', organiserName: 'Synthetic Organiser', kind: 'Immediate', skillLevel: 'Intermediate', equipmentStatus: 'BallAvailable',
  capacity: 3, participantCount: 1, remainingPlaces: 2, startsAt: '2030-05-01T10:00:00Z', endsAt: '2030-05-01T11:00:00Z',
  status: 'Open', isJoinable: true, isOrganiser: false, isParticipating: false, serverNow: '2030-05-01T10:05:00Z', cancellationReason: null,
}

const planned = { ...immediate, id: 'planned-1', kind: 'Planned' as const, locationName: 'Скрытая запланированная игра' }

vi.mock('./hooks', () => ({
  usePolling: () => ({ data: { items: [planned, immediate], page: 1, pageSize: 100, hasMore: false }, loading: false, error: '', refresh: vi.fn() }),
  useServerNow: () => Date.parse(immediate.serverNow),
}))

describe('QuickPlayPage', () => {
  it('shows only immediate joinable games and the number of missing players', () => {
    render(<QuickPlayPage activity={{ id: 'activity-1', name: 'Баскетбол', slug: 'basketball' }} />)

    expect(screen.getByRole('link', { name: /Баскетбол · Белый мост/ })).toBeVisible()
    expect(screen.getByText('+2 игрока')).toBeVisible()
    expect(screen.queryByText(/Скрытая запланированная игра/)).not.toBeInTheDocument()
  })
})
