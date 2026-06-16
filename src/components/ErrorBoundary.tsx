import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surface to the console; in production this could ship to a tracker.
    // eslint-disable-next-line no-console
    console.error('App crashed:', error, info)
  }

  reset = () => this.setState({ error: null })

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-md p-6 mt-12 panel space-y-3 text-center">
          <h1 className="text-xl font-semibold text-brew-error">
            Something went wrong
          </h1>
          <p className="text-sm text-brew-muted">
            The app hit an unexpected error. You can try again — your wallet
            connection is preserved.
          </p>
          <pre className="text-xs text-brew-muted bg-brew-bg/60 p-2 rounded-lg overflow-auto">
            {this.state.error.message}
          </pre>
          <button onClick={this.reset} className="btn-primary w-full">
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
