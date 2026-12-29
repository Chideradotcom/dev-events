import { Event, type IEvent } from "@/database";
import connectToDatabase from "@/lib/mongodb";
import { cacheLife, cacheTag } from "next/cache";

export type EventListItem = Pick<
  IEvent,
  "title" | "slug" | "image" | "location" | "date" | "time"
>;

export async function getEvents(): Promise<EventListItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("events");

  await connectToDatabase();

  return (await Event.find()
    .select("title slug image location date time -_id")
    .sort({ createdAt: -1 })
    .lean()) as unknown as EventListItem[];
}
