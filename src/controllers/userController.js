import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/userModel.js";
import { uploadOnCloudnaty } from "../utils/cloudnary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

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

  console.log(avatarLocal);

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
    await user.save();
  } catch (error) {
    throw new ApiError(500, "internal server error ");
  }

  return res
    .status(201)
    .json(new ApiResponse(201, user, "User registered successfully"));
});

export { registerUser };
