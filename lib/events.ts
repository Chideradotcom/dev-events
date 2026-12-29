import { Event, type IEvent } from "@/database";
import connectToDatabase from "@/lib/mongodb";
import { cacheLife } from "next/cache";

export type EventListItem = Pick<
  IEvent,
  "title" | "slug" | "image" | "location" | "date" | "time"
>;

export async function getEvents(): Promise<EventListItem[]> {
  "use cache";
  cacheLife("hours");

  await connectToDatabase();

  return (await Event.find()
    .sort({ createdAt: -1 })
    .lean()) as unknown as EventListItem[];
}
