import { Component, type ReactNode } from 'react'
import { initialLanguage, words } from './language'

export class Boundary extends Component<{ children: ReactNode; close?: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    const t = words[initialLanguage()]
    return <div className="pad" role="alert">
      <p>{t.catalogFailure}</p>
      <button className="primary" onClick={()=>location.reload()}>{t.retry}</button>
      {this.props.close && <button className="row" onClick={this.props.close}>{t.close}</button>}
    </div>
  }
}
