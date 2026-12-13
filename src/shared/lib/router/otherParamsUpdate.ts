import { NavigationType } from 'react-router'

/**
 * Marks an address update that changes only its own part, such as `?sort=`. A field that keeps
 * another part, such as the search field with `?q=`, keeps its value on such an update: the
 * update was built from the address of the last render, which may not have the field's last
 * letters yet.
 */
export const OTHER_PARAMS_UPDATE = { otherParamsUpdate: true }

/** True for an update marked with OTHER_PARAMS_UPDATE. Back and Forward never count. */
export function isOtherParamsUpdate(navigationType: NavigationType, state: unknown): boolean {
  return (
    navigationType === NavigationType.Replace &&
    typeof state === 'object' &&
    state !== null &&
    'otherParamsUpdate' in state
  )
}
