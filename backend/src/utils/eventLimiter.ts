export const createEventLimiter = (limit: number, windowMs: number) => {
  let count = 0;
  let resetAt = Date.now() + windowMs;

  return () => {
    const now = Date.now();

    if (now >= resetAt) {
      count = 0;
      resetAt = now + windowMs;
    }
    return ++count <= limit;
  };
};
