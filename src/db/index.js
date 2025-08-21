import mongoose from "mongoose";

export default async () => {
  try {
    const link = `mongodb+srv://biradarkartik690:${process.env.DB_PASSWORD}@cluster0.8xk1kvc.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
    const response = await mongoose.connect(link);
    console.log("connected to database");
  } catch (error) {
    console.error("database error : ", error);
  }
};
