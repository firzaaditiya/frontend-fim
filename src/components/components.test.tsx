import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../lib/i18n';
import { formatDuration } from '../lib/format';
import { PanelError } from './ui';
import { LiveUptime } from './LiveUptime';

describe('PanelError', () => {
  it('shows the failure as an alert with a working retry button', () => {
    localStorage.setItem('fim_lang', 'en');
    const onRetry = vi.fn();
    render(
      <I18nProvider>
        <PanelError onRetry={onRetry} />
      </I18nProvider>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Failed to load data');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has no retry button without a handler', () => {
    render(
      <I18nProvider>
        <PanelError />
      </I18nProvider>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Gagal memuat data');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('LiveUptime', () => {
  it('keeps counting from the loaded uptime without reloading', () => {
    vi.useFakeTimers({ now: new Date('2026-11-30T08:00:00Z') });
    render(
      <I18nProvider>
        <LiveUptime baseSec={3600} since={Date.now()} />
      </I18nProvider>,
    );
    expect(document.body.textContent).toBe(formatDuration(3600, 'id'));

    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    expect(document.body.textContent).toBe(formatDuration(3600 + 5 * 60, 'id'));
  });

  it('stops its timer when unmounted', () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <I18nProvider>
        <LiveUptime baseSec={0} since={Date.now()} />
      </I18nProvider>,
    );
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
