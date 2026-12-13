import { useSyncExternalStore } from 'react';
import { getDiscrete, subscribeDiscrete } from './store';

export function useExperienceMode() {
  return useSyncExternalStore(subscribeDiscrete, () => getDiscrete().mode, () => 'pending' as const);
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribeDiscrete, () => getDiscrete().reducedMotion, () => false);
}

export function useFocusedNode() {
  return useSyncExternalStore(
    subscribeDiscrete,
    () => (getDiscrete().focusNode >= 0 ? getDiscrete().focusNode : getDiscrete().selectedNode),
    () => -1,
  );
}
