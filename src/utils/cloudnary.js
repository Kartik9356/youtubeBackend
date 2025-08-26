import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

cloudinary.config({
  cloud_name: process.env.CLOUDNARY_CLOUD_NAME,
  api_key: process.env.CLOUDNARY_API_KEY,
  api_secret: process.env.CLOUDNARY_API_SECRET,
});

const uploadOnCloudnaty = (localPath) => {
  try {
    if (!localPath) return null;

    const response = cloudinary.uploader.upload(localPath, {
      resource_type: "auto",
    });
    console.log("file has been uploaded sucessfull URI : ", response.url);
    return response;
  } catch (error) {}
};

cloudinary.uploader
  .upload("dog.mp4", {
    resource_type: "video",
    public_id: "my_dog",
    overwrite: true,
    notification_url: "https://mysite.example.com/notify_endpoint",
  })
  .then((result) => console.log(result));
