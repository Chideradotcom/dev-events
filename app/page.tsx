import EventCard from "@/components/EventCard";
import ExploreBtn from "@/components/ExploreBtn";
import { getEvents, type EventListItem } from "@/lib/events";
import Link from "next/link";

const Page = async () => {
  let events: EventListItem[] = [];
  let loadError = false;

  try {
    events = await getEvents();
  } catch (error) {
    console.error(error);
    loadError = true;
  }

  return (
    <section>
      <h1 className="text-center">
        The Hub for Every Dev <br /> Event You Can&apos;t Miss
      </h1>
      <p className="text-center mt-5">
        Hackathons, Meetups and Conferences, All in One place
      </p>

      <ExploreBtn />
      <div className="mt-20 space-y-7">
        <h3>Featured Events</h3>

        {loadError ? (
          <div role="alert" className="space-y-3">
            <p>We couldn&apos;t load events. Please try again.</p>
            <Link href="/" className="underline">
              Retry
            </Link>
          </div>
        ) : events.length === 0 ? (
          <p>No events found.</p>
        ) : (
          <ul className="events">
            {events.map((event) => (
              <li key={event.title} className="list-none">
                <EventCard {...event} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default Page;
