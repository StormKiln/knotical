import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; /** change this to clear a caught error, e.g. on navigation */ resetKey?: string }
type State = { error: Error | null; key?: string }

/** Stops a render or lazy-chunk error from unmounting the whole app (a blank white page). */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.key ? null : { error: null, key: props.resetKey }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="quiz-page">
        <div className="q-card" role="alert">
          <h1>Couldn’t load this page</h1>
          <p>Something went wrong, perhaps because the site was updated while it was open. Reloading usually fixes it.</p>
          <button className="btn" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    )
  }
}
