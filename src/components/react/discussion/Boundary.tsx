import { Component, type ReactNode } from 'react';

/**
 * Around a part whose code is fetched when it is needed: if it doesn't come (offline, or the site
 * was deployed while the page was open), only that part is missing, not the comments around it.
 */
export class Boundary extends Component<{ instead?: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}
