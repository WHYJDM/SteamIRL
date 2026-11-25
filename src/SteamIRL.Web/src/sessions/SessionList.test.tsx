import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SessionCard } from './SessionList'
import type { GameSession } from './api'

const game: GameSession = {
  id: 'session-1', locationId: 'location-1', locationName: 'Белый мост', activityId: 'activity-1', activityName: 'Волейбол', activitySlug: 'volleyball',
  organiserId: 'user-1', organiserName: 'Synthetic Organiser', kind: 'Planned', skillLevel: 'Beginner', equipmentStatus: 'BallAvailable',
  capacity: 5, participantCount: 1, remainingPlaces: 4, startsAt: '2030-05-01T10:00:00Z', endsAt: '2030-05-01T11:00:00Z',
  status: 'Open', isJoinable: true, isOrganiser: true, isParticipating: true, serverNow: '2030-04-01T10:00:00Z', cancellationReason: null,
}

describe('SessionCard', () => {
  it('presents status, capacity and organiser relationship', () => {
    render(<SessionCard game={game} />)

    expect(screen.getByText('Набор открыт')).toBeVisible()
    expect(screen.getByText(/Свободно 4 из 5/)).toBeVisible()
    expect(screen.getByText('Ты организатор')).toBeVisible()
    expect(screen.getByRole('link', { name: /Волейбол · Белый мост/ })).toHaveAttribute('href', '#/sessions/session-1')
  })
})
