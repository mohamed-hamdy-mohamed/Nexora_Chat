import mongoose from "mongoose";

const connectDB = async (MONGODB_URL: string) => {
  const connect = await mongoose.connect(MONGODB_URL);
  console.log(`MongoDB Connected: ${connect.connection.host}`);
};

export default connectDB;
