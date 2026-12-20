import React from 'react';
import { act } from '@testing-library/react';

// index.js is the entry point: it mounts the app into #root, wrapped in React.StrictMode. The
// StrictMode wrapper matters: it is what runs state updaters twice in development, which is how
// the double-counting bugs in Snake and Pong showed up, so removing it would quietly hide that
// whole class of bug from `npm start`.
afterEach(() => {
  jest.dontMock('react-dom/client');
  // No jest.resetModules() here: it would hand the next require a fresh copy of React that is
  // not the one this file's act() is tied to, so a real mount would never be flushed.
  document.body.innerHTML = '';
});

function loadEntryPoint() {
  jest.isolateModules(() => { require('./index'); });
}

describe('index.js with React DOM replaced by a recorder', () => {
  function recordWhatIsMounted() {
    const render = jest.fn();
    const createRoot = jest.fn(() => ({ render }));
    jest.doMock('react-dom/client', () => ({ __esModule: true, default: { createRoot }, createRoot }));
    document.body.innerHTML = '<div id="root"></div>';
    loadEntryPoint();
    return { render, createRoot };
  }

  test('mounts into the element with id "root"', () => {
    const { createRoot } = recordWhatIsMounted();
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
  });

  test('renders exactly once', () => {
    const { render } = recordWhatIsMounted();
    expect(render).toHaveBeenCalledTimes(1);
  });

  test('renders the App wrapped in React.StrictMode', () => {
    const { render } = recordWhatIsMounted();
    const element = render.mock.calls[0][0];
    expect(element.type).toBe(React.StrictMode);
    // Compared by name: index.js is loaded in an isolated module registry, so it gets its own
    // copy of App, which is not the same function object as one imported here.
    expect(element.props.children.type.name).toBe('App');
  });
});

describe('index.js mounting for real', () => {
  test('puts the whole app on the page', () => {
    document.body.innerHTML = '<div id="root"></div>';
    // Loaded the normal way, not in an isolated registry: an isolated copy would bring its own
    // copy of React, which is not tied to this act() and would never be flushed.
    act(() => { require('./index'); });
    const root = document.getElementById('root');
    expect(root.querySelector('nav')).not.toBeNull();             // the game tabs
    expect(root.textContent).toContain('SNAKE');                  // the default game is showing
    expect(root.querySelector('.stats-bar')).not.toBeNull();      // the stats bar
  });
});
