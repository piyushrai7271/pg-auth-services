import bcrypt from "bcrypt";
import ApiError from "../utils/apiError.js";
import ApiResponse from "../utils/apiResponse.js";
import {asyncHandler} from "../middlewares/error.middleware.js";
import { comparePassword,hashPassword } from "../utils/password.js";
import { generateAccessToken, generateRefreshToken } from "../utils/token.js";
import {
  findPasswordHashById,
  updatePasswordAndRevokeRefreshToken,
} from "../models/auth.model.js";
import {
  createUser,
  findUserByEmail,
  findUserById,
  saveRefreshToken,
  rotateRefreshToken,
  clearRefreshToken,
  updateUserProfile
} from "../models/auth.model.js";


// controllers
const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, mobileNumber, bio, password } = req.body;

  if (!fullName || !email || !mobileNumber || !password) {
    throw new ApiError(400, "All required fields must be provided");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await findUserByEmail(normalizedEmail);
  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await createUser({
    fullName: fullName.trim(),
    email: normalizedEmail,
    mobileNumber: mobileNumber.trim(),
    bio: bio?.trim() || null,
    passwordHash,
  });

  const response = new ApiResponse(
    201,
    { user },
    "User registered successfully",
  );

  return res.status(response.statusCode).json(response);
});
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await findUserByEmail(email.trim().toLowerCase());

  if (!user || !(await comparePassword(password, user.password_hash))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  await saveRefreshToken(user.id, refreshToken);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const safeUser = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    mobile_number: user.mobile_number,
    bio: user.bio,
  };

  return res
    .status(200)
    .json(new ApiResponse(200, { user: safeUser }, "Login successful"));
});
const logoutUser = asyncHandler(async (req, res) => {
  await clearRefreshToken(req.userId);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Logout successful"));
});
const refreshTokens = asyncHandler(async (req, res) => {
  const currentRefreshToken = req.cookies?.refreshToken;

  // The middleware also checks this, but the controller needs the token
  // to atomically replace its stored hash.
  if (!currentRefreshToken) {
    throw new ApiError(401, "Refresh token is missing");
  }

  const user = await findUserById(req.userId);

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  const rotated = await rotateRefreshToken(
    user.id,
    currentRefreshToken,
    newRefreshToken,
  );

  if (!rotated) {
    throw new ApiError(401, "Refresh token is invalid or already used");
  }

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie("refreshToken", newRefreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  const safeUser = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    mobile_number: user.mobile_number,
    bio: user.bio,
  };

  return res
    .status(200)
    .json(new ApiResponse(200, { user: safeUser }, "Tokens refreshed successfully"));
});
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ["fullName", "mobileNumber", "bio"];
  const submittedFields = Object.keys(req.body ?? {});

  if (submittedFields.length === 0) {
    throw new ApiError(400, "Provide at least one profile field");
  }

  const unsupportedFields = submittedFields.filter(
    (field) => !allowedFields.includes(field),
  );

  if (unsupportedFields.length > 0) {
    throw new ApiError(
      400,
      `Fields cannot be updated: ${unsupportedFields.join(", ")}`,
    );
  }

  const updates = {};

  if (Object.hasOwn(req.body, "fullName")) {
    if (typeof req.body.fullName !== "string" || !req.body.fullName.trim()) {
      throw new ApiError(400, "Full name must be a non-empty string");
    }
    updates.fullName = req.body.fullName.trim();
  }

  if (Object.hasOwn(req.body, "mobileNumber")) {
    if (
      typeof req.body.mobileNumber !== "string" ||
      !req.body.mobileNumber.trim()
    ) {
      throw new ApiError(400, "Mobile number must be a non-empty string");
    }
    updates.mobileNumber = req.body.mobileNumber.trim();
  }

  if (Object.hasOwn(req.body, "bio")) {
    if (req.body.bio !== null && typeof req.body.bio !== "string") {
      throw new ApiError(400, "Bio must be a string or null");
    }
    updates.bio = req.body.bio === null ? null : req.body.bio.trim();
  }

  const user = await updateUserProfile(req.userId, updates);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { user }, "Profile updated successfully"));
});
const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await findUserById(req.userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { user }, "Current user fetched successfully"));
});
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (
    typeof currentPassword !== "string" ||
    typeof newPassword !== "string" ||
    !currentPassword ||
    !newPassword
  ) {
    throw new ApiError(400, "Current and new passwords are required");
  }

  if (newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters");
  }

  const account = await findPasswordHashById(req.userId);

  if (!account) {
    throw new ApiError(404, "User not found");
  }

  const currentPasswordMatches = await comparePassword(
    currentPassword,
    account.password_hash,
  );

  if (!currentPasswordMatches) {
    throw new ApiError(401, "Current password is incorrect");
  }

  if (await comparePassword(newPassword, account.password_hash)) {
    throw new ApiError(400, "New password must be different");
  }

  const newPasswordHash = await hashPassword(newPassword);

  await updatePasswordAndRevokeRefreshToken(req.userId, newPasswordHash);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Password changed successfully"));
});


export { 
  registerUser,
  loginUser,
  logoutUser,
  refreshTokens,
  updateProfile,
  getCurrentUser,
  changePassword
};
