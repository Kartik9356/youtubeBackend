import { User } from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";

const auth = async (req, res, next) => {
  try {
    const options = { httpOnly: true, secure: true };
    const accessToken =
      req?.cookies?.accessToken ||
      req.header("Authorization")?.replace("Bearer ", "")?.trim();

    if (!accessToken) {
      throw new ApiError(401, "no token found");
    }

    const decripted_cookie = jwt.verify(
      accessToken,
      process.env.ACCESS_TOKEN_SECRET,
      options
    );

    const user = await User.findById(decripted_cookie._id).select("-password");

    if (!user) {
      throw new ApiError(401, "invalid token");
    }

    req.user = user;
    next();
  } catch (error) {
    throw new ApiError(500, "cookie error");
  }
};

export { auth };
