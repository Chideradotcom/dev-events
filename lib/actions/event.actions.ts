"use server";

import { Booking, Event } from "@/database";
import connectToDatabase from "../mongodb";
import { Types } from "mongoose";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const createBooking = async (
  eventId: string,
  email: string,
): Promise<{ success: true } | { success: false; error: string }> => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[0-9a-fA-F]{24}$/.test(eventId)) {
    return { success: false, error: "Invalid event identity" };
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { success: false, error: "Please provide a valid email address" };
  }

  try {
    await connectToDatabase();
    await Booking.create({
      eventId: new Types.ObjectId(eventId),
      email: normalizedEmail,
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to create booking:", error);
    return {
      success: false,
      error: "Unable to complete your booking. Please try again.",
    };
  }
};

export const getSimilarEventsBySlug = async (slug: string) => {
  try {
    await connectToDatabase();

    const event = await Event.findOne({ slug });

    if (!event) return [];

    return await Event.find({
      _id: { $ne: event._id },
      tags: { $in: event.tags },
    })
      .select("title image slug location date time -_id")
      .lean();
  } catch {
    return [];
  }
};
