const buildDirectKey = (idA: string, idb: string) => {
  return [idA, idb].sort().join("_");
};

export default buildDirectKey;
