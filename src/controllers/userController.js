import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/userModel.js";
import { uploadOnCloudnaty } from "../utils/cloudnary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import jwt from "jsonwebtoken";

const options = { httpOnly: true, secure: true };

// methood to get access and refresh toekns
const accessAndRefreshTokeneGenerate = async (id) => {
  try {
    const user = await User.findById(id);
    const accessToken = await user.generateAccessToken();
    const refreshToken = await user.generateRefreshToken();
    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(500, error.message);
  }
};

//register
const registerUser = asyncHandler(async (req, res) => {
  let { userName, fullName, email, password, gender, avatar } = req.body;

  const user = new User({
    fullName,
    userName,
    email,
    password,
  });

  if (
    [fullName, userName, email, password].some((e) => {
      if (e.trim() == "") {
        return false;
      }
    })
  ) {
    throw new ApiError(401, "please fill all fields");
  }

  // cheaking if user already exists
  const cloudUser = await User.findOne({
    $or: [{ userName: userName }, { email, email }],
  });

  if (cloudUser?.userName == userName || cloudUser?.email == email) {
    throw new ApiError(
      402,
      "user already exists with similar User Name or Email"
    );
  }

  const avatarLocal = req.files?.avatar?.[0].path;
  const coverImageLocal = req?.files?.coverImage?.[0].path;

  if (avatarLocal) {
    const ans = await uploadOnCloudnaty(avatarLocal);
    user.avatar = ans.url;
  }

  if (coverImageLocal) {
    const ans = await uploadOnCloudnaty(coverImageLocal);
    user.coverImage = ans.url;
  }

  // saving final user
  try {
    await user.save({ validateBeforeSave: false });
  } catch (error) {
    throw new ApiError(500, "internal server error ");
  }

  return res
    .status(201)
    .json(new ApiResponse(201, user, "User registered successfully"));
});

//login
const loginUser = asyncHandler(async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email });

    if (!email || !password) {
      throw new ApiError(401, "Email and Password are required");
    }
    if (!user) {
      throw new ApiError(401, "User not found");
    }

    const response = await user.isPasswordCorrect(password);
    if (!response) {
      throw new ApiError(401, "wrong password");
    }
    const { accessToken, refreshToken } = await accessAndRefreshTokeneGenerate(
      user._id
    );
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", refreshToken, options)
      .json(
        new ApiResponse(
          201,
          {
            user: [accessToken, refreshToken, user],
          },
          "user loged in sucessfully"
        )
      );
  } catch (error) {
    throw new ApiError(500, "error wwhile login");
  }
});

//logout
const logoutUser = asyncHandler(async (req, res) => {
  try {
    await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          refreshToken: undefined,
        },
      },
      { new: true }
    );

    res
      .status(200)
      .clearCookie("accessToken", options)
      .clearCookie("refreshToken", options)
      .json(new ApiResponse(200, "logout sucessful"));
  } catch (error) {
    throw new ApiError(501, "error while logouting");
  }
});

//refreshToeknGenerator
const refreshToeknGenerator = asyncHandler(async (req, res) => {
  const UserRrefreshToken = req?.cookies?.refreshToken;

  if (!UserRrefreshToken) {
    throw new ApiError(401, "Invalid access!", error);
  }

  const decreptedToken = jwt.verify(
    UserRrefreshToken,
    process.env.REFRESH_TOKEN_SECRET,
    options
  );

  if (!decreptedToken._id) {
    throw new ApiError(401, "Invalid Token!");
  }

  const user = await User.findById(decreptedToken._id);
  if (!user) {
    throw new ApiError(401, "User does Exists !");
  }

  const { accessToken, refreshToken } = await accessAndRefreshTokeneGenerate(
    user._id
  );

  await User.findByIdAndUpdate(user._id, {
    $set: {
      refreshToken: refreshToken,
    },
  });

  res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        201,
        {
          accessToken,
          refreshToken,
          user: {
            userName: user.userName,
            fullName: user.fullName,
            email: user.email,
          },
        },
        "session refreshed successfully"
      )
    );
});

