import { useSyncExternalStore } from "react";

export function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  const get = () => state;

  function set(next: T) {
    if (Object.is(state, next)) return;
    state = next;
    for (const listener of listeners) {
      listener();
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function useStore(): T;
  function useStore<S>(selector: (value: T) => S): S;
  function useStore<S>(selector?: (value: T) => S): T | S {
    if (!selector) {
      return useSyncExternalStore(subscribe, get, get);
    }

    return useSyncExternalStore(
      subscribe,
      () => selector(get()),
      () => selector(get()),
    );
  }

  return { get, set, subscribe, useStore };
}
