export const connections = new Map<string, number>();

export const isOnline = (userId: string) => {
  return (connections.get(userId) ?? 0) > 0;
};

// Function Return True If User Online  (Device Or Many )
export const userConnected = (userId: string): boolean => {
  const count = (connections.get(userId) ?? 0) + 1;

  connections.set(userId, count);

  return count === 1;
};

// Function Return True If User Offline  (Device Or Many )
export const userDisconnected = (userId: string): boolean => {
  const count = (connections.get(userId) ?? 0) - 1;

  if (count <= 0) {
    connections.delete(userId);
    return true;
  }
  connections.set(userId, count);
  return false;
};
