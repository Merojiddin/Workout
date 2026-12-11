import { t } from '../i18n/t'

export function isAuthServiceUnavailable(error) {
  return error?.name === 'AuthRetryableFetchError' ||
    /^(failed to fetch|fetch failed|load failed|networkerror when attempting to fetch resource\.?|network request failed)$/i.test(error?.message ?? '')
}

export function authErrorMessage(error, fallback) {
  if (isAuthServiceUnavailable(error)) return t('auth.serviceUnavailable')
  return error?.message || fallback
}
