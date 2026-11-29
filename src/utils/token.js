import jwt from "jsonwebtoken";

const generateAccessToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      email: user.email,
    },
    process.env.ACCESS_TOKEN_SECRET,
    { 
        expiresIn: process.env.ACCESS_TOKEN_EXPIRY
    },
  );

const generateRefreshToken = (user) =>
  jwt.sign(
    { 
        id: user.id
    },
    process.env.REFRESH_TOKEN_SECRET,
    { 
        expiresIn: process.env.REFRESH_TOKEN_EXPIRY
    },
  );

  export {
    generateAccessToken,
    generateRefreshToken
  }