"use server";

import { Booking } from "@/database";
import connectToDatabase from "../mongodb";

export const createBooking = async ({
  eventId,
  slug,
  email,
}: {
  eventId: string;
  slug: string;
  email: string;
}) => {
  try {
    await connectToDatabase();
    const createdBooking = await Booking.create({ eventId, email });
    const booking = {
      id: createdBooking._id.toString(),
      eventId: createdBooking.eventId.toString(),
      email: createdBooking.email,
      createdAt: createdBooking.createdAt.toISOString(),
      updatedAt: createdBooking.updatedAt.toISOString(),
    };
    return { success: true };
  } catch (error) {
    console.error("Create booking failed", error);
    return { success: false};
  }
};
