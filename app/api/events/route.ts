import { v2 as cloudinary } from "cloudinary";
import { Event } from "@/database";
import { getEvents } from "@/lib/events";
import connectToDatabase from "@/lib/mongodb";
import { Error as MongooseError } from "mongoose";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

const parseStringArray = (value: FormDataEntryValue | null) => {
  if (typeof value !== "string") return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (
      !Array.isArray(parsed) ||
      !parsed.every(
        (item) => typeof item === "string" && item.trim().length > 0,
      )
    ) {
      return null;
    }
    return parsed as string[];
  } catch {
    return null;
  }
};

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const formData = await req.formData();

    const file = formData.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Image file is required" },
        { status: 400 },
      );
    }

    const tags = parseStringArray(formData.get("tags"));
    const agenda = parseStringArray(formData.get("agenda"));

    if (!tags) {
      return NextResponse.json(
        { message: "Tags must be a JSON array of non-empty strings" },
        { status: 400 },
      );
    }

    if (!agenda) {
      return NextResponse.json(
        { message: "Agenda must be a JSON array of non-empty strings" },
        { status: 400 },
      );
    }

    const event = Object.fromEntries(
      [...formData.entries()].filter(([key]) => key !== "image"),
    );

    await new Event({
      ...event,
      image: "pending",
      tags,
      agenda,
    }).validate();

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadResult = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { resource_type: "image", folder: "DevEvent" },
          (error, results) => {
            if (error) return reject(error);
            resolve(results as { secure_url: string; public_id: string });
          },
        )
        .end(buffer);
    });

    if (!uploadResult.secure_url || !uploadResult.public_id) {
      throw new Error("Cloudinary upload returned an invalid response");
    }

    let createdEvent;
    try {
      createdEvent = await Event.create({
        ...event,
        image: uploadResult.secure_url,
        tags,
        agenda,
      });
    } catch (error) {
      try {
        await cloudinary.uploader.destroy(uploadResult.public_id);
      } catch (cleanupError) {
        console.error("Failed to delete uploaded event image:", cleanupError);
      }
      throw error;
    }

    revalidateTag("events", { expire: 0 });

    return NextResponse.json(
      {
        message: "Event created successfully",
        event: createdEvent,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json(
        { message: "Invalid event data", error: error.message },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        message: "Event Creation Failed",
        error:
          error instanceof Error
            ? error.message
            : typeof error === "object" && error !== null && "message" in error
              ? String(error.message)
              : "Unknown",
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const events = await getEvents();

    return NextResponse.json(
      { message: "Events fetched successfully", events },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { message: "Event fetching failed", error: error },
      { status: 500 },
    );
  }
}
