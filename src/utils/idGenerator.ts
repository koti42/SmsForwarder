let counter = 0;

export const generateId = (): string => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000000);
  counter += 1;
  return `${timestamp}-${random}-${counter}`;
};

