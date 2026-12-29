import { Schema, model, models, type Document, type Model } from "mongoose";

export interface IEvent extends Document {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: "online" | "offline" | "hybrid";
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const nonEmptyArrayValidator = {
  validator: (items: string[]): boolean =>
    Array.isArray(items) &&
    items.length > 0 &&
    items.every((item) => typeof item === "string" && item.trim().length > 0),
  message: "Array must contain at least one non-empty string",
};

const EventSchema = new Schema<IEvent>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    overview: {
      type: String,
      required: [true, "Overview is required"],
      trim: true,
    },
    image: {
      type: String,
      required: [true, "Image is required"],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, "Venue is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      trim: true,
    },
    time: {
      type: String,
      required: [true, "Time is required"],
      trim: true,
    },
    mode: {
      type: String,
      required: [true, "Mode is required"],
      enum: {
        values: ["online", "offline", "hybrid"],
        message: "Mode must be online, offline, or hybrid",
      },
      lowercase: true,
      trim: true,
    },
    audience: {
      type: String,
      required: [true, "Audience is required"],
      trim: true,
    },
    agenda: {
      type: [String],
      required: [true, "Agenda is required"],
      validate: nonEmptyArrayValidator,
    },
    organizer: {
      type: String,
      required: [true, "Organizer is required"],
      trim: true,
    },
    tags: {
      type: [String],
      required: [true, "Tags are required"],
      validate: nonEmptyArrayValidator,
    },
  },
  {
    timestamps: true,
  },
);

// Enforce unique slugs at the database level for fast lookups and data integrity.
EventSchema.index({ slug: 1 }, { unique: true });

/**
 * Generates a URL-friendly slug from the event title.
 */
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Validates and normalizes a date string to ISO 8601 date format (YYYY-MM-DD).
 */
function normalizeDate(dateInput: string): string {
  const parsed = new Date(dateInput);
  // Check the input's calendar date separately from any time zone offset.
  const calendarDate = dateInput.match(/^\d{4}-\d{2}-\d{2}(?=$|[Tt\s])/)?.[0];
  if (
    Number.isNaN(parsed.getTime()) ||
    (calendarDate &&
      new Date(calendarDate).toJSON()?.slice(0, 10) !== calendarDate)
  ) {
    throw new Error(`Invalid date format: "${dateInput}"`);
  }
  return parsed.toISOString().split("T")[0];
}

/**
 * Validates and normalizes a time string (12-hour or 24-hour) to 24-hour HH:MM format.
 */
function normalizeTime(timeInput: string): string {
  const match = timeInput.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);

  if (!match) {
    throw new Error(
      `Invalid time format: "${timeInput}". Expected HH:MM or HH:MM AM/PM`,
    );
  }

  let hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();

  if (minutes < 0 || minutes > 59) {
    throw new Error(`Invalid minutes in time: "${timeInput}"`);
  }

  if (period) {
    if (hours < 1 || hours > 12) {
      throw new Error(`Invalid 12-hour value in time: "${timeInput}"`);
    }
    if (period === "PM" && hours !== 12) {
      hours += 12;
    } else if (period === "AM" && hours === 12) {
      hours = 0;
    }
  } else if (hours < 0 || hours > 23) {
    throw new Error(`Invalid 24-hour value in time: "${timeInput}"`);
  }

  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}`;
}

EventSchema.pre("save", function () {
  // Only regenerate the slug when the title is created or modified.
  if (this.isModified("title") || this.isNew) {
    const slug = generateSlug(this.title);
    if (!slug) {
      throw new Error("Unable to generate a valid slug from the event title");
    }
    this.slug = slug;
  }

  // Normalize date to ISO format (YYYY-MM-DD) when created or changed.
  if (this.isModified("date") || this.isNew) {
    this.date = normalizeDate(this.date);
  }

  // Normalize time to 24-hour HH:MM format when created or changed.
  if (this.isModified("time") || this.isNew) {
    this.time = normalizeTime(this.time);
  }
});

// Reuse existing model during Next.js hot reloads to avoid OverwriteModelError.
const Event: Model<IEvent> =
  (models.Event as Model<IEvent> | undefined) ??
  model<IEvent>("Event", EventSchema);

export default Event;