//reset password
const resetPassword = asyncHandler(async (req, res) => {
  const { password, newPassword } = req.body;

  const user = await User.findById(req?.user?._id);
  if (!user) {
    throw new ApiError(401, "invalid passowrd cahnging");
  }

  const userValidater = await user.isPasswordCorrect(password);
  if (!userValidater) {
    throw new ApiError(401, "Worng password");
  }

  user.password = newPassword;
  const newUser = await user.save();
  newUser.password = "";

  if (!newUser) {
    throw new ApiError(401, "Error while saving new password");
  }

  res.status(200).json(
    new ApiResponse(200, "Password change sucessful", {
      user,
    })
  );
});

// reset email and userName full name
const updateUser = asyncHandler(async (req, res) => {
  const { userName, email, fullName } = req.body;
  const user = await User.findById(req.user._id);

  if (
    userName == req.user.userName &&
    email == req.user.email &&
    fullName == req.user.fullName
  ) {
    throw new ApiError(401, "provide updated information");
  }

  if (userName) user.userName = userName;
  if (fullName) user.fullName = fullName;
  if (email) user.email = email;

  const response = await user.save({ validateBeforeSave: false });
  response.password = "";

  if (!response) {
    throw new ApiError(500, "error while saving new information to the server");
  }

  res.status(200).json(new ApiResponse(200, "user updated sucessfully", user));
});

// update avatar
const updateAvatar = asyncHandler(async (req, res) => {
  try {
    const avatar = req?.file?.path;

    const cloudnaryUrl = await uploadOnCloudnaty(avatar);

    if (!cloudnaryUrl.url)
      throw new ApiError(500, "error while uploading image to the cloud");

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          avatar: cloudnaryUrl.url,
        },
      },
      { new: true }
    );

    res.status(200).json(new ApiResponse(200, "avatar update done", user));
  } catch (error) {
    throw new ApiError(500, "error while updating the Avatar");
  }
});

// update cover image
const updateCoverImage = asyncHandler(async (req, res) => {
  try {
    const CoverImage = req?.file?.path;

    const cloudnaryUrl = await uploadOnCloudnaty(CoverImage);

    if (!cloudnaryUrl.url)
      throw new ApiError(500, "error while uploading image to the cloud");

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          coverImage: cloudnaryUrl.url,
        },
      },
      { new: true }
    );

    res.status(200).json(new ApiResponse(200, "cover image update done", user));
  } catch (error) {
    throw new ApiError(500, "error while updating the Avatar");
  }
});

const getUserChainelProfile = asyncHandler(async (req, res) => {
  const { userName } = req.params;
  const channel = await User.aggregate([
    {
      $match: {
        userName: userName?.toLowerCase(),
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        foreignField: "_id",
        localField: "channel",
        as: "subscribers",
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        foreignField: "_id",
        localField: "subscriber",
        as: "subscribedTo",
      },
    },
    {
      $addFields: {
        subscribeersCount: {
          $size: "$subscribers",
        },
        chainelsSubscribedToCount: {
          $size: "$subscribedTo",
        },
        isSubscribed: {
          $cond: {
            if: { $in: [req?.user?._id, "$subscribers.subscriber"] },
            then: true,
            else: false,
          },
        },
      },
    },
    {
      $project: {
        fullName: 1,
        userName: 1,
        subscribeersCount: 1,
        chainelsSubscribedToCount: 1,
        isSubscribed: 1,
        avatar: 1,
        coverImage: 1,
        email: 1,
      },
    },
  ]);
  if (!channel?.length) {
    throw new ApiError(404, "channel not found");
  }

  res
    .status(200)
    .json(new ApiResponse(200, "Channel infornation got", channel));
});

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshToeknGenerator,
  resetPassword,
  updateUser,
  updateAvatar,
  updateCoverImage,
};
