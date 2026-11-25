import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GlobalErrorBoundary } from './GlobalErrorBoundary'

function Broken(): never { throw new Error('synthetic render failure') }

describe('GlobalErrorBoundary', () => {
  it('replaces a broken subtree with a recovery screen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<GlobalErrorBoundary><Broken /></GlobalErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent('Что-то пошло не так')
    expect(screen.getByRole('button', { name: 'Обновить страницу' })).toBeVisible()
  })
})
