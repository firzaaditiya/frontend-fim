import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { apiErrorInfo, apiErrorMessage } from './errors';
import { I18nProvider, useI18n } from './i18n';

function httpError(status: number, data: unknown, headers: Record<string, string> = {}): AxiosError {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  const response = { status, statusText: '', data, headers, config } as AxiosResponse;
  return new AxiosError('request failed', 'ERR_BAD_RESPONSE', config, {}, response);
}

describe('apiErrorInfo', () => {
  it('treats a non-HTTP error as status 0', () => {
    expect(apiErrorInfo(new Error('boom'))).toEqual({ status: 0, code: null, retryAfterSec: null });
  });

  it('treats a request without response (network down) as status 0', () => {
    const err = new AxiosError('Network Error', 'ERR_NETWORK');
    expect(apiErrorInfo(err)).toEqual({ status: 0, code: null, retryAfterSec: null });
  });

  it('reads the stable backend code', () => {
    expect(apiErrorInfo(httpError(409, { error: 'scan running', code: 'scan_busy' }))).toEqual({
      status: 409,
      code: 'scan_busy',
      retryAfterSec: null,
    });
  });

  it('ignores a body without a string code', () => {
    expect(apiErrorInfo(httpError(500, 'Internal Server Error')).code).toBeNull();
    expect(apiErrorInfo(httpError(500, { code: 42 })).code).toBeNull();
  });

  it('reads Retry-After only when it is a positive number', () => {
    expect(apiErrorInfo(httpError(429, {}, { 'retry-after': '42' })).retryAfterSec).toBe(42);
    expect(apiErrorInfo(httpError(429, {}, { 'retry-after': 'soon' })).retryAfterSec).toBeNull();
    expect(apiErrorInfo(httpError(429, {}, { 'retry-after': '0' })).retryAfterSec).toBeNull();
  });
});

// Renders apiErrorMessage next to the message the dictionary gives for the
// key the mapping is expected to pick, so the test follows the real texts.
function Compare(props: { error: unknown; wantKey: string; vars?: Record<string, string | number> }) {
  const { t, has } = useI18n();
  return (
    <>
      <p data-testid="got">{apiErrorMessage(props.error, t, has, 'audit.exportFailed')}</p>
      <p data-testid="want">{t(props.wantKey, props.vars)}</p>
    </>
  );
}

describe.each(['id', 'en'])('apiErrorMessage (%s)', (lang) => {
  const cases: Array<[string, unknown, string, Record<string, string | number>?]> = [
    ['known backend code', httpError(400, { code: 'invalid_watch_path' }), 'error.invalid_watch_path'],
    ['login limiter with Retry-After', httpError(429, { code: 'login_rate_limited' }, { 'retry-after': '42' }), 'error.login_rate_limited', { seconds: 42 }],
    ['429 without code', httpError(429, {}, { 'retry-after': '7' }), 'error.rate_limited', { seconds: 7 }],
    ['429 without Retry-After falls back to 60 s', httpError(429, {}), 'error.rate_limited', { seconds: 60 }],
    ['network down', new AxiosError('Network Error', 'ERR_NETWORK'), 'error.network'],
    ['unknown code on 403', httpError(403, { code: 'not_a_real_code' }), 'error.forbidden'],
    ['server error', httpError(502, {}), 'error.internal'],
    ['other status uses the caller fallback', httpError(400, {}), 'audit.exportFailed'],
  ];

  it.each(cases)('%s', (_name, error, wantKey, vars) => {
    localStorage.setItem('fim_lang', lang);
    render(
      <I18nProvider>
        <Compare error={error} wantKey={wantKey} vars={vars} />
      </I18nProvider>,
    );
    const want = screen.getByTestId('want').textContent;
    expect(want).not.toBe(wantKey); // the key exists in this language
    expect(screen.getByTestId('got').textContent).toBe(want);
  });
});
