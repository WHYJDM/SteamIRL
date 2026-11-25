import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { failed: boolean }

export class GlobalErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, details: ErrorInfo) {
    console.error('Unhandled application error', error, details.componentStack)
  }

  render() {
    if (this.state.failed) {
      return <main className="fatal-error" role="alert">
        <p className="eyebrow">SteamIRL</p>
        <h1>Что-то пошло не так</h1>
        <p>Обнови страницу. Если ошибка повторится, попробуй вернуться позже.</p>
        <button className="submit-button" type="button" onClick={() => window.location.reload()}>Обновить страницу</button>
      </main>
    }
    return this.props.children
  }
}
