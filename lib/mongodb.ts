import mongoose, { type Mongoose } from "mongoose";

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

// Extend the globalThis type so we can cache the Mongoose connection across
// Next.js hot reloads in development without using `any`.
const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

// Reuse the existing cache if present, otherwise initialize a fresh one.
const cached: MongooseCache = globalForMongoose.mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!globalForMongoose.mongooseCache) {
  globalForMongoose.mongooseCache = cached;
}

/**
 * Establishes and caches a Mongoose connection to MongoDB.
 *
 * Caching the connection and in-flight promise on `globalThis` prevents
 * creating multiple connections during Next.js hot module replacement (HMR)
 * in development and reuses the connection across serverless invocations.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const mongodbUri = process.env.MONGODB_URI;
  if (!mongodbUri) {
    throw new Error(
      "Please define the MONGODB_URI environment variable in your environment configuration.",
    );
  }

  if (!cached.promise) {
    // Disable Mongoose command buffering so operations fail immediately
    // if the database connection has not been established.
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(mongodbUri, opts);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Clear the cached promise on failure so future calls can retry connecting.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectToDatabase;
