import bcrypt from "bcrypt";

const SALT_ROUNDS = 10;

// Hash a plain-text password
const hashPassword = (password) => {
  if (!password || typeof password !== "string") {
    throw new Error("Password must be a non-empty string");
  }
  return bcrypt.hash(password, SALT_ROUNDS);
};

// Compare a plain-text password with a stored hash
const comparePassword = (password, passwordHash) => {
  if (!password || !passwordHash) {
    return Promise.resolve(false);
  }
  return bcrypt.compare(password, passwordHash);
};

export { 
  hashPassword,
  comparePassword
};
