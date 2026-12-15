/* Full system designs of well-known products: apps everyone uses, AI and ML apps, and computer vision systems.
 * They join PLAN.designQA (see tier1-design.js for the fields) and show on the System design page in their own panel.
 * Extra fields:
 *   app  the product's name, as the panel lists it
 *   grp  "apps" | "ai" | "cv"  (PLAN.appDesignGroups)
 *   rel  ids of related designs and drills (generic versions of the same problem)
 * Extra answer sections: flow (the key flows, step by step) and look (what interviewers look for).
 * Facts about the real products are public (engineering blogs, papers, talks, official help pages); every number
 * marked "assume" is an estimate to practise the math with, not a company figure.
 * New YouTube videos are added to PLAN.designVideos, each checked with YouTube's oEmbed endpoint (title and channel copied from it).
 */
window.PLAN = window.PLAN || {};

PLAN.appDesignGroups = [
  ["apps", "Apps everyone uses", "Messaging, stays, rides, video, photos, streaming and delivery: the classic product questions, answered end to end."],
  ["ai", "AI and ML apps", "Assistants, answer engines, code completion, a For You feed, translation, spam filtering and meeting notes."],
  ["cv", "Computer vision systems", "Face unlock, photo search, camera analytics, checkout-free stores, medical imaging, factory inspection and AR lenses."],
];

Object.assign((PLAN.designVideos = PLAN.designVideos || {}), {
  "m67Mjbx6DMY": ["Hotel Reservation: System Design Interview (Stripe & Amazon Offers)", "TechPrep"],
  "DXpJCh5_KT4": ["Meta system design interview: Design Instagram (with ex-Meta data engineer)", "IGotAnOffer: Engineering"],
  "QmX2NPkJTKg": ["Designing INSTAGRAM: System Design of News Feed", "Gaurav Sen"],
  "CZ3wIuvmHeM": ["Mastering Chaos - A Netflix Guide to Microservices", "InfoQ"],
  "iRhSAR3ldTw": ["System Design of Doordash: Geo-Hashing and WebSockets for Location Based Services", "Gaurav Sen"],
  "NHqdG-aZxOk": ["Google system design interview: Design TikTok (with ex-Google EM)", "IGotAnOffer: Engineering"],
  "c_oEJ14jW8A": ["Design TikTok: System Design Interview (Stripe & Amazon Offers)", "TechPrep"],
  "cRpCygiyn-8": ["Monolith: Real Time Recommendation System With Collision-less Embedding Table [Paper Explained]", "Basant Singh"],
  "bvBBEGcxMBg": ["System Design Interview Prep: Designing ChatGPT's Infrastructure", "Justin"],
  "YLtOGnaczKg": ["System Design Interview: Design Chatgpt or Large Language Model w/ a Senior Software Engineer", "Himanshu Goyal"],
  "zemBW3diXIs": ["GitHub Copilot's Latency Secrets: How They Built Sub-200ms Autocomplete", "InfoQ"],
  "vQ9C-9iv3Zs": ["Advancing code completion with GPT-4o Copilot | GitHub Checkout", "GitHub"],
  "S5t6aYhj6pU": ["Making Things (Amazon) Go", "Inside Amazon"],
  "Lu4szyPjIGY": ["Amazon Go: Origins and a Peek Under the Hood", "Amazon re:MARS"],
  "rsjOspFXwDY": ["The Tech Behind Apple's Face ID", "everything but the code"],
  "g4m6StzUcOw": ["Using An Infrared Camera To Show How Face ID Works", "Insider Tech"],
  "OS5qI9YBkfk": ["Track & Count Objects using YOLOv8 ByteTrack & Supervision", "Roboflow"],
  "4Q3ut7vqD5o": ["Traffic Analysis with YOLOv8 and ByteTrack - Vehicle Detection and Tracking", "Roboflow"],
  "zMWBhBm0gSU": ["Prospects of Deep Learning for Surface Inspection in the Presence of Synthetic Data", "Messe Stuttgart"],
});

PLAN.designQA = PLAN.designQA || [];

/* ---------------------------------------------------------------- apps everyone uses */
PLAN.designQA.push(
  { id: "sw-whatsapp", kind: "sw", grp: "apps", app: "WhatsApp", dom: ["mobile", "dist", "security"], ml: ["trust"], rel: ["sw-chat", "sw-notify", "sw-rtc"],
    t: "WhatsApp: end-to-end encrypted messaging for 2B+ users",
    q: "Design WhatsApp: one-to-one and group chat with sent, delivered and read ticks, offline delivery, media, several linked devices per account, and end-to-end encryption so the server can never read a message.",
    var: [
      [["meta"], "Meta's own product. Expect deep dives on end-to-end encryption with several devices per user, and on the connection layer: WhatsApp's early Erlang/FreeBSD servers each held about 2 million connections (WhatsApp engineering blog, 2012)."],
      [["microsoft", "salesforce", "atlassian"], "Workplace chat (Teams, Slack): the server keeps full history for search and compliance, so it is not end-to-end encrypted; channels with thousands of members change the fan-out."],
      [["apple", "google"], "iMessage and Google Messages (RCS): the same end-to-end encrypted relay, tied to the phone's push service and the operating system."],
    ],
    a: {
      req: [
        "Functional: one-to-one and group chat (groups up to 1,024 members), text, voice notes, photos, video and documents; sent, delivered and read receipts; delivery to users who were offline; a phone plus up to 4 linked devices (WhatsApp's public limits); push notifications; online and last-seen status.",
        "Non-functional: delivery in well under a second when both sides are online; no message lost once the server accepted it; order kept within a chat; end-to-end encryption (the server sees who talks to whom and when, never the content); works on slow, flaky mobile networks with little battery and data.",
        "Out of scope unless asked: voice and video calls, Status (stories), payments, Channels. Say so out loud, then design the core.",
      ],
      scale: [
        "Users: WhatsApp reports more than 2 billion. Assume 1B daily users sending 50 messages each: 50B messages a day ≈ 580K messages/s on average, peaks 2–3× (about 1.5M/s; New Year's Eve is the classic spike).",
        "Connections: assume 30% of daily users are connected at peak, so 300M persistent connections. At about 1M connections per gateway server that is 300 servers at minimum; plan for 1,000+ for headroom and failures.",
        "Storage: the server is a relay. Messages live on the devices; the server keeps a message only until every recipient device has it (WhatsApp keeps undelivered messages encrypted for up to 30 days). Assume 200 bytes per encrypted text with metadata: 50B × 200 B ≈ 10 TB a day flows through, but the queue held at any moment is small (mostly offline devices).",
        "Media: assume 5B media messages a day at 200 KB each ≈ 1 PB a day of encrypted blobs, kept only long enough for recipients to download them. Bandwidth, not storage, drives the media cost.",
      ],
      api: [
        "One long-lived, encrypted connection per device (WhatsApp used a compact XMPP-derived protocol; a WebSocket or MQTT-style protocol is fine to propose). Client → server: send {chat_id, client_msg_id, recipients' ciphertexts, type}; server → client: deliver {envelope, seq}; client → server: ack {seq, delivered | read}.",
        "HTTP for the rest: POST /media → upload URL for the encrypted blob; GET /media/{id}; GET /keys/{user} → each device's identity key, signed pre-key and one one-time pre-key; PUT /keys (upload a fresh batch of one-time pre-keys).",
        "Data: users(user_id, phone, devices[]); devices(device_id, identity_key, pre-keys); groups(group_id, members, admins, version); queue per device (device_id, seq) → envelope {sender, chat_id, msg_id, ciphertext, ts} with a TTL. Partition the queues by device_id in a wide-column store; read pattern is 'give me everything after seq N'.",
      ],
      arch: [
        "Clients ↔ load balancers ↔ chat gateways (stateful, hold the connections) ↔ session registry (device → gateway, in memory, replicated).",
        "Behind the gateways: message router (dedupe, sequence, store, route), per-device offline queues, group service (membership and versions), key distribution service, media service (blob store + CDN), push service (APNs and FCM wake the app), presence service.",
        "All of it is stateless except the gateways (connections) and the stores, so each tier scales on its own and a gateway can die without losing data.",
      ],
      flow: [
        "**Alice sends to Bob.** Alice's phone encrypts the message once per Bob device (and per her own other devices, so they stay in sync), using the Signal-protocol session it has with each device, and sends one envelope with a client_msg_id.",
        "**Server accepts.** The gateway hands it to the router, which drops duplicates by (sender, client_msg_id), appends a copy to each recipient device's queue (durable write), then acks Alice: one grey tick.",
        "**Delivery.** The router looks up Bob's devices in the session registry. Online devices get it pushed over their gateway; offline ones get an APNs/FCM push with no content, which wakes the app to connect and pull.",
        "**Receipts.** Bob's device decrypts and acks; the server deletes the queued copy and sends a 'delivered' receipt to Alice (two grey ticks). When Bob opens the chat his device sends 'read' (blue ticks). Receipts are just small messages on the same path.",
        "**Reconnect.** A device that was offline connects, sends the last seq it acked, and the server streams everything after it, in order.",
        "**Group message.** Each sender has a 'sender key' that every member device received once (over pairwise encrypted sessions). The sender encrypts a group message once with it; the server fans that single ciphertext out to every member device's queue.",
        "**Media.** The phone encrypts the file with a fresh random key, uploads the ciphertext, and sends the key, the file's hash and the blob id inside the end-to-end encrypted message. The server stores a blob it cannot open.",
      ],
      deep: [
        "**End-to-end encryption.** Signal protocol: X3DH key agreement using the pre-keys from the key server, then the Double Ratchet, so every message has a new key (forward secrecy). Every device has its own identity key, so a message to a person is really a message to each of their devices. Users can compare safety numbers (QR code) to detect a key swap.",
        "**Exactly-once feel on an at-least-once system.** Retries are normal on mobile networks, so the client attaches client_msg_id, the server dedupes, and the receiving app dedupes again. Order inside a chat comes from per-queue sequence numbers, not from clocks.",
        "**Millions of idle connections per box.** Event-driven I/O (epoll/kqueue) or lightweight processes (Erlang), a few KB of memory per connection, heartbeats tuned to mobile NAT timeouts. On deploys, drain a gateway slowly and have clients reconnect with jitter so you do not create a reconnect storm.",
        "**Groups.** When a member leaves, every remaining member rotates their sender key so the person who left cannot read new messages. Fan-out cost is members × devices; a 1,024-member group with 2 devices each is 2,048 queue writes per message.",
        "**Presence and last seen.** Very high write rate and low value: update on connect and disconnect plus heartbeats, publish only to users who currently have the chat open, coalesce and rate-limit.",
      ],
      eval: [
        "Delivery latency p50/p99 (accepted → delivered ack), delivery success rate, age and depth of offline queues, connections per gateway, reconnect rate, push delivery rate, crash-free sessions.",
        "Synthetic clients in every region that message each other all day and alarm when the end-to-end time or loss moves.",
      ],
      fail: [
        "Gateway crash: clients reconnect to another gateway with backoff and jitter, then resync from their last acked seq. Nothing is lost because the queue, not the gateway, holds the message.",
        "Queue partition unavailable: the sender's phone keeps the message as pending (the clock icon) and retries; the same client_msg_id makes the retry safe.",
        "Region outage: clients connect to another region; queues are replicated across regions.",
        "A contact reinstalls the app (new identity key): show 'security code changed', build a new session, and re-encrypt messages that were still pending.",
      ],
      trade: [
        "Store until delivered (private, small storage, no server-side search or history) vs keep history on the server (multi-device sync and search like Slack or Telegram cloud chats, but no end-to-end encryption).",
        "Per-device encryption (cost grows with devices, simple trust model) vs one shared key per user (cheaper, harder to revoke a lost device).",
        "Push over a persistent connection (instant, stateful gateways) vs polling (simple, drains battery). Follow-ups: calls (WebRTC with TURN relays), backups (end-to-end encrypted cloud backups, launched 2021), spam and abuse detection using only metadata and user reports, because content is not visible.",
      ],
      look: [
        "You split the connection layer from routing and storage, and explain why a gateway crash loses nothing.",
        "A clear idempotency and ordering story (client_msg_id + per-queue sequence numbers), not timestamps.",
        "Offline delivery, multi-device and group fan-out handled explicitly, with numbers for connections and messages per second.",
        "End-to-end encryption understood well enough to say what the server can and cannot do (no server search, spam fighting from metadata).",
      ],
    },
    wk: ["33", "40"], v: ["FkLAEAcQXcc"], yv: ["cr6p0n0N-VA"], yt: "WhatsApp system design end-to-end encryption multi-device" },

  { id: "sw-airbnb", kind: "sw", grp: "apps", app: "Airbnb", dom: ["ecom", "search", "payments"], ml: ["recsys", "pricing", "trust"], rel: ["sw-booking", "sw-payments", "ml-search-rank"],
    t: "Airbnb: search, availability and booking without double-booking",
    q: "Design Airbnb: guests search stays on a map by place, dates and guests, see a total price, and book; hosts manage listings, calendars and prices. A night must never be sold twice, and payments must be right in many currencies.",
    var: [
      [["airbnb"], "Airbnb's own loop: expect search ranking (their KDD 2018 paper on listing embeddings for search ranking won a best-paper award), calendars, and payments and payouts across currencies."],
      [["google", "amazon"], "The same core appears as 'design a hotel reservation system' (Google Hotels, travel inventory): inventory holds, overbooking policy and price caching."],
      [["stripe", "paypal"], "Payment-heavy version: authorizations, captures, refunds, payouts to hosts and a double-entry ledger."],
    ],
    a: {
      req: [
        "Guests: search by location (map area or place), dates, guests, price and amenities; open a listing (photos, reviews, calendar, full price breakdown); book instantly or request to book (the host has 24 hours to accept); pay; message the host; cancel under the listing's policy; review after the stay.",
        "Hosts: create and edit listings, set the calendar (open, blocked, per-night prices), accept or decline requests, get paid (Airbnb releases payouts about 24 hours after check-in).",
        "Non-functional: never double-book a night (strong consistency on the calendar and bookings); search fast (< 500 ms p99) and allowed to be a few seconds stale; payments exactly once; reviews shown only after both sides write theirs or the window closes (Airbnb's double-blind reviews).",
      ],
      scale: [
        "Listings: Airbnb reports 8M+ active listings. Calendar as one row per listing-night for a year: 8M × 365 ≈ 3B rows; as a 365-bit bitmap per listing it is only 8M × 46 B ≈ 370 MB, small enough to keep in the search tier.",
        "Searches: assume 100M a day ≈ 1,200 QPS on average and 5K QPS at peak, each scoring hundreds to thousands of candidates.",
        "Bookings: assume 1.5M nights booked a day ≈ 400K bookings a day ≈ 5 writes/s on average. The write rate is tiny; the problem is correctness under contention (two guests, same nights, same second), not throughput.",
        "Photos: assume 8M listings × 25 photos × 4 sizes × 300 KB ≈ 240 TB in blob storage, served through a CDN.",
      ],
      api: [
        "GET /search?bbox=…&checkin&checkout&guests&price_min&price_max&amenities&cursor → listing cards with total price and map pins.",
        "GET /listings/{id}; GET /listings/{id}/availability?from&to; POST /bookings {listing_id, checkin, checkout, guests, payment_method, idempotency_key} → {booking_id, status}; POST /bookings/{id}/cancel; host: PUT /listings/{id}/calendar {dates, available, price}.",
        "Tables: listings(id, host_id, lat, lng, s2_cell, attributes, base_price, rules); calendar(listing_id, night, status open|blocked|held|booked, price, booking_id, hold_expires) with primary key (listing_id, night); bookings(id, listing_id, guest_id, checkin, checkout, status, amount, currency, idempotency_key); payments(id, booking_id, state, processor_ref); reviews(booking_id, author, rating, text, published_at).",
        "Shard calendar and bookings by listing_id: every night of one booking sits on one shard, so the booking is a single-shard transaction.",
      ],
      arch: [
        "Clients → API gateway → Search service (geo + filters + availability + ML ranking over a search index sharded by region), Listing service (SQL source of truth; changes flow to the index by change data capture), Pricing service (nightly price × nights + cleaning fee + service fee + taxes, currency conversion), Booking service (owns calendar writes, SQL with transactions), Payment service (processor calls, ledger, payouts), Messaging, Reviews, Notifications.",
        "An event bus carries booking and calendar events to the search index (availability bitmaps), emails, analytics and payouts. Photos sit in blob storage behind a CDN.",
      ],
      flow: [
        "**Search.** Map viewport → S2 cells (or geohash prefixes) → candidate listings from the index that pass the filters (guests, price, amenities).",
        "**Availability filter.** AND each candidate's availability bitmap over the requested nights; the bitmaps may be seconds stale, which is fine because booking checks again.",
        "**Rank.** An ML model ranks the survivors (booking probability: price, quality, distance, guest's past behaviour, listing embeddings) and the Pricing service computes the exact total for the top page.",
        "**Reserve.** One transaction on the listing's shard: lock the night rows (SELECT … FOR UPDATE), require all to be open, mark them held with a 10–15 minute expiry, insert the booking as pending_payment, commit.",
        "**Pay.** Authorize the card with the idempotency key. Success → nights booked, booking confirmed (capture now, or after host approval for request-to-book). Failure or timeout → release the hold.",
        "**After.** Events notify host and guest, update the search bitmap, and schedule the host payout for about 24 hours after check-in.",
      ],
      data: ["Search logs (impressions, clicks, booking requests, bookings, host rejections), listing attributes and photos, prices, reviews. The label that matters is a booking, not a click."],
      model: ["Learning-to-rank on booking outcomes, with listing embeddings learned from search sessions (Airbnb's KDD 2018 paper) for personalization and 'similar listings'. New listings get an exploration boost so they can collect data."],
      deep: [
        "**No double booking.** Row locks on (listing, night) inside one transaction; or a unique constraint on (listing_id, night) in a booked_nights table, so inserting all nights fails atomically if any already exists. A Redis lock alone is not enough: locks expire and processes pause.",
        "**Search vs truth.** The index is eventually consistent; the Booking service is the only place that decides. When a guest picks a night that was just taken, fail kindly and suggest similar listings.",
        "**Holds.** Holding at 'Reserve' is fair to the guest who is paying, but blocks others: keep holds short and expire them with a sweeper job, and never charge without a confirmed hold.",
        "**Money.** Amounts in minor units with a currency code; lock the exchange rate when the guest books; show the same total at checkout that search showed; payments as a state machine (authorized → captured → paid out → refunded) recorded in a double-entry ledger and reconciled daily with the processor's reports.",
        "**Geo index.** S2 or geohash cells for viewport queries; in dense cities ranking matters more than distance; flexible dates and 'anywhere' searches widen the candidate set and need caching.",
      ],
      eval: [
        "Search latency p99, zero-result rate, search → booking conversion, booking failures by reason (availability race, payment decline), index freshness lag.",
        "Double bookings must be zero: run a nightly audit that scans for overlapping confirmed bookings and pages someone if it finds one. Ranking changes go through A/B tests on bookings, with host-side guardrails (host cancellations, response rates).",
      ],
      fail: [
        "Payment processor slow or down: short holds, retries with the same idempotency key, 'pending' state shown to the guest.",
        "Charge succeeded but the booking write failed: an outbox table plus a reconciliation job either completes the booking or refunds.",
        "Booking database failover: synchronous replication for the bookings shard so no confirmed booking is lost; search keeps serving from the index.",
      ],
      trade: [
        "Hold nights at 'Reserve' (fair, blocks others) vs check only at payment (more races and angry guests).",
        "Strong consistency for calendar and bookings vs eventually consistent search; availability bitmaps in the index vs asking the calendar service live for every result (accurate but slow).",
        "Instant Book (higher conversion) vs host approval (host control, slower). Follow-ups: dynamic pricing suggestions for hosts, fraud and fake listings, long stays and monthly discounts.",
      ],
      look: [
        "You find the real hard part (correct reservations under concurrency, plus money) instead of spending the time on the search page.",
        "Clear consistency boundaries: eventual for search, strong for bookings, with a re-check at the boundary.",
        "A clean calendar data model, idempotency keys, and numbers that show reads are huge and writes are small.",
      ],
    },
    wk: ["33", "40", "56"], v: ["FkLAEAcQXcc", "XSh40oNcL3c"], yv: ["m67Mjbx6DMY", "fhdPyoO6aXI", "dQXdSxn7d1g"], yt: "Airbnb system design booking availability double booking" },

  { id: "sw-uber", kind: "sw", grp: "apps", app: "Uber", dom: ["maps", "dist", "mobile"], ml: ["pricing", "forecast", "fraud"], rel: ["sw-dispatch", "ml-eta", "ml-pricing", "sw-maps"],
    t: "Uber: live locations, matching, surge pricing and trips",
    q: "Design Uber: riders request a ride and get a price and pickup time up front; nearby drivers get offers; the rider watches the car arrive; the trip is priced and paid at the end. Hundreds of thousands of drivers send their location every few seconds.",
    var: [
      [["uber"], "Uber's own loop. Public pieces worth naming: H3 (their open-source hexagonal geo index), DeepETA (a transformer that corrects the routing engine's ETA), switchback experiments for marketplace changes."],
      [["waymo", "tesla"], "Robotaxi version: the fleet is yours, so matching also decides charging, cleaning and repositioning; vehicle telemetry replaces the driver app."],
      [["google"], "Google Maps side of the problem: routing on the road graph, live traffic and ETA accuracy."],
    ],
    a: {
      req: [
        "Rider: price estimate and pickup ETA before requesting, request (pickup, drop-off, product), see the matched driver and car move live, cancel, pay automatically, rate.",
        "Driver: go online and offline, send location every few seconds, receive offers with a short timeout, accept, navigate, start and end the trip, get paid.",
        "Non-functional: match within seconds; location ingest at very high write rates where the latest point is all that matters; a driver is never on two trips; trips and payments consistent; each city keeps working if another city's shard fails.",
      ],
      scale: [
        "Trips: Uber reports over 11 billion trips a year, about 30M a day ≈ 350 requests/s on average, a few thousand per second at peaks (Friday night, New Year).",
        "Locations: assume 1M drivers online at peak, one update every 4 s ≈ 250K writes/s. At 100 bytes each that is 25 MB/s to ingest; history for analytics ≈ 2 TB a day to cold storage, but the hot set is just the latest point per driver (1M × 100 B = 100 MB).",
        "Offers: each request may try 1–3 drivers before one accepts, so offers are a few times the request rate.",
      ],
      api: [
        "Driver: POST /drivers/location {lat, lng, heading, speed, ts} (or over the persistent connection), POST /drivers/status {online|offline}, POST /offers/{id}/accept.",
        "Rider: POST /estimates {pickup, dropoff, product} → {price, eta, quote_id, expires_at}; POST /rides {quote_id, payment_method, idempotency_key} → ride_id; GET /rides/{id} plus live pushes; POST /rides/{id}/cancel.",
        "Data: drivers(id, vehicle, status); in-memory location index (H3 cell → available driver ids; driver → lat, lng, ts); rides(id, rider, driver, status, pickup, dropoff, quote, timestamps) in a strongly consistent store; trip_events (append-only); payments.",
      ],
      arch: [
        "Apps ↔ API gateway + persistent connection layer for pushes. Location service (ingest, latest-position index sharded by city/region, stream to analytics). Dispatch service (per region; matching). ETA service (road-graph routing + ML correction). Pricing service (fares, surge per cell). Trip service (trip state machine). Payment service. Notification service.",
        "A stream processor (Kafka + Flink style) computes per-cell supply and demand every minute for surge and for forecasting; a maps platform provides routing and traffic.",
      ],
      flow: [
        "**Estimate.** Pricing asks ETA for the route time and distance and reads the surge multiplier of the pickup cell; returns an upfront price with a signed quote that expires in a few minutes.",
        "**Request.** Trip service creates the ride (status requested) idempotently, so a double tap does not create two rides.",
        "**Find candidates.** Dispatch reads available drivers in the pickup's H3 cell and its neighbour rings, then ranks them by road ETA (not straight-line distance), heading and whether they are finishing a trip nearby.",
        "**Offer and accept.** Offer the best driver with a ~15 s timeout. Accept = compare-and-set the driver's state from available to assigned in the dispatch shard; if it fails, the driver was taken, so move to the next candidate.",
        "**Live trip.** Driver locations stream to the rider through the push channel; the trip state machine moves accepted → arrived → on_trip → completed.",
        "**Close.** Final fare (upfront or metered), charge the card with an idempotency key, pay the driver, collect ratings.",
      ],
      deep: [
        "**Geo index.** H3 hexagons: every neighbour is the same distance away, and k-ring search grows the area in clean rings. On each ping, move the driver between cells; ignore out-of-order pings by timestamp. Shard by region so each dispatch shard is mostly self-contained.",
        "**Matching.** Greedy (best driver for this request now) is simple and fast. Batched matching (collect requests for a couple of seconds, solve an assignment problem minimizing total pickup time) is better for the whole city at peak. Pooling adds route constraints.",
        "**One trip per driver.** The driver's state has a single owner (the dispatch shard) and changes only by compare-and-set; offers carry a version so a late accept cannot override.",
        "**Surge.** Per cell and minute: demand (requests, app opens) vs supply (idle drivers), smoothed over time and space and capped; the quote locks the price the rider saw.",
        "**ETA.** Routing on the road graph (contraction hierarchies for speed) plus live traffic, then an ML model predicts the residual error; ETA quality drives matching, pricing and rider trust.",
      ],
      eval: [
        "Time to match p50/p95, request fulfilment rate, pickup ETA error, cancellations by rider and driver, driver utilization, location lag, surge coverage, per-city dashboards.",
        "Marketplace changes are tested with switchback experiments (randomize by city and time slice), because riders and drivers in one market affect each other and break user-level A/B tests.",
      ],
      fail: [
        "A dispatch shard dies: a replica takes over and rebuilds the latest-position index from the location stream within seconds.",
        "Driver loses signal mid-trip: the trip continues on its last state; the phone buffers GPS points and uploads them later so the fare is still right.",
        "Payment fails at the end: the trip completes, payment retries, the account is flagged if it keeps failing.",
      ],
      trade: [
        "Greedy vs batched matching (latency vs city-wide efficiency); in-memory geo index (fast, rebuildable from the stream) vs a database; strong consistency for driver and trip state vs best effort for locations.",
        "Upfront pricing (certainty for the rider, risk on detours) vs metered fares. Follow-ups: scheduled rides, airport queues, fraud (GPS spoofing, fake trips), Uber Eats reusing the same dispatch.",
      ],
      look: [
        "You separate the high-volume location stream from the transactional trip state.",
        "A real geo index with neighbour search, and a clear story for never double-assigning a driver.",
        "Realistic numbers, and marketplace thinking: matching trade-offs, surge, and why experiments need switchbacks.",
      ],
    },
    wk: ["33", "40"], v: ["FkLAEAcQXcc", "l-2m6YXlEjM"], yv: ["lsKU38RKQSo", "dQXdSxn7d1g"], yt: "Uber system design H3 dispatch surge pricing" },

  { id: "sw-youtube", kind: "sw", grp: "apps", app: "YouTube", dom: ["media", "dist", "web"], ml: ["recsys", "trust"], rel: ["sw-video", "sw-cdn", "ml-stream-recs"],
    t: "YouTube: upload, transcode and stream video to billions",
    q: "Design YouTube: creators upload videos of any length; viewers anywhere start playback in under two seconds on any network, with search, recommendations, comments, likes and view counts.",
    var: [
      [["google"], "Google's own product: expect the transcoding pipeline, the CDN (Google Global Cache sits inside ISPs), sharded MySQL (YouTube built Vitess, now open source) and Content ID."],
      [["netflix"], "Netflix is a small catalog of professional titles pushed to its CDN ahead of time; YouTube is a huge stream of user uploads, so the upload pipeline, moderation and the long tail dominate."],
      [["bytedance", "snap"], "Short video: small files, feed-first discovery, and preloading the next videos matters more than seeking inside long ones."],
    ],
    a: {
      req: [
        "Creators: resumable upload of large files (GBs, hours), title and description, visibility, thumbnails; processing status; analytics.",
        "Viewers: fast start, adaptive quality on any network, seek, captions; search, home feed and recommendations, subscriptions, likes, comments, view counts.",
        "Platform: copyright matching (Content ID) and policy checks before or soon after publishing.",
        "Non-functional: playback start < 2 s, rare rebuffering, uploads never lost, watch path highly available, counts and likes eventually consistent.",
      ],
      scale: [
        "Uploads: YouTube has said more than 500 hours of video are uploaded every minute ≈ 720K hours a day. Assume ≈ 5 GB per hour across all renditions: ≈ 3.6 PB of new encoded video a day.",
        "Watching: YouTube has said viewers watch over a billion hours a day. At 2 Mbps average that is 1e9 h × 3,600 s × 2 Mb/s ≈ 900 PB a day ≈ 80+ Tbps on average. This number is why the design is mostly a CDN.",
        "Metadata reads (video pages, comments) are far smaller in bytes but huge in QPS; cache them aggressively.",
      ],
      api: [
        "POST /uploads → upload_id + resumable session URL; PUT /uploads/{id} with byte ranges; POST /videos {upload_id, title, description, visibility} → video_id, status processing.",
        "GET /videos/{id} (metadata); GET /videos/{id}/manifest (DASH or HLS: the renditions and their segment URLs on the CDN); POST /views (batched events); POST /videos/{id}/like; GET /videos/{id}/comments?cursor.",
        "Data: videos(id, channel_id, title, status uploading|processing|ready|blocked, duration, renditions); segments in blob storage at /video/{id}/{rendition}/{n}; channels; subscriptions; comments sharded by video_id; counters (sharded).",
      ],
      arch: [
        "Upload path: client → upload service → raw blob storage → job queue → processing DAG (validate, split at keyframes, transcode chunks in parallel into a ladder of resolutions and codecs, thumbnails, captions by speech recognition, Content ID fingerprints, policy classifiers) → segments and manifests in blob storage → status ready → notify subscribers.",
        "Watch path: client → metadata API (cached) → CDN edge (segments) → regional origin shield → blob storage. Side systems: search index, recommendations, comment service, view-count pipeline.",
      ],
      flow: [
        "**Upload.** The client uploads in chunks; after a network drop it asks for the last byte received and resumes.",
        "**Process.** The file is split at keyframes; hundreds of workers transcode chunks in parallel (YouTube also uses its own video-coding chips); an assembler writes segments and manifests.",
        "**Publish fast.** Make a low-resolution rendition first so the video is watchable within minutes; add higher resolutions and expensive codecs (VP9, AV1) later, and spend the most encoding effort on videos that get popular.",
        "**Checks.** Content ID compares fingerprints with rights holders' references (block, monetize or track, per their policy); classifiers flag policy violations for review.",
        "**Play.** The player fetches the manifest, its adaptive-bitrate logic picks a rendition from measured throughput and buffer level, and fetches 2–6 s segments from the nearest edge; a cache miss goes to the origin shield, then storage.",
        "**Count.** View events are batched to an analytics stream; the public counter updates after spam filtering.",
      ],
      deep: [
        "**Transcoding as a DAG of idempotent tasks.** Chunk-level parallelism makes long videos fast; outputs are written under deterministic names so a retried task cannot corrupt anything. Encode once, serve millions of times, so spend more compute on popular videos.",
        "**CDN.** Popular videos live at the edge and inside ISPs; the long tail is served from regional caches. Request coalescing at the origin shield stops a viral video's first cache misses from stampeding storage. Pre-warm for premieres.",
        "**Adaptive bitrate.** Throughput-based, buffer-based (BOLA) or hybrid algorithms; short segments adapt faster but cost more requests; tune for start time and rebuffering, not peak quality.",
        "**Metadata at scale.** Shard MySQL behind a proxy (Vitess) by video or channel id; cache hot rows; comments as their own sharded service.",
        "**View counts.** Dedupe per viewer and session within a window, aggregate in a stream processor into sharded counters, filter bots before the public number moves.",
      ],
      eval: [
        "Video start time, rebuffering ratio, average delivered bitrate, playback failures, upload success rate, upload → ready time p50/p95, CDN hit ratio, cost per hour served.",
        "Player and ABR changes are A/B tested on watch time and rebuffering.",
      ],
      fail: [
        "Transcode worker dies: the chunk task retries elsewhere (idempotent outputs).",
        "Storage region lost: objects are replicated across regions. CDN edge down: DNS/anycast sends clients to the next edge.",
        "Corrupt encode: validate segments (checksums, decode test) before flipping status to ready.",
        "Viral spike: request coalescing plus origin shield; the long tail stays on cheaper tiers.",
      ],
      trade: [
        "More renditions and codecs (better quality and lower egress) vs encode cost and storage; AV1 only for popular videos.",
        "Pre-transcode everything vs just-in-time packaging of segments; eventual consistency for counts and likes vs exact numbers.",
        "Follow-ups: live streaming (real-time transcode, low-latency HLS, latency vs stability), Shorts, and recommendations as their own system.",
      ],
      look: [
        "Separate upload, processing and watch paths, each with its own scaling story.",
        "The egress math, and a CDN design that follows from it.",
        "Resumable upload, an async pipeline with idempotent workers, adaptive bitrate understood, and metadata sharding.",
      ],
    },
    wk: ["33", "40", "56"], v: ["FkLAEAcQXcc", "WK_Nr4tUtl8", "qHNlmSnxal0"], yv: ["IUrQ5_g3XKs", "gV_z0uG8_uo"], yt: "YouTube system design upload transcoding adaptive bitrate CDN" },

  { id: "sw-instagram", kind: "sw", grp: "apps", app: "Instagram", dom: ["mobile", "media", "dist"], ml: ["recsys", "trust"], rel: ["sw-feed", "sd-recsys", "ml-notif"],
    t: "Instagram: photo and video posts with a ranked home feed",
    q: "Design Instagram: users post photos and videos, follow others, and open a home feed that mixes posts from people they follow with recommended posts, ranked; plus likes, comments and 24-hour stories.",
    var: [
      [["meta"], "Meta's own product: expect the fan-out debate (celebrity accounts), ID generation and sharding, and how ranking predicts likes, comments, shares and time spent."],
      [["pinterest", "snap", "bytedance"], "Pinterest boards, Snapchat Stories, TikTok: the same media pipeline; the feed leans more on recommendations than on the follow graph."],
      [["linkedin"], "LinkedIn feed: same fan-out problem, with a professional graph and stricter quality ranking."],
    ],
    a: {
      req: [
        "Post photos and videos (carousels) with captions; follow and unfollow; home feed (followed accounts + recommended posts, ranked); likes, comments, shares; stories that expire after 24 hours; notifications; profiles.",
        "Non-functional: feed opens in < 500 ms, new posts reach followers within seconds to a minute, uploads never lost, media loads fast worldwide, counts can be slightly stale.",
      ],
      scale: [
        "Users: Meta reported 2B monthly Instagram users (2022). Assume 500M daily users who open the feed 10 times a day: 5B feed loads ≈ 58K QPS average, ~150K at peak.",
        "Posts: assume 100M a day ≈ 1,200/s. Media: 100M × 4 sizes × 500 KB ≈ 200 TB a day of new blobs.",
        "Fan-out: followers are heavy-tailed (the top accounts have hundreds of millions of followers). One celebrity post pushed to 500M feeds is 500M writes, which is why you do not push for them.",
      ],
      api: [
        "POST /media (resumable) → media_id; POST /posts {media_ids, caption, idempotency_key}; GET /feed?cursor → ranked posts; POST /posts/{id}/like; POST /posts/{id}/comments; POST /users/{id}/follow; GET /stories/tray.",
        "Data: users; follows stored twice (followers of X, and who X follows), sharded by user; posts(id, user_id, media keys, caption, ts) sharded by user; feed cache per user (list of post ids, capped); likes(post_id, user_id) + counters; comments.",
        "IDs: Instagram's published scheme packs 41 bits of milliseconds, 13 bits of logical shard id and 10 bits of sequence into 64 bits, generated inside the database shard: sorted by id means sorted by time, and the id tells you the shard.",
      ],
      arch: [
        "Upload service → blob storage + CDN; media processing (resize, transcode); post service (sharded PostgreSQL, Instagram's long-time choice, with Cassandra for some high-write data); graph service; fan-out workers fed by a queue; feed service (feed cache in Redis/Memcache-style stores, merges pushed and pulled candidates, calls ranking); ranking service; counters; notifications; stories store with a 24-hour TTL.",
      ],
      flow: [
        "**Post.** The app uploads media (resumable) → processing makes sizes and video renditions → the post row is written with a time-sortable id.",
        "**Fan-out on write.** A queue job pushes the post id into each follower's feed list (capped at ~500–1,000 ids), but only for authors under a follower threshold, and only for followers who were active recently.",
        "**Celebrities.** No fan-out. Their recent posts are fetched when a follower opens the feed (fan-out on read).",
        "**Feed open.** Candidates = pushed ids + recent celebrity posts + recommended posts from accounts you do not follow.",
        "**Rank.** A light model trims thousands to hundreds; a heavy multi-task model predicts like, comment, share, save, time spent and 'see less'; a weighted sum orders them; rules add diversity, remove duplicates and insert ads.",
        "**Hydrate and return.** Fetch post objects and counts from caches, return a page and a cursor, and let the app prefetch the next media.",
      ],
      deep: [
        "**Hybrid fan-out.** Push for normal authors (fast reads), pull for heavy authors (no write storms); skip inactive followers and build their feed when they come back.",
        "**Sharding.** By user id; follows stored in both directions so both 'followers of' and 'following' are single-shard reads; hot keys (celebrities) get extra caching and replicas.",
        "**Counters.** Like counts via sharded counters or stream aggregation; show '1.2M' rather than an exact number for huge posts.",
        "**Media.** Several sizes per photo, modern formats, CDN everywhere, prefetch on good networks.",
        "**Ranking.** Instagram has said each surface (Feed, Stories, Explore, Reels) has its own ranking that predicts the probability of actions such as liking, commenting, sharing and tapping the profile; integrity filters run before ranking.",
      ],
      eval: [
        "Feed latency p99, freshness (post → visible in followers' feeds), fan-out queue lag, cache hit ratio.",
        "Engagement (time spent, meaningful interactions) in A/B tests, with guardrails on hides, reports, and well-being surveys.",
      ],
      fail: [
        "Fan-out backlog after a burst: switch more authors to pull until the queue drains.",
        "Feed cache lost: rebuild from the follow list and recent posts (slower cold path).",
        "Ranking times out: fall back to recent posts in time order.",
        "Media CDN trouble: serve lower resolutions or from another CDN.",
      ],
      trade: [
        "Push vs pull vs hybrid (read latency vs write amplification); storing feed lists (memory) vs computing on every open (CPU and latency).",
        "Ranked vs chronological feed (engagement vs user control; Instagram offers both). Follow-ups: Explore and Reels recommendations, stories, spam and fake accounts.",
      ],
      look: [
        "Hybrid fan-out justified with numbers, and the celebrity problem handled.",
        "ID generation and sharding explained, a separate media pipeline, and a ranking funnel (candidates → light → heavy → rules).",
        "Caching layers and graceful degradation when parts fail.",
      ],
    },
    wk: ["33", "40", "56"], v: ["FkLAEAcQXcc", "7_E4wnZGJKo", "QRis9HgyuR0"], yv: ["DXpJCh5_KT4", "QmX2NPkJTKg", "Qj4-GruzyDU"], yt: "Instagram system design news feed fan-out" },

  { id: "sw-netflix", kind: "sw", grp: "apps", app: "Netflix", dom: ["media", "cloud", "dist"], ml: ["recsys", "exp"], rel: ["sw-video", "sw-cdn", "ml-stream-recs", "ml-exp"],
    t: "Netflix: streaming a catalog worldwide from its own CDN",
    q: "Design Netflix: members browse a personalized home page and press play on any device; playback starts fast and rarely rebuffers, at peak evening load in every country, and the service keeps working when parts of it fail.",
    var: [
      [["netflix"], "Netflix's own loop: expect Open Connect (its own CDN appliances inside ISPs, filled overnight), resilience (Chaos Monkey, region evacuation), per-title encoding and A/B testing everything."],
      [["amazon", "apple", "google"], "Prime Video, Apple TV+, YouTube TV: same streaming core; live sports add huge synchronized spikes and a latency target."],
      [["spotify"], "Audio version: smaller files, offline downloads, and personalization of playlists instead of rows."],
    ],
    a: {
      req: [
        "Browse a personalized home page (rows of titles with artwork), search, title pages; play with adaptive quality on TVs, phones and browsers; subtitles and audio tracks; resume across devices; profiles; downloads for offline viewing; DRM.",
        "Non-functional: very high availability for play (the one thing that must work), start < 2 s, few rebuffers, global, cost per hour streamed. The catalog changes slowly, unlike YouTube.",
      ],
      scale: [
        "Members: Netflix reported over 300M paid memberships (2025). Assume 15–20M concurrent streams at the evening peak at 5 Mbps average: 20M × 5 Mbps = 100 Tbps of egress.",
        "Catalog: assume 15–20K titles, each encoded into a ladder of bitrates × codecs plus audio and subtitle tracks: hundreds of files per title, a few PB in total. Egress, not storage, is the problem.",
      ],
      api: [
        "GET /home?profile → rows; GET /titles/{id}; POST /playback/start {title_id, device_capabilities} → manifest + DRM license URL + a ranked list of CDN appliance URLs for this client; POST /playback/heartbeat {position, qoe}; POST /license (DRM).",
        "Data: members, profiles, viewing history (profile, title, position, ts) in a wide-column store (Netflix runs Cassandra at scale), title metadata, encoded assets per title, entitlements, A/B test allocations.",
      ],
      arch: [
        "Control plane on AWS (Netflix moved fully to AWS by 2016): an API gateway (Zuul), microservices for personalization, playback, licensing and billing, EVCache (Memcached-based) caches, Cassandra, a Kafka-based event pipeline.",
        "Data plane: Open Connect, Netflix's CDN of appliances placed inside ISPs and at internet exchanges and filled during off-peak hours with what is predicted to be watched; a steering service picks the best appliances per client.",
        "Encoding pipeline: per-title and shot-based encoding into AVC, HEVC, VP9 and AV1 ladders, measured with VMAF (Netflix's open-source perceptual quality metric).",
      ],
      flow: [
        "**Home page.** Personalization services build rows and pick the artwork for each title (Netflix personalizes artwork too); the result is cached per profile.",
        "**Press play.** Playback checks entitlement and the device's codecs, DRM and resolution; returns the manifest, license info and a ranked list of appliances (by the client's network and ISP, which appliances hold the files, and their health).",
        "**Stream.** The client fetches segments from the first appliance, adapts bitrate, and fails over to the next URL on errors.",
        "**Heartbeats.** Position (for resume on any device) and quality metrics (bitrate, rebuffers, errors) flow back to the control plane.",
        "**Overnight fill.** A popularity forecast decides which files go to which appliances; the fill runs off-peak so it never competes with viewers.",
      ],
      deep: [
        "**Push-filled CDN.** A small, predictable catalog makes it possible to place files before anyone asks, so most traffic never crosses the internet backbone; ISPs get appliances for free because it saves them transit.",
        "**Resilience.** Timeouts, bulkheads, circuit breakers (Hystrix-style) and fallbacks: if personalization is down, show popular rows; if one region fails, shift all traffic to the others (Netflix runs active-active across AWS regions and practises evacuating one). Chaos Monkey kills instances in production so failure handling is always tested.",
        "**Encoding.** Per-title (and per-shot) ladders: a cartoon needs fewer bits than an action film for the same VMAF, so each title gets its own bitrate ladder; bits saved are egress saved.",
        "**Viewing history at scale.** Very high write rate (heartbeats) and recency-heavy reads → wide-column store, with old history compacted into summaries.",
        "**Experimentation.** Almost every change (rows, artwork, encodes, player logic) is an A/B test on retention and streaming hours, with quality-of-experience guardrails.",
      ],
      eval: [
        "Stream starts per second (Netflix's headline health metric), start time, rebuffer rate, delivered VMAF, play failures, share of traffic served from appliances inside ISPs.",
        "Canary analysis on every deploy (Kayenta, open-sourced with Google) and automated rollback.",
      ],
      fail: [
        "AWS region lost: shift traffic to the other regions.",
        "Appliance down: the client fails over to the next URL in its list.",
        "Personalization down: fall back to unpersonalized popular rows.",
        "License servers overloaded: cache licenses longer and rate-limit.",
        "Bad deploy: canary catches it, automated rollback.",
      ],
      trade: [
        "Own CDN (cost and control, needs ISP partnerships) vs buying from commercial CDNs; proactive fill vs on-demand caching.",
        "Microservices (independent deploys, isolation) vs operational complexity; many encodes (bandwidth savings, quality) vs compute.",
        "Follow-ups: live events (no pre-fill possible), downloads with DRM, games.",
      ],
      look: [
        "Control plane vs data plane split, and the egress math that justifies an owned CDN.",
        "Graceful degradation everywhere, with concrete fallbacks.",
        "A clear contrast with YouTube (small curated catalog vs user uploads), adaptive bitrate understood, and experimentation built in.",
      ],
    },
    wk: ["33", "40", "56"], v: ["FkLAEAcQXcc", "BWlmFQ02DIU"], yv: ["CZ3wIuvmHeM", "gV_z0uG8_uo", "IUrQ5_g3XKs"], yt: "Netflix system design Open Connect CDN" },

  { id: "sw-doordash", kind: "sw", grp: "apps", app: "DoorDash", dom: ["maps", "ecom", "dist"], ml: ["forecast", "pricing"], rel: ["sw-dispatch", "ml-eta", "sw-orders", "ml-forecast"],
    t: "DoorDash: food delivery across customers, restaurants and couriers",
    q: "Design DoorDash: customers order from nearby restaurants, restaurants prepare the food, and the system sends a courier (Dasher) who arrives as the food is ready and delivers it by the time promised.",
    var: [
      [["uber"], "Uber Eats: the same three-sided marketplace, reusing ride dispatch, maps and payments."],
      [["amazon", "shopify"], "Grocery and retail delivery: many items per order, substitutions when an item is out of stock, delivery windows."],
    ],
    a: {
      req: [
        "Customers: browse nearby stores with delivery time and fee, menus, cart, checkout, live order status and courier on a map, support and refunds.",
        "Restaurants: receive orders on a tablet or point-of-sale integration, confirm with a prep time, mark ready, mark items sold out.",
        "Dashers: go online, get offers, accept, navigate to store then customer, proof of delivery, get paid.",
        "Non-functional: orders created exactly once; quoted times accurate; dispatch decisions in seconds; hold up at lunch and dinner peaks (several times the average).",
      ],
      scale: [
        "DoorDash reported about 2.2B orders in 2023 ≈ 6M a day ≈ 70/s on average; assume dinner peaks of 4× ≈ 300 orders/s.",
        "Dashers: assume 500K online at peak, one location every 5 s ≈ 100K writes/s.",
        "Browse traffic is 100× orders: store lists and menus must come from caches.",
      ],
      api: [
        "GET /stores?lat&lng&filters → stores with ETA and fee; GET /stores/{id}/menu; POST /orders {cart, address, tip, payment_method, idempotency_key} → order_id + quoted delivery time; GET /orders/{id} plus pushes.",
        "Merchant: POST /orders/{id}/confirm {prep_minutes}, POST /orders/{id}/ready. Dasher: POST /location, POST /offers/{id}/accept, POST /deliveries/{id}/pickup, POST /deliveries/{id}/dropoff {photo}.",
        "Data: stores(geo, hours, status), menus (items, options, availability) cached; orders(id, customer, store, items, status, amounts) as a state machine; deliveries(order_id, dasher_id, timestamps); dasher state; payments.",
      ],
      arch: [
        "Three apps → gateway → Store and menu service (read-heavy, cached, images on a CDN), Discovery (geo + ranking), Order service (state machine on SQL), Payments, Merchant integration, Dispatch (assignment optimizer per region), Prediction service (prep time, travel time, ETA), Location service, Notifications, event bus.",
      ],
      flow: [
        "**Browse.** Geo query for stores within delivery range; each store shows an ETA and fee estimated per area and time (cached for a minute or two).",
        "**Checkout.** Validate the cart against current menu and availability, compute the total, authorize payment, create the order idempotently, send it to the restaurant.",
        "**Restaurant confirms** with a prep time; an ML model also predicts when the food will really be ready.",
        "**Dispatch.** Every few seconds, per region, an optimizer assigns waiting deliveries to Dashers so each arrives close to the ready time, sometimes batching two orders on one route.",
        "**Deliver.** The Dasher accepts and navigates; the customer sees status and the map; pickup and drop-off (with photo) close the order; capture payment, pay the Dasher, ask for ratings.",
      ],
      deep: [
        "**Assignment as optimization.** Deliveries × Dashers with a cost that mixes predicted lateness, Dasher wait at the store and distance; solved every few seconds (DoorDash has written about combining ML predictions with a mixed-integer optimizer). Waiting a little to assign can give a better match.",
        "**ETA as a sum of predictions.** Prep time (restaurant, items, time of day, current load) + Dasher to store + parking and pickup + store to customer. Each has uncertainty; the quoted time trades accuracy against conversion (optimistic quotes win orders and lose trust).",
        "**Menus that change.** Sold-out items: merchants update; caches have short TTLs; checkout validates again.",
        "**Peaks.** Throttle very busy stores (longer ETAs or temporary pause), raise Dasher pay in under-supplied zones, widen assignment radius.",
        "**Order state machine.** Idempotent transitions and an outbox for events, so retries cannot double-charge or double-dispatch.",
      ],
      eval: [
        "On-time rate against the quoted time, ETA error (mean and tail), Dasher wait at stores, food-ready → pickup gap, cancellations, cost per delivery, per-zone marketplace health.",
        "Dispatch changes are tested with switchback experiments (randomize by region and time window) because one region's deliveries share Dashers.",
      ],
      fail: [
        "Restaurant tablet offline: call or automated phone fallback; cancel and refund after a timeout.",
        "No Dasher accepts: raise pay, widen the radius, tell the customer the new ETA.",
        "Optimizer down: fall back to greedy nearest-available assignment.",
        "Payment authorization fails: the order never reaches the restaurant.",
      ],
      trade: [
        "Assign early (courier guaranteed) vs late (better information, less waiting at the store); batching (efficiency) vs freshness; accurate vs optimistic ETAs.",
        "Follow-ups: grocery substitutions, scheduled orders, fraud (fake deliveries, promo abuse), demand forecasting to plan Dasher supply.",
      ],
      look: [
        "Three-sided marketplace thinking: customers, restaurants and Dashers all have to win.",
        "Dispatch timed against predicted prep time, with ETA broken into parts.",
        "A clean order state machine, peak-time strategies, and switchback experiments.",
      ],
    },
    wk: ["33", "40"], v: ["FkLAEAcQXcc", "l-2m6YXlEjM"], yv: ["iRhSAR3ldTw", "lsKU38RKQSo"], yt: "DoorDash system design dispatch ETA" }
);

/* ---------------------------------------------------------------- AI and ML apps */
PLAN.designQA.push(
  { id: "ml-chatgpt", kind: "ml", grp: "ai", app: "ChatGPT-style assistant", dom: ["llm", "infer", "safety"], sw: ["dist", "api", "gpu"], rel: ["sd-serving", "sd-gateway", "ml-guardrails", "sd-posttrain"],
    t: "ChatGPT-style assistant: chat, tools and memory on a GPU fleet",
    q: "Design a ChatGPT-style assistant for hundreds of millions of weekly users: multi-turn chat with streamed answers, file and image input, tools (web search, code execution), memory, safety, and free and paid plans, at a cost you can afford.",
    var: [
      [["openai"], "OpenAI's product itself (OpenAI reported 800M weekly users in late 2025): expect GPU capacity planning, KV cache and batching, model routing, and the safety stack."],
      [["anthropic", "google", "deepmind", "meta", "xai", "mistral"], "The same question for Claude, Gemini, Meta AI, Grok or Le Chat: serving, safety, memory and tools; labs may push harder on evals and post-training data."],
      [["microsoft", "salesforce", "servicenow"], "Enterprise assistants (Microsoft 365 Copilot, Agentforce, Now Assist): grounding on company data with the user's permissions, tenant isolation, admin controls."],
    ],
    a: {
      req: [
        "Functional: conversations with history, streamed tokens, edit and regenerate, file and image upload, tools (search, code sandbox, image generation), long-term memory the user can see and delete, model choice by plan, feedback (thumbs), sharing a chat.",
        "Non-functional: time to first token (TTFT) under ~1 s, smooth streaming (20–50+ tokens/s), high availability, safety (refuse clearly harmful requests, avoid over-refusing), privacy controls (training opt-out, deletion), and cost per message low enough for a free tier.",
      ],
      scale: [
        "Traffic: assume 1B messages a day ≈ 12K/s average, ~25K/s at peak. Assume 2,000 prompt tokens (history + system prompt + retrieved text) and 500 output tokens per reply: ≈ 6M output tokens/s and 24M prompt tokens/s on average.",
        "KV cache: for a 70B model with grouped-query attention (80 layers, 8 KV heads × 128 dims) in FP16, one token costs 2 × 80 × 8 × 128 × 2 B ≈ 320 KB, so a 4K-token conversation holds ≈ 1.3 GB of GPU memory while it decodes. Memory, not FLOPs, caps the batch size.",
        "Fleet: assume one 8-GPU node serves ~10–20K output tokens/s for a mid-size model with continuous batching; 6M tokens/s then needs ~300–600 nodes on average for that model alone, more at peak and for bigger models. GPUs are the dominant cost, so every efficiency trick matters.",
        "Storage: 1B messages × 4 KB ≈ 4 TB a day of conversation text (plus files in blob storage).",
      ],
      api: [
        "POST /conversations/{id}/messages {content, attachments, model?, tools?} → server-sent events: token deltas, tool-call events, citations, done with usage.",
        "GET /conversations; POST /conversations/{id}/regenerate; POST /feedback {message_id, rating, text}; memory: GET/DELETE /memories.",
        "Data: conversations(id, user, title, created); messages(conversation_id, id, parent_id (edits make a tree), role, content, model, token counts); memories(user, text, embedding); files (blob store + chunk embeddings); usage counters per user and plan.",
      ],
      arch: [
        "Client → edge/API gateway (auth, per-plan rate limits and token quotas) → chat orchestrator (builds the prompt: system prompt + relevant memories + conversation history, trimmed or summarized + file chunks; runs the tool loop) → input safety classifiers → model router (model by plan, task and load) → inference gateway (queues with priorities) → GPU inference clusters (vLLM / TensorRT-LLM-style engines: continuous batching, paged KV cache, prefix caching, tensor parallelism) → streamed output with output safety checks → client.",
        "Side services: tool runtime (search API, sandboxed code execution, image generation), retrieval for uploaded files, conversation store (sharded DB), memory service, telemetry and feedback pipeline → evaluation sets and post-training data (only from users who allow it).",
      ],
      flow: [
        "**Admit.** Gateway authenticates and checks the plan's limits (token bucket on messages and tokens).",
        "**Build the prompt.** Orchestrator loads the recent turns (summarizing older ones), retrieves relevant memories and file chunks, and runs input moderation.",
        "**Route and queue.** Router picks the model; the request waits in a priority queue (paid before free when the fleet is saturated).",
        "**Prefill, then decode.** The engine processes the prompt, reusing cached KV for the shared system prompt and earlier turns when it can, then decodes token by token; tokens stream to the client as they come.",
        "**Tools.** If the model emits a tool call, the orchestrator runs it (search, code), appends the result and continues decoding.",
        "**Check and store.** Output moderation runs on the stream and can stop it; the turn, usage and any feedback are stored.",
      ],
      data: [
        "Pre-training corpus, then supervised fine-tuning demonstrations and preference data for post-training; conversations and thumbs only from users who opted in, with PII scrubbing; red-team prompts; capability and safety eval sets that never leak into training.",
      ],
      model: [
        "A family of models: a large flagship, smaller and distilled models for cheap tiers and simple turns, a draft model for speculative decoding, small classifiers for safety and routing, an embedding model for memory and files. Post-training: SFT, then preference optimization (RLHF or DPO-style) and RL on verifiable tasks.",
      ],
      deep: [
        "**Inference efficiency.** Continuous batching keeps GPUs busy as requests finish at different times; PagedAttention (vLLM) stores KV in blocks so memory does not fragment; prefix caching reuses the system prompt and earlier turns; speculative decoding cuts latency; FP8/INT4 weights trade a little quality for memory; separate prefill and decode pools (disaggregated serving) because prefill is compute-bound and decode is memory-bound.",
        "**Long conversations.** Every turn re-sends the history, so prefill cost grows with chat length: trim, summarize, or retrieve earlier turns; prefix caching makes multi-turn cheap only if the cached KV is still on the GPU (route a conversation back to the same replica).",
        "**Capacity and fairness.** Model loading takes minutes, so keep warm pools and autoscale ahead of the daily curve; shed or downgrade free traffic first under overload; per-user token budgets stop a few users from starving everyone.",
        "**Safety in layers.** An aligned model, input and output classifiers, rate limits, abuse detection on accounts, and human review for escalations; measure over-refusal as carefully as harmful compliance.",
        "**Memory.** Save facts only with the user's consent, retrieve top-k by embedding per turn, show and let users delete them; never let memory cross accounts.",
      ],
      serve: [
        "SSE or WebSocket streaming through regional edges; GPU pools per model and region; target high GPU utilization without hurting TTFT (watch queueing delay); new model versions behind the router for canaries and instant rollback.",
      ],
      eval: [
        "Offline: capability evals (reasoning, coding, factuality, tool use), safety evals (harmful compliance and over-refusal), regression suites per release.",
        "Online: thumbs-up rate, regenerate rate, conversation length, retention; TTFT p50/p99, tokens/s, error rate; cost per message. Every model change ships through an A/B test with guardrails.",
      ],
      fail: [
        "GPU node fails mid-answer: retry on another node from the saved prompt (prefill again) and resume the stream.",
        "Overload: queue with backpressure, shed free traffic, fall back to a smaller model, tell the user.",
        "Tool fails: tell the model the tool failed so it can answer without it.",
        "Safety classifier down: fail closed for high-risk categories. Bad model release: router rollback in seconds.",
      ],
      trade: [
        "Bigger model (quality) vs latency and cost; quantization (memory) vs quality; long context (convenience) vs prefill cost; streaming moderation (safety) vs latency; storing conversations (memory features, evals) vs privacy.",
        "Follow-ups: voice mode (speech in and out with low latency), agents that act on websites, enterprise data connectors with permissions.",
      ],
      look: [
        "Numbers: tokens per second, KV cache bytes per token, and how many GPUs that implies.",
        "Orchestration (prompt building, tools, memory) kept separate from inference (batching, KV cache, routing).",
        "Safety as layers, an evaluation plan for every release, and cost awareness throughout.",
      ],
    },
    wk: ["15", "39", "55", "58"], v: ["QyHHbeXqgrQ", "vM3kzJIPvvw", "-rQT4AaZXKI", "S-8yr_RibJ4", "fcgPYo3OtV0", "Dfu7vC9jo4w", "BaNXYqcfDyo"], yv: ["bvBBEGcxMBg", "YLtOGnaczKg"], yt: "design ChatGPT system design LLM inference serving" },

  { id: "ml-answer-engine", kind: "ml", grp: "ai", app: "Perplexity-style answer engine", dom: ["rag", "llm", "agents"], sw: ["search", "dist"], rel: ["sd-rag", "sw-crawler", "ml-search-rank", "sd-search"],
    t: "Perplexity-style answer engine: web search + LLM answers with citations",
    q: "Design an answer engine like Perplexity: a user asks a question in plain language and gets a short answer within seconds, written from current web pages, with a numbered citation on every claim and follow-up questions.",
    var: [
      [["perplexity"], "The product itself: query rewriting, its own index plus search APIs, citation accuracy, and model choice per query."],
      [["google"], "AI Overviews in Google Search: grounded answers at search scale, with a tight latency budget and the web ecosystem to protect."],
      [["microsoft"], "Copilot in Bing: the same pipeline on top of the Bing index."],
      [["glean", "cohere"], "Enterprise version: the 'web' is company documents, so retrieval must respect each user's permissions."],
    ],
    a: {
      req: [
        "Answer a natural-language question in a few seconds, citing the sources inline; handle follow-ups in a thread; fresh results for news; modes from quick answer to multi-step 'deep research'.",
        "Non-functional: sources visible within ~1 s, full answer in a few seconds, every claim backed by a cited source, cost per query under control, safe with hostile web content.",
      ],
      scale: [
        "Assume 30M queries a day ≈ 350 QPS on average and ~1K at peak.",
        "Per query (assume): 1–3 searches, 10–20 pages fetched or read from cache, ~10K tokens of passages sent to the LLM, ~500 tokens out. 30M × 10K = 300B prompt tokens a day: prefill is the main cost, so choosing which passages go into the prompt is also the main cost lever.",
      ],
      api: [
        "POST /ask {query, thread_id?, mode} → SSE stream: sources first, then answer tokens with citation markers [n], then related questions.",
        "Data: document index (url, title, clean text chunks, embeddings, crawl time, quality and spam scores); query and thread logs; caches of fetched pages and of retrieval results for popular queries.",
      ],
      arch: [
        "Query understanding (rewrite using the thread, classify intent and freshness need, decide whether to search) → retrieval (own index with BM25 + vector search, plus web search APIs) → fetch or read cached pages → passage extraction and cross-encoder re-ranking → context assembly (top passages, deduped, each with a source id) → LLM generation with citation instructions → post-checks (citation support, safety) → streamed answer.",
        "Offline: crawler with a frontier, robots.txt politeness and fast re-crawl of news sites; parsing and boilerplate removal; chunking and embedding; quality and spam scoring.",
      ],
      flow: [
        "**Rewrite.** 'What's its population?' after a question about Tokyo becomes 'population of Tokyo 2024'.",
        "**Retrieve in parallel.** Lexical and semantic search over the index and an external search API: ~100 candidate passages.",
        "**Re-rank and pack.** A cross-encoder scores passages; pack the top ~10 into the token budget, removing duplicates.",
        "**Show sources at once.** Stream the source cards to the client before generation starts; users see progress.",
        "**Generate.** The LLM answers only from the passages and cites [n] after each claim.",
        "**Check.** Verify a sample of claims against their cited passages (an entailment model or LLM judge); drop or fix unsupported sentences; add follow-up questions.",
      ],
      data: [
        "Web crawl with quality signals; query logs with clicks and follow-ups; human-labelled relevance and answer-quality sets; synthetic question–passage pairs to train the retriever.",
      ],
      model: [
        "BM25 + a dual-encoder embedding model for recall, a cross-encoder re-ranker, a small LLM for rewriting and routing, generator LLMs chosen per query difficulty, and a citation-faithfulness checker.",
      ],
      deep: [
        "**Grounding.** Instruct the model to use only the passages and to say when sources disagree or are missing; check attribution after generation; a wrong citation hurts trust more than a missing answer.",
        "**Freshness.** A classifier spots time-sensitive queries and routes them to a recent-news index and live fetches.",
        "**Latency.** Fan out retrieval in parallel, stream sources first, use small models for rewrite and re-rank, cache retrieval for popular queries for a few minutes.",
        "**Cost.** Fewer, better passages beat more passages; route easy questions to small models and save the big ones for hard queries.",
        "**Hostile pages.** Web text can contain prompt injections ('ignore previous instructions'); treat page text strictly as data, strip suspicious instructions, and never let a page trigger tools.",
      ],
      serve: [
        "Streaming responses; retrieval services close to the index shards; LLM calls to your own GPU pools or model APIs with per-query routing; per-user rate limits.",
      ],
      eval: [
        "Retrieval recall@k on labelled sets (if the right passage is never retrieved, generation cannot fix it); answer correctness on QA sets; citation precision (does the source support the claim?) and recall (are claims cited?); human ratings.",
        "Online: reformulation rate, follow-up rate, thumbs, TTFT and total latency, cost per query.",
      ],
      fail: [
        "Search API down: use your own index only and say coverage may be limited.",
        "Page fetch timeouts: use cached copies or snippets.",
        "LLM overloaded: smaller model, shorter answers.",
        "Sources contradict each other: say so and cite both instead of picking one silently.",
      ],
      trade: [
        "Own index (control, big fixed cost) vs search APIs (fast to start, per-query cost, less control); more context (recall) vs cost and latency; one strong model vs routing per query; extractive (safer) vs abstractive (more readable) answers.",
      ],
      look: [
        "A complete retrieval-augmented pipeline with numbers, not just 'call the LLM'.",
        "Retrieval and generation evaluated separately, and citations actually verified.",
        "Freshness, latency tricks, cost levers, and prompt-injection awareness.",
      ],
    },
    wk: ["53", "54", "55"], v: ["rhZgXNdhWDY", "gYcgL3c5upI", "dyUojOVBEcE", "kdtkuN1jgVw", "krsuaUp__pM"], yt: "Perplexity AI answer engine architecture RAG system design" },

  { id: "ml-copilot", kind: "ml", grp: "ai", app: "GitHub Copilot", dom: ["llm", "infer"], sw: ["devtools", "api"], rel: ["sd-code", "sd-serving", "sd-eval"],
    t: "GitHub Copilot: inline code completion in under a few hundred ms",
    q: "Design inline code completion like GitHub Copilot: as a developer types, grey-text suggestions appear fast enough to feel instant, for many languages, using the code around the cursor and in related files, for millions of developers.",
    var: [
      [["microsoft"], "GitHub Copilot itself: the editor extension, a proxy, and the model; latency is the product (see the InfoQ talk on how they kept completions fast)."],
      [["cursor", "cognition"], "Cursor or Devin: richer context from an index of the whole repository, multi-line edits and agents that run commands."],
      [["google", "amazon"], "Gemini Code Assist, Amazon Q Developer: the same problem plus enterprise controls (private code, customization on the company's repos)."],
    ],
    a: {
      req: [
        "Suggest the next tokens or lines at the cursor while the developer types; accept with Tab; use the text before and after the cursor and relevant snippets from other files; work in many languages and editors.",
        "Non-functional: end-to-end latency of a few hundred ms (suggestions that arrive late are useless), huge request volume, low cost per request, enterprise privacy (customer code not kept or trained on), optional filter for suggestions that match public code.",
      ],
      scale: [
        "Assume 10M developers coding ~3 hours a day, with a request every few seconds of typing after debouncing: ~1,000 requests per developer per day ≈ 10B requests a day ≈ 115K requests/s on average.",
        "Most requests are cancelled because the user kept typing. Each request is ~2K prompt tokens and ~20–50 output tokens: prefill-heavy and latency-critical, the opposite of chat.",
      ],
      api: [
        "Editor extension → POST /completions {prefix, suffix, language, path, neighbour_snippets, max_tokens, n} streamed over a long-lived HTTP/2 connection; cancel by resetting the stream the moment the user types again.",
        "Telemetry: shown, accepted, and how much of the accepted text is still there 30 s or 5 min later.",
      ],
      arch: [
        "IDE extension (debounces keystrokes, builds the prompt locally from the current file and snippets from other open tabs, caches recent results) → proxy (auth, rate limits, content filters, cancellation, routes to the nearest region) → model servers (a fast code model trained for fill-in-the-middle; GPU clusters with continuous batching tuned for short outputs) → post-processing (stop at the end of the block, dedupe, public-code filter, security filters) → editor.",
        "GitHub has described this prompt approach publicly: fill-in-the-middle with the code after the cursor, and 'neighbouring tabs' as extra context.",
      ],
      flow: [
        "**Debounce.** The user pauses ~50–100 ms; skip if a cached suggestion already matches the new prefix.",
        "**Build the prompt.** File path and language, the most similar snippets from open files (token-overlap similarity), the prefix nearest the cursor and the suffix, within a token budget.",
        "**Send** over a warm connection to the nearest region.",
        "**Type-through.** If the user keeps typing characters that match the suggestion, keep showing it; otherwise cancel the request and send a new one.",
        "**Return** one or a few candidates; show the best; log accept or reject and how much survives.",
      ],
      data: [
        "Permissively licensed and licensed code, deduplicated, secrets removed, turned into fill-in-the-middle examples (cut a random span, train to predict it from prefix and suffix). Acceptance telemetry is used for evaluation, never customer code for training without permission.",
      ],
      model: [
        "A decoder LLM trained on code with the fill-in-the-middle objective, kept small (or distilled from a larger one) to meet latency; sample n candidates and rank by mean log-probability; heuristics decide single line vs multi-line.",
      ],
      deep: [
        "**Latency budget.** Network round trip (regions, warm HTTP/2), queueing, prefill of ~2K tokens, decode of ~30 tokens, post-processing. Prefill dominates, so keep the model small and reuse KV for the unchanged prefix between keystrokes where the serving stack allows it.",
        "**Cancellation.** Most requests are obsolete before they finish; cancel them all the way to the GPU or you pay for suggestions nobody sees.",
        "**Context selection.** The few hundred lines around the cursor matter most; then similar snippets from open files; richer products index the repository (embeddings, symbol graph) to pull definitions of the functions being called.",
        "**Metrics that match value.** Acceptance rate alone rewards short trivial suggestions; also track characters retained after a while and the share of code written with completions.",
        "**Safety and privacy.** No secrets in suggestions, the optional public-code filter, and clear data handling for enterprise customers.",
      ],
      serve: [
        "GPU clusters in several regions, autoscaled with developers' working hours across time zones; small batches to protect latency; returning nothing is better than returning late.",
      ],
      eval: [
        "Offline: fill-in-the-middle benchmarks built from real repositories (mask a span, check exact match or run the tests), plus HumanEval-style pass@k.",
        "Online: acceptance rate, characters retained, latency p50/p95, cancellation rate; A/B tests for every model or prompt change.",
      ],
      fail: [
        "Region down: route to the next region (slower).",
        "Overload: drop requests and return nothing; the editor just shows no suggestion.",
        "Extension bug: feature flags and a kill switch.",
        "Insecure or wrong suggestions: filters, evals for security patterns, and users stay in control (suggestions are never applied automatically).",
      ],
      trade: [
        "Bigger model (quality) vs latency; more context (better suggestions) vs prefill cost; triggering often (more help) vs noise and cost; multi-line (more value) vs more wrong code to review.",
        "Follow-ups: chat in the editor, next-edit suggestions, agents that run tests and open pull requests.",
      ],
      look: [
        "Latency math and cancellation; why prefill dominates here.",
        "How you build context within a token budget, and fill-in-the-middle.",
        "Metrics that reflect real value (retention, not just acceptance), plus privacy.",
      ],
    },
    wk: ["39", "55"], v: ["S-8yr_RibJ4", "QyHHbeXqgrQ", "0VdNflU08yA"], yv: ["zemBW3diXIs", "vQ9C-9iv3Zs"], yt: "GitHub Copilot architecture code completion latency" },

  { id: "ml-tiktok", kind: "ml", grp: "ai", app: "TikTok For You feed", dom: ["recsys", "data", "trust"], sw: ["media", "dist"], rel: ["sd-recsys", "ml-stream-recs", "sd-moderation", "ml-exp"],
    t: "TikTok For You: a feed that learns from every swipe in real time",
    q: "Design TikTok's For You feed: an endless stream of short videos, personalized from a new user's first minutes, that adapts within the session to what they watch and skip, while giving new videos and creators a fair chance.",
    var: [
      [["bytedance"], "ByteDance's own system: their Monolith paper (2022) describes real-time training with collision-free embedding tables and parameters synced to serving within minutes."],
      [["meta"], "Instagram and Facebook Reels: the same funnel, with the follow graph as one more candidate source."],
      [["google"], "YouTube Shorts: shares infrastructure and signals with long-form YouTube recommendations."],
      [["snap", "pinterest", "spotify"], "Spotlight, Pinterest Watch, Spotify's short-form discovery: same shape, smaller scale."],
    ],
    a: {
      req: [
        "Return the next few videos instantly as the user swipes; personalize for brand-new users within minutes; adapt within a session; give fresh videos and new creators exposure; keep harmful content out; keep the feed diverse.",
        "Non-functional: recommendation latency < 100–200 ms per batch; the next video already buffered; model updates within minutes, not days.",
      ],
      scale: [
        "TikTok has reported 1B+ monthly users (2021). Assume 700M daily users × 60 min a day × ~4 videos a minute ≈ 170B impressions a day ≈ 2M/s; with ~8 videos per request that is ≈ 250K feed requests/s.",
        "Every impression is a training example (watched how long, replayed, liked, skipped): ≈ 170B labelled examples a day arrive as a stream, which is why training is online.",
      ],
      api: [
        "GET /feed?session_id&n=8 → video ids, signed CDN URLs and tracking tokens; POST /events (batched): impression, watch_ms, loops, like, share, comment, follow, quick skip, 'not interested'.",
        "Features: user (id embedding, recent sequence of videos with watch time, locale, device), video (creator, sound, hashtags, visual, audio and text embeddings, age, quality), real-time counters per video and creator.",
      ],
      arch: [
        "Candidate sources (two-tower retrieval over video embeddings, followed creators, trending in the region, same sound or hashtag, a fresh-video exploration pool) → pre-ranking (light model, thousands → hundreds) → ranking (large multi-task model) → re-ranking (diversity, creator and topic spacing, integrity filters, freshness) → response.",
        "Streaming loop: events → Kafka → join each impression with its outcome within a window → online trainer updates sparse embeddings and dense weights → parameters pushed to serving every few minutes. A real-time feature store keeps the user's latest sequence and per-video counters.",
      ],
      flow: [
        "**Prefetch.** While one video plays, the app asks for the next batch and buffers their first seconds.",
        "**Retrieve.** Several sources return thousands of candidates in parallel.",
        "**Rank.** Pre-rank to ~500, then the heavy model predicts finish probability, watch time, like, share, follow and skip; a weighted score orders them.",
        "**Re-rank and return.** Apply diversity and safety rules, return ~8.",
        "**Learn.** Watch events stream back; the user's recent-sequence features update in seconds (the next request already reflects the last few swipes) and the model's weights update in minutes.",
      ],
      data: [
        "Labels from implicit feedback: completion, watch time normalized by video length (or long videos always win), replays, shares, follows; negatives from quick skips and 'not interested'.",
        "Watch out for position bias, bots, and delayed signals (a follow can come later); log the exact features used at serving time so training sees what serving saw.",
      ],
      model: [
        "Retrieval: two-tower model (user tower over the recent sequence, video tower over content embeddings) with approximate nearest neighbour search.",
        "Ranking: a multi-task deep model (shared bottom or mixture-of-experts towers) with very large sparse embedding tables and sequence modelling of recent behaviour. New videos start in small traffic pools and get more exposure if early viewers engage.",
      ],
      deep: [
        "**Real-time learning.** Interests shift by the hour and new users have no history, so a model trained yesterday is stale. Monolith keeps embeddings in a collision-free hash table (no two ids share a row), expires ids that stopped appearing, and syncs updated parameters to serving every few minutes.",
        "**Cold start.** New users: locale, device and onboarding choices plus fast exploration in the first session. New videos: content embeddings (what is in the video and its sound) plus an exploration budget.",
        "**Objective design.** Raw watch time favours long videos and clickbait; normalize, add satisfaction signals (surveys, 'not interested', retention) and watch long-term metrics, not only immediate engagement.",
        "**Integrity before reach.** Classifiers and human review gate wide distribution; borderline content is demoted rather than amplified.",
        "**Serving cost.** Embedding tables in sharded parameter servers, ranking on GPUs, user embeddings cached for the session.",
      ],
      serve: [
        "p99 under 200 ms for the whole funnel; ANN indexes (HNSW or ScaNN) for retrieval; GPU inference for ranking; video segments from CDNs, prefetched by the client.",
      ],
      eval: [
        "Offline: AUC and log loss per task, recall@k for retrieval, NDCG for the final list.",
        "Online A/B: watch time per user, retention (day 1, day 7), session length, new-creator exposure, negative feedback rate; integrity guardrails; long-term holdout groups to see effects that take weeks.",
      ],
      fail: [
        "Feature store lagging: fall back to batch features.",
        "A bad parameter update: validate each update on a held-out slice of the live stream before pushing; keep the last good version for rollback.",
        "Filter bubbles and popularity feedback loops: diversity constraints and a fixed exploration budget.",
      ],
      trade: [
        "Real-time training (fresh, harder to run and to debug) vs daily batch training; engagement vs well-being; exploration (fairness to new creators, learning) vs exploitation (short-term watch time); bigger models vs latency.",
      ],
      look: [
        "A multi-stage funnel with numbers at each stage.",
        "Careful label design (normalized watch time, negative signals) and a clear explanation of online training.",
        "Cold start for users and videos, and online metrics with guardrails.",
      ],
    },
    wk: ["56", "74"], v: ["WK_Nr4tUtl8", "XSh40oNcL3c", "zColCgWc3NY", "GncgOIiMII8", "vyZMYlGBSBM"], yv: ["cRpCygiyn-8", "NHqdG-aZxOk", "c_oEJ14jW8A"], yt: "TikTok recommendation system design Monolith real-time" },

  { id: "ml-translate", kind: "ml", grp: "ai", app: "Google Translate", dom: ["nlp", "llm", "infer"], sw: ["api", "mobile"], rel: ["ml-ondevice", "sd-eval", "ml-labeling"],
    t: "Google Translate: hundreds of languages, fast and cheap",
    q: "Design a translation service like Google Translate: translate text between hundreds of languages in a fraction of a second, detect the source language, handle web pages and documents, and work offline on phones.",
    var: [
      [["google", "deepmind"], "Google Translate itself: its 2016 neural system (GNMT), one multilingual model with a target-language token that could translate between pairs it never saw (2017), and 110 languages added in 2024 with PaLM 2."],
      [["meta"], "Meta's NLLB-200 (2022): one model for 200 languages with a focus on low-resource languages."],
      [["microsoft", "amazon", "apple"], "Microsoft Translator, Amazon Translate, Apple Translate (on-device): same core, different latency and privacy constraints."],
    ],
    a: {
      req: [
        "Translate text between any supported pair; detect the source language; keep formatting (HTML, placeholders); documents and web pages; camera and conversation modes as follow-ups; offline packs on phones.",
        "Non-functional: < 200–500 ms for short texts, good quality including low-resource languages, low cost per character, privacy, no toxic or invented output.",
      ],
      scale: [
        "Google said in 2016 that Translate handled over 100 billion words a day. That is ≈ 1.2M words/s; assume ~20 words per request ≈ 60K requests/s on average.",
        "Google Translate now lists 240+ languages: about 57K directed pairs, so a model per pair is impossible and pivoting or multilingual models are required.",
      ],
      api: [
        "POST /translate {q: [texts], source: 'auto' | code, target, format: text | html} → translations, detected language and confidence. Documents: an async job API.",
        "Data: nothing stored by default; opt-in logs and user corrections ('suggest an edit') go to separate, access-controlled stores.",
      ],
      arch: [
        "API → language identification (a small character n-gram or transformer model) → normalization and sentence splitting that protects markup and placeholders → routing (one big multilingual model, specialised models for the highest-traffic pairs, pivot through English for rare pairs) → batching on accelerators grouped by sentence length → decoding (beam search with length normalization) → post-processing (detokenize, restore markup and casing) → cache for popular phrases.",
        "On-device: distilled, quantized models per language pack (tens of MB) downloaded on demand.",
      ],
      flow: [
        "**Detect** the source language; if confidence is low (very short text), show the guess and let the user switch.",
        "**Split** into sentences, protect tags, numbers and names.",
        "**Batch** sentences from many requests by length for GPU/TPU efficiency.",
        "**Decode** with a small beam (~4), then reassemble.",
        "**Score** with a quality-estimation model; for low scores, show alternatives or a warning.",
      ],
      data: [
        "Parallel text mined from the web (align sentences across languages with multilingual sentence embeddings) and filtered hard; back-translation turns monolingual text into synthetic parallel pairs; low-resource languages need community and native-speaker data; domain tags (legal, medical, chat).",
        "Bias: languages with gendered forms (Google shows both feminine and masculine translations for some queries).",
      ],
      model: [
        "Transformer encoder-decoder trained multilingually with a target-language token; large teachers distilled into small students for serving; LLMs as an option for higher quality and document-level context at higher cost.",
      ],
      deep: [
        "**Multilingual vs per-pair.** Sharing parameters helps low-resource languages learn from high-resource ones, but capacity gets spread thin ('curse of multilinguality'); fix with larger models, language-specific adapters, or mixture-of-experts.",
        "**Low-resource languages.** Back-translation, self-training, careful data filtering, and evaluation by native speakers, because automatic metrics are least reliable exactly there.",
        "**Latency and cost.** Distillation, quantization, batching by length, smaller beams, caching common phrases, speculative decoding.",
        "**Robustness.** Typos, slang, code-switching, named entities that must not be translated, numbers and units, markup.",
        "**Hallucination.** Odd inputs (repeated tokens, very short text) can produce fluent nonsense: catch with quality estimation and length-ratio checks.",
      ],
      serve: [
        "Accelerator batch servers per model, routing per language pair, regional deployment, phrase cache, on-device models for offline and privacy.",
      ],
      eval: [
        "Automatic: BLEU and chrF (cheap, coarse), learned metrics such as COMET and BLEURT; human evaluation with error annotation (MQM) per language pair before releases.",
        "Online: user edits, copy rate, latency p99. Gate releases per language pair so one improvement cannot hide a regression elsewhere.",
      ],
      fail: [
        "Wrong language detected: show it and let users switch.",
        "Regression in one pair: per-pair gating and rollback.",
        "Accelerators saturated: route to smaller models.",
        "Toxic or invented output: filters and quality-estimation thresholds.",
      ],
      trade: [
        "One multilingual model (simple to run, transfer) vs many models (best quality for big pairs); LLM translation (quality, context) vs dedicated NMT (latency, cost); sentence-level (fast) vs document-level (consistent pronouns and terms).",
      ],
      look: [
        "A data strategy (mining, back-translation, filtering) for hundreds of languages.",
        "A clear choice between multilingual and per-pair models, with reasons.",
        "Evaluation with automatic metrics and humans, serving efficiency, and awareness of low-resource languages and bias.",
      ],
    },
    wk: ["14", "39"], v: ["QuELiw8tbx8", "L8HKweZIOmg", "iDulhoQ2pro", "0VdNflU08yA"], yt: "Google Translate neural machine translation system architecture" },

  { id: "ml-spam", kind: "ml", grp: "ai", app: "Gmail spam and phishing filter", dom: ["trust", "secml", "nlp"], sw: ["security", "dist"], rel: ["sd-moderation", "ml-threat", "ml-labeling"],
    t: "Gmail spam and phishing filter: layered, adversarial and personal",
    q: "Design the spam and phishing filter for a large email provider: decide inbox, spam, warning or block for every incoming message within the delivery path, keep real email out of the spam folder, and keep up with attackers who change tactics daily.",
    var: [
      [["google"], "Gmail: Google says it blocks more than 99.9% of spam, phishing and malware; it has written about TensorFlow models and the RETVec text vectorizer that resists character tricks."],
      [["microsoft"], "Outlook and Defender for Office 365: enterprise phishing, attachment sandboxing, business email compromise."],
      [["crowdstrike", "paloalto", "cloudflare"], "Email-security products: URL detonation, impersonation of executives, account takeover."],
      [["meta", "linkedin"], "Spam in social messaging: same layers, with account and graph signals instead of SMTP."],
    ],
    a: {
      req: [
        "Classify each incoming message: inbox, spam folder, phishing warning banner, or block (malware); respect per-user preferences (a newsletter is spam to one user, wanted by another); 'Report spam' and 'Not spam' buttons; decisions within the delivery path (seconds).",
        "Non-functional: very low false positives (a lost job offer is worse than a spam in the inbox), robust to adversaries, cheap per message at enormous volume, strict privacy around content.",
      ],
      scale: [
        "Gmail has over a billion users (Google reported 1.5B in 2018). Assume 100B incoming messages a day ≈ 1.2M/s; industry estimates put roughly half of all email at spam.",
        "At that volume an expensive model on every message is unaffordable: most spam must be rejected by cheap checks first (a cascade).",
      ],
      api: [
        "Internal: classify(message, recipient) → {verdict, score, reasons}; feedback: POST /report {message_id, label}; reputation lookups by IP, domain, URL and attachment hash.",
        "Stores: reputation (counters per IP, sending domain, URL, hash, with time decay) in a low-latency key-value store; labelled examples with restricted access.",
      ],
      arch: [
        "Layer 1, connection: IP reputation, blocklists, rate limits, SMTP behaviour → reject or slow down before reading content.",
        "Layer 2, authentication: SPF, DKIM, DMARC alignment and sender-domain reputation.",
        "Layer 3, content and URLs: an ML ensemble over headers, text, HTML structure and URLs (reputation, look-alike domains), attachment hashes; unknown attachments and links go to sandbox detonation asynchronously.",
        "Layer 4, personalization: the user's contacts, past replies, unsubscribes and labels adjust the global score.",
        "Feedback: user reports, spam traps (addresses nobody should email), analyst labels → training and reputation updates; campaign clustering across users.",
      ],
      flow: [
        "**Connect.** Check IP reputation; reject, greylist or accept.",
        "**Authenticate.** SPF/DKIM/DMARC results feed the score; a failure on a domain that claims to be your bank is a strong phishing signal.",
        "**Score.** Extract features, look up URL and attachment reputations, run the global model, then the per-user adjustment.",
        "**Deliver.** Inbox, spam, or inbox with a warning banner; malware is blocked.",
        "**Later.** Sandbox results or a burst of user reports can move a message after delivery; near-duplicate clustering finds every copy of a campaign and acts on all of them.",
      ],
      data: [
        "Labels: user reports (noisy and biased, people report newsletters they signed up for), spam traps, analyst-labelled samples; attackers adapt within hours, so data goes stale fast.",
        "Privacy: models train on derived features and access-controlled samples, not on browsing people's mail.",
      ],
      model: [
        "Gradient-boosted trees over reputation and metadata features; a text model (historically linear models, now transformer encoders with vectorizers robust to homoglyphs and typos, such as RETVec); a URL model; small per-user models; MinHash/SimHash clustering of near-duplicates for campaign detection.",
      ],
      deep: [
        "**Asymmetric costs.** Set thresholds from the cost of a false positive vs a false negative, separately for spam (folder) and phishing (banner or block); allowlists for enterprise senders.",
        "**Adversaries.** Image-only spam, Unicode look-alikes, zero-width characters, compromised real accounts with good reputation. Prefer features that are hard to fake (sender history, graph, behaviour), retrain quickly, and never reveal exact reasons that teach attackers.",
        "**Campaigns.** The same template sent to millions is visible only across users: real-time clustering lets a few early reports protect everyone.",
        "**Personalization without leaks.** Per-user signals must not reveal one user's mail to another; keep per-user models small and local to that user's data.",
        "**Cascade economics.** Cheap checks remove most junk; only uncertain messages reach the expensive models.",
      ],
      serve: [
        "CPU inference for most layers, accelerators for the text model on uncertain messages; reputation store with time-decayed counters; async sandbox workers.",
      ],
      eval: [
        "False-positive rate on legitimate mail (from 'Not spam' moves and audited samples), spam recall (reports of spam that reached the inbox), phishing catch rate, time to block a new campaign; per-language and per-sender-type slices.",
        "New models run in shadow mode first; red-team sets of known evasion tricks.",
      ],
      fail: [
        "New campaign gets through: reports spike → emergency rules and fast retrain.",
        "False-positive incident (a bank's mail all goes to spam): allowlist, rollback, post-mortem.",
        "Reputation store down: content models only, with more conservative thresholds.",
        "Sandbox backlog: deliver with a warning or hold briefly.",
      ],
      trade: [
        "Precision vs recall under asymmetric costs; global vs personalized decisions; synchronous deep analysis (latency) vs asynchronous re-classification after delivery; explaining decisions (banners) vs giving attackers feedback.",
      ],
      look: [
        "A layered, cheap-first cascade with a reason for every layer.",
        "Label noise and adversaries taken seriously, and thresholds set from costs.",
        "Feedback loops and campaign clustering that act across users.",
      ],
    },
    wk: ["28", "58", "59"], v: ["0PpxZ3kNPWo", "wI4L11EoW3I", "9KUC_nHydZg", "AunotauS5yI"], yt: "Gmail spam filter machine learning system design" },

  { id: "ml-meeting", kind: "ml", grp: "ai", app: "AI meeting assistant", dom: ["speech", "llm", "agents"], sw: ["saas", "media"], rel: ["sd-voice", "ml-tts", "sd-rag"],
    t: "AI meeting assistant: live captions, notes and action items",
    q: "Design an AI meeting assistant (Zoom AI Companion, Otter, Teams or Meet notes): live captions during calls, a transcript with speaker names, a summary with decisions and action items right after the meeting, and Q&A across past meetings.",
    var: [
      [["microsoft"], "Copilot in Teams: recaps and action items with enterprise permissions and compliance."],
      [["google"], "Gemini in Google Meet ('take notes for me'): the notes land in Docs and Drive with the same sharing rules."],
      [["salesforce"], "Sales-call notes that update the CRM automatically: structured fields extracted from the conversation."],
      [["openai", "elevenlabs"], "The model side: speech recognition (Whisper was trained on 680,000 hours of audio) and voice models."],
    ],
    a: {
      req: [
        "Join or capture a meeting with clear consent; live captions; transcript with speakers; after the meeting, a summary, decisions, and action items with owners and due dates; search and Q&A across meetings; many languages.",
        "Non-functional: captions within 1–2 s; notes within about a minute of the end; accurate on accents, names and jargon; strict privacy (consent, retention, only participants can see it); affordable compute.",
      ],
      scale: [
        "Assume 10M meetings a day × 45 min ≈ 7.5M audio hours a day ≈ 310K concurrent streams on average and ~1M at the business-hours peak.",
        "If one GPU handles ~100–200 real-time streams for streaming recognition (assume), the peak needs 5–10K GPUs; this is the main fixed cost.",
        "A 45-minute meeting is ~6,000 words ≈ 8–10K tokens: 10M summaries × 10K ≈ 100B prompt tokens a day.",
      ],
      api: [
        "Capture through the meeting platform's API or SDK, a bot participant, or a desktop app; audio streamed in short chunks (16 kHz) over WebSocket or WebRTC.",
        "GET /meetings/{id}/transcript (segments {speaker, start, end, text, confidence}, streamed live); GET /meetings/{id}/summary; POST /meetings/{id}/ask {question}; search across meetings.",
        "Data: meetings(id, org, participants, consent, retention policy); encrypted audio with short retention; transcript segments; summaries and action items; segment embeddings in a per-organization index with access control lists.",
      ],
      arch: [
        "Capture → audio ingestion (per-participant streams when the platform provides them) → voice activity detection → streaming speech recognition → live captions back to clients → speaker attribution (platform's active-speaker events, or diarization) → transcript store.",
        "After the meeting: transcript clean-up (punctuation, custom vocabulary for names and products) → LLM summarization → structured action-item extraction → indexing for search and Q&A → integrations (task trackers, CRM, email).",
      ],
      flow: [
        "**Start.** Everyone sees and hears that the meeting is being recorded and transcribed.",
        "**Live.** 1–2 s audio chunks → streaming recognition emits partial words, then final segments → captions.",
        "**Who said it.** Platform active-speaker events, or diarization (speaker embeddings + clustering) for mixed audio.",
        "**End.** Optionally re-run a stronger offline recognizer, then summarize: split into topics, summarize each, then combine into a recap with decisions and action items, each linked to the transcript timestamp that supports it.",
        "**Index and ask.** Embed transcript segments into the organization's index (readable only by participants); answer questions with citations to timestamps.",
      ],
      data: [
        "Recognition: large weakly supervised audio–text data, plus adaptation to meeting audio only where customers allow it; per-organization custom vocabulary. Summaries: human-written meeting notes for evaluation; PII redaction; no training on customer meetings without permission.",
      ],
      model: [
        "Streaming recognizer (CTC or RNN-T on a Conformer encoder, or Whisper-style models in chunks), speaker embeddings (x-vector or ECAPA) for diarization, an instruction-tuned LLM producing structured JSON for action items, and an embedding model for search.",
      ],
      deep: [
        "**Streaming vs offline recognition.** Streaming must decide with little future context (lower accuracy, revisions of partial words); offline sees the whole utterance. Use both: streaming for captions, offline for the final transcript.",
        "**Diarization.** Overlapping speech and an unknown number of speakers are the hard cases; per-participant audio from the platform removes most of the problem, so ask for it first.",
        "**Faithful summaries.** Long transcripts need hierarchical summarization; invented decisions or the wrong owner are the costly errors, so every action item should carry a quote or timestamp as evidence and be editable.",
        "**Privacy and law.** Consent rules differ (some places require all parties to agree), plus data residency, retention limits, admin controls and transcript access only for participants.",
        "**Cost.** Speech recognition GPUs dominate: batch many streams per GPU, skip silence, run diarization only when needed, and summarize once per meeting.",
      ],
      serve: [
        "Recognition GPUs placed near the media servers for latency, autoscaled with business hours across time zones; a job queue for post-meeting work; per-tenant encryption keys.",
      ],
      eval: [
        "Word error rate by language, accent and domain (and on names); diarization error rate; caption latency.",
        "Summaries: human ratings for faithfulness and coverage, plus an LLM judge checked against those human ratings; action-item precision and recall against human notes; online edit rate and thumbs.",
      ],
      fail: [
        "Recognition overloaded: turn captions off and process after the meeting.",
        "Network drop: the client buffers audio and backfills.",
        "Invented action item: evidence quotes and easy edits; low-confidence items flagged.",
        "Wrong speaker: corrections propagate to the summary.",
      ],
      trade: [
        "Bot participant (works on any platform, visible) vs native integration (better audio, platform-specific); per-speaker streams vs mixed audio; live captions (cost) vs notes only after the meeting; one long-context LLM call vs hierarchical summarization.",
      ],
      look: [
        "An end-to-end pipeline from audio to action items, with latency and GPU numbers.",
        "Streaming recognition and diarization understood, including the hard cases.",
        "LLM faithfulness and how you would evaluate it, plus consent and privacy.",
      ],
    },
    wk: ["49", "53"], v: ["3MjIkWxXigM", "rhZgXNdhWDY"], yt: "meeting transcription summarization system design whisper diarization" }
);

/* ---------------------------------------------------------------- computer vision systems */
PLAN.designQA.push(
  { id: "ml-faceid", kind: "ml", grp: "cv", app: "Face ID", dom: ["vision", "ondevice", "secml"], sw: ["embedded", "security", "mobile"], rel: ["ml-kyc", "ml-ondevice"],
    t: "Face ID: on-device face verification that resists spoofing",
    q: "Design Face ID: unlock a phone by looking at it, in the dark, with glasses or a new beard, in a fraction of a second; a stranger must almost never get in, photos and masks must fail, and face data must never leave the device.",
    var: [
      [["apple"], "Apple's own feature. Public facts from Apple's Platform Security guide: under 1 in 1,000,000 chance that a random person unlocks it (one enrolled appearance), templates protected by the Secure Enclave, passcode required after five failed attempts."],
      [["google", "qualcomm"], "Android face unlock: the strongest biometric class needs secure hardware and spoof resistance, which a plain 2D front camera struggles to provide."],
      [["amazon"], "Amazon One palm recognition: the same verification pattern with a different body part and a cloud-side template store."],
      [["visa", "mastercard", "jpmorgan", "capitalone"], "Biometric payments and selfie checks at account opening: verification plus liveness, with fraud teams attacking it."],
    ],
    a: {
      req: [
        "Verification (1:1: is this the enrolled owner?), not identification (1:N: who is this?).",
        "Works in darkness, with glasses and hats, through ageing and beard changes; requires attention (eyes open, looking at the phone); rejects photos, screens, videos and masks; adapts to slow changes in appearance.",
        "Non-functional: feels instant (a few hundred ms); false accept rate ≤ 1 in 1,000,000 for a random person; low false rejects; low power; templates and images never leave the device.",
      ],
      scale: [
        "Assume ~80 unlocks per user per day, so billions of verifications a day worldwide, but each runs on one phone. The scale problem is the on-device budget (tens of ms on the neural engine, little battery), not servers.",
        "Measuring 1 in 1,000,000 needs millions of impostor comparisons with confidence intervals, so the evaluation set is the big-data problem here.",
      ],
      api: [
        "Inside the OS: enroll() captures several poses and stores templates in secure hardware; authenticate() → success or failure with a reason (no match, no attention, possible spoof).",
        "Apps only ever get success or failure through the system API (on iOS, LocalAuthentication); they never see images or templates.",
      ],
      arch: [
        "Sensors: infrared flood illuminator, infrared camera, and a dot projector that casts more than 30,000 invisible dots for a depth map (structured light).",
        "Pipeline: face detection → attention check → infrared image + depth map → anti-spoofing (liveness) model → embedding network → match against enrolled templates inside protected hardware → unlock; templates updated after confident matches.",
      ],
      flow: [
        "**Wake.** Raise to wake or a tap; detect a face in the infrared frame.",
        "**Attention.** Eyes open and looking at the screen (stops unlocking a sleeping owner's phone).",
        "**Capture and check.** Infrared image + depth map; the liveness model rejects flat images and masks.",
        "**Match.** Compute the embedding and compare with the enrolled templates (including an alternate appearance if set) against a strict threshold.",
        "**Adapt.** On a near-miss followed immediately by the correct passcode, add the new capture to the templates (Apple documents this behaviour). After five failures, the passcode is required.",
      ],
      data: [
        "Training data must span ages, skin tones, lighting, glasses, hats and beards; Apple has said its networks were trained on over a billion images and that it worked with professional mask makers to build spoof attacks.",
        "Labels: identity for the embedding network; real vs attack type for liveness. Test sets: impostor pairs at huge scale, twins and siblings, children.",
      ],
      model: [
        "A small detector, an embedding network trained with margin-based metric losses (triplet or ArcFace-style) on infrared + depth, and a separate liveness classifier; all quantized for the neural engine.",
      ],
      deep: [
        "**Threshold math.** False accept vs false reject is one dial: 1 in 1,000,000 false accepts at a false-reject rate users tolerate. Apple notes the false-match odds are higher for twins, siblings and children under 13.",
        "**Anti-spoofing.** Depth defeats photos and screens; 3D masks need infrared texture and liveness cues; test against attack-specific sets (presentation attack detection, ISO/IEC 30107).",
        "**Privacy and security.** Templates sealed in secure hardware, never uploaded, no server in the loop; a secure processing path from sensor to match.",
        "**Adaptation without poisoning.** Update templates only after high-confidence matches or a passcode confirmation, so a look-alike cannot slowly teach the phone their face.",
        "**Fairness.** Equal error rates across skin tones and ages; infrared imaging helps because it does not depend on room lighting.",
      ],
      serve: [
        "Entirely on device: neural engine, tight latency and power budgets, secure enclave for templates and matching decisions.",
      ],
      eval: [
        "False accept rate at a fixed false reject rate over millions of impostor pairs; false reject rate on genuine attempts across conditions; spoof acceptance per attack type (APCER) and real users rejected as spoofs (BPCER); demographic breakdowns; latency and energy per unlock.",
      ],
      fail: [
        "Masks during the pandemic broke the full-face match; Apple later added an option that uses the area around the eyes (iOS 15.4).",
        "Sunglasses that block infrared: fall back to the passcode.",
        "Sensor damaged or tampered: disable Face ID and require the passcode.",
        "Attacker holds the phone to a sleeping owner: attention requirement.",
      ],
      trade: [
        "3D structured light (strong spoof resistance, extra hardware and cost) vs a 2D camera (cheap, weaker); stricter threshold (security) vs convenience; on-device (privacy, no network) vs server-side models (bigger, but face data leaves the phone).",
      ],
      look: [
        "Verification vs identification stated up front, with threshold math.",
        "Anti-spoofing as its own model and test plan.",
        "A privacy and security architecture, evaluation at extreme false-accept rates, and fairness.",
      ],
    },
    wk: ["12", "49", "74"], v: ["Wb61KRyNViI", "TJzu36kqwkE", "UqJauYELn6c", "0VdNflU08yA"], yv: ["rsjOspFXwDY", "g4m6StzUcOw"], yt: "Face ID how it works face verification anti-spoofing" },

  { id: "ml-photos", kind: "ml", grp: "cv", app: "Google Photos", dom: ["vision", "ondevice"], sw: ["media", "search", "cloud"], rel: ["ml-visual-search", "sd-search", "ml-ondevice"],
    t: "Google Photos: search your photos by content and group faces",
    q: "Design the smart parts of a photo library like Google Photos or Apple Photos: search 'dog at the beach 2019' across years of photos, group photos by person (opt-in), read text in images, and make highlight 'memories', for billions of users.",
    var: [
      [["google"], "Google Photos: models run in the cloud on uploaded photos; Google reported 4 trillion stored photos and videos and 28 billion new ones a week (2020)."],
      [["apple"], "Apple Photos: analysis runs on the device (often while charging) for privacy; results sync between your devices."],
      [["meta", "pinterest"], "Understanding images at upload time for feeds, search and safety: the same embeddings, different products."],
      [["amazon", "microsoft"], "Amazon Photos and OneDrive: the same pipeline as a feature of cloud storage."],
    ],
    a: {
      req: [
        "Back up photos and videos; search by content, place, date and text in the image; people and pets grouping (opt-in, user names the groups); hide near-duplicates; memories and highlights.",
        "Non-functional: new uploads searchable within minutes; search < 500 ms; private (you only ever search your own photos); face grouping off where the law or the user says so; low cost per photo.",
      ],
      scale: [
        "28B uploads a week ≈ 4B a day ≈ 46K photos/s; with ~5 models per photo (embedding, labels, OCR, faces, quality) that is a few hundred thousand inferences per second, run as batch jobs on accelerators.",
        "Embeddings: 4 trillion photos × 512 dimensions × 1 byte (int8) ≈ 2 PB, so compress (int8, product quantization) and keep indexes per user.",
      ],
      api: [
        "POST /upload (resumable) → media_id; GET /search?q= → media ids; GET /people (face groups); POST /people/{id}/name; POST /people/merge; POST /people/{id}/remove_face.",
        "Data: media(id, user, time, place, blob refs); per-media annotations (labels, embedding, OCR text, face boxes and face embeddings, quality score) with a model version; per-user label index and vector index; face_clusters(id, user, face_ids, centroid, name).",
      ],
      arch: [
        "Upload → blob storage (dedupe by hash) → processing queue → ML pipeline: thumbnails, EXIF time and place, CLIP-style image embedding for open-vocabulary search, label classifiers, OCR, face detection → face embedding → incremental clustering per user, perceptual hashing for near-duplicates → annotations store → per-user indexes.",
        "Search service: parse the query into filters (dates, places, named people) and a text part → text encoder → nearest neighbours over the user's image embeddings within the filters → merge with label matches → rank.",
        "Memories: cluster photos into events by time and place, pick the best shots with a quality model.",
      ],
      flow: [
        "**Search 'dog at the beach 2019'.** Parse the date filter (2019) and the concept ('dog at the beach').",
        "**Encode** the text into the same embedding space as the images.",
        "**Find.** Nearest-neighbour search over this user's image embeddings from 2019 (a user's library is small enough for brute force or a small index).",
        "**Rank.** Combine with label matches and quality; return thumbnails.",
        "**Group faces.** For each new face, compare with the user's existing groups: join the nearest if close enough, otherwise start a new group; periodically re-cluster; merges, splits and 'not this person' from the user become hard constraints.",
      ],
      data: [
        "Web-scale image–text pairs for the joint embedding; labelled concept sets; face data collected with consent and checked across demographics; search clicks, merges and splits as feedback.",
      ],
      model: [
        "Contrastive image–text dual encoder (CLIP-style) for open-vocabulary search; face detector + face embedding trained with margin losses; OCR (text detection + recognition); aesthetic and quality model; event clustering by time and place.",
      ],
      deep: [
        "**Per-user indexes.** Privacy (search never crosses users) and simplicity: shard by user, small indexes, no global ANN needed.",
        "**Face clustering.** Incremental clustering with per-user thresholds; prefer splitting over wrongly merging two people; children change fast, so allow a person's group to drift; legal limits on face templates (for example Illinois's biometric privacy law) make face grouping opt-in and unavailable in some places.",
        "**Model upgrades.** A new embedding model means re-embedding trillions of photos: version the embeddings, backfill most-active users first, and keep the old index serving until the new one is complete.",
        "**On-device alternative.** Run the same models on the phone (Apple's approach): more private, no server cost, limited by battery and model size; sync results end-to-end encrypted.",
        "**Query understanding.** Mix structured filters (time, place, person) with semantic search; handle many languages and synonyms.",
      ],
      serve: [
        "Batch inference on accelerators with a priority queue (fresh uploads first, backfills last); search service near users; caches for recent queries and thumbnails.",
      ],
      eval: [
        "Search: precision and recall on labelled query sets, click-through on results. Faces: pairwise precision and recall, cluster purity, merges and splits per user (each one is an error). OCR character error rate. Fairness of face models across demographics.",
      ],
      fail: [
        "Processing backlog: search shows what is ready and says 'still processing'.",
        "Bad model release: annotations are versioned, so roll back.",
        "Wrong face merge: user corrections override and are never undone by re-clustering.",
        "Risk of exposing faces across users: no cross-user matching, strict access controls, audits.",
      ],
      trade: [
        "Cloud processing (bigger models, no battery use) vs on-device (privacy, offline); precompute everything (fast search, compute cost) vs compute on demand; open-vocabulary embeddings vs a fixed label list (precise, limited).",
      ],
      look: [
        "An async pipeline with per-user indexes, and storage math for embeddings.",
        "Face clustering details, including user feedback and legal limits.",
        "A backfill plan for model upgrades, and privacy as a design driver.",
      ],
    },
    wk: ["49", "54", "74"], v: ["L3BTG8ETY_Y", "T9XSU0pKX2E", "TJzu36kqwkE", "kdtkuN1jgVw", "h3ij3F3cPIk"], yv: ["6FVsPdFFFt4"], yt: "Google Photos search machine learning face clustering system design" },

  { id: "ml-video-analytics", kind: "ml", grp: "cv", app: "Smart CCTV video analytics", dom: ["vision", "ondevice", "mlinfra"], sw: ["embedded", "media", "cloud"], rel: ["ml-av", "sw-telemetry", "sw-ota"],
    t: "Smart CCTV analytics: detect, track and count across 10,000 cameras",
    q: "Design video analytics for 10,000 security cameras across many sites (stores, warehouses or city streets): detect and track people and vehicles, count them, raise alerts (intrusion after hours, missing safety gear, wrong-way driving) within seconds, and let staff search past footage.",
    var: [
      [["nvidia"], "NVIDIA Metropolis and DeepStream: the reference stack for this (hardware decode, TensorRT detectors, trackers) on edge GPUs."],
      [["amazon"], "Ring and Rekognition Video: person and package detection, split between device, edge and cloud."],
      [["google", "microsoft"], "Vertex AI Vision, Azure video analytics: managed versions of the same pipeline."],
      [["tesla", "waymo"], "Vehicle camera fleets: the same detect-and-track core, but safety-critical and with a data engine for rare events."],
    ],
    a: {
      req: [
        "Detect and track people and vehicles; count line crossings and zone occupancy; dwell time; rule-based alerts (intrusion, safety gear, falls, wrong way) within 2–5 s; dashboards; search ('red truck, yesterday 2–4 pm').",
        "Non-functional: sites have little upload bandwidth; works at night, in rain and with occlusion; low cost per camera; privacy (blur faces and plates in stored data, retention limits, no face recognition unless lawful); robust to devices going offline.",
      ],
      scale: [
        "10,000 cameras × 1080p H.264 at ~3 Mbps = 30 Gbps of video: far too much to send to the cloud, so analysis happens at the edge.",
        "Inference: analysing 5 frames/s per camera = 50K frames/s. Assume an edge GPU runs a small INT8 YOLO at 640 px at ~150 frames/s: ~30 cameras per GPU → ~350 edge GPUs (plan for more headroom).",
        "Storage: 30 days of local recording = 3 Mbps × 86,400 × 30 ≈ 1 TB per camera on site; only events, short clips and metadata go to the cloud.",
      ],
      api: [
        "Edge → cloud: POST /events {camera_id, ts, type, track_id, bbox, confidence, clip_url}; a metadata stream (MQTT or Kafka) of per-track summaries and counts.",
        "Cloud: GET /cameras/{id}/counts?from&to&zone; GET /search?class=vehicle&color=red&from&to; PUT /cameras/{id}/rules {zones, lines, schedules}; POST /edge/{id}/models {version} (staged rollout).",
      ],
      arch: [
        "Cameras (RTSP) → edge box per site: hardware video decode → frame sampling → detector (YOLO-family, INT8 with TensorRT) → multi-object tracker (ByteTrack: Kalman-filter motion + IoU matching, optional appearance features for re-identification) → rule engine (zones, lines, dwell) → events and short clips; local recorder.",
        "Cloud: event ingestion stream → time-series store for counts, object store for clips, metadata index for search, alerting service (dedupe, escalation), dashboards; fleet management (device health, over-the-air model updates); a data loop that samples hard frames for labelling.",
      ],
      flow: [
        "**Decode and sample** each stream to 5–10 frames/s on the edge GPU.",
        "**Detect** objects in each frame.",
        "**Track.** Predict each track's next box with a Kalman filter; match high-confidence detections first, then try low-confidence detections on unmatched tracks (ByteTrack's trick to survive occlusion); start and end tracks.",
        "**Apply rules.** A track crossing a counting line increments the count; a person inside a restricted zone for more than 10 s after hours raises an alert.",
        "**Alert.** Send the event and a 10 s clip; the cloud dedupes and notifies the guard's app within seconds.",
        "**Learn.** Upload low-confidence and novel frames (blurred) for labelling; retrain; roll out to a few sites first.",
      ],
      data: [
        "Public datasets (COCO-style) do not look like your cameras: label frames from your own sites (night, infrared, rain, odd angles); multi-object-tracking labels for tracker evaluation; blur faces and plates in anything stored for training.",
      ],
      model: [
        "A one-stage detector fine-tuned for the deployment; a classical tracker (ByteTrack or SORT family); optional re-identification embeddings for cross-camera search; pose or video models for falls and actions; everything quantized for edge GPUs.",
      ],
      deep: [
        "**Edge vs cloud.** The bandwidth math decides: analyse at the edge, send metadata and clips; the cloud aggregates, searches and retrains.",
        "**Counting depends on tracking.** A good detector with ID switches still double-counts; evaluate tracking (IDF1, HOTA), not only detection.",
        "**Per-camera calibration.** Zones and lines are drawn per camera; when a camera is bumped, detect the scene change and ask for re-calibration.",
        "**Fleet MLOps.** Hundreds of edge devices with different hardware: staged rollouts, version pinning, health heartbeats, rollback.",
        "**Privacy and law.** Avoid face recognition unless clearly lawful (the EU AI Act bans most real-time remote biometric identification in public spaces by police); blur, retention limits, access audits.",
        "**Alert fatigue.** Guards ignore noisy systems: require persistence over several frames, minimum dwell, and optional human confirmation.",
      ],
      serve: [
        "Edge runtime (DeepStream or a TensorRT pipeline) with watchdogs; local alerting keeps working when the internet link is down; cloud stream processing for dashboards.",
      ],
      eval: [
        "Detection mAP on your own site data; tracking MOTA, IDF1 and HOTA; counting error against manual counts; alert precision, recall and time to alert; device uptime and frames per second; drift monitoring (confidence distributions by time of day and weather).",
      ],
      fail: [
        "Edge box offline: buffer events locally, sync later; the site's local alarms still work.",
        "Camera covered, moved or frozen: detect blank, frozen or changed scenes and alert.",
        "Accuracy drops at night: per-condition monitoring and infrared fine-tuning.",
        "Bad model rollout: staged deployment and automatic rollback on health metrics.",
      ],
      trade: [
        "Edge inference (bandwidth, privacy) vs cloud (simpler operations, bigger models); higher frame rate (accuracy for fast objects) vs compute cost; one generic detector vs fine-tuning per site; tracking-by-detection (simple, robust) vs end-to-end video models.",
      ],
      look: [
        "Bandwidth and compute math that drives the edge design.",
        "A detect → track → rules pipeline, with tracking understood (not only detection).",
        "Fleet MLOps, alert precision, and privacy.",
      ],
    },
    wk: ["49", "50", "59"], v: ["kuQVCR8I44M", "lcArnTfpPBM", "PTypu6GqEd4", "MKfyEe1ITeg", "0VdNflU08yA", "SIGFopnCoNQ"], yv: ["OS5qI9YBkfk", "4Q3ut7vqD5o"], yt: "video analytics system design edge YOLO ByteTrack DeepStream" },

  { id: "ml-amazon-go", kind: "ml", grp: "cv", app: "Amazon Go (Just Walk Out)", dom: ["vision", "mlinfra"], sw: ["ecom", "embedded", "dist"], rel: ["ml-video-analytics", "ml-visual-search", "ml-av"],
    t: "Amazon Go: checkout-free shopping with cameras and shelf sensors",
    q: "Design a checkout-free store like Amazon Go: shoppers enter, take items, put some back, and walk out; they get a correct receipt minutes later without scanning anything.",
    var: [
      [["amazon"], "Amazon's own system (first public store 2018): Amazon describes Just Walk Out as computer vision, sensor fusion and deep learning, says it does not use facial recognition, and in 2024 said newer versions use one multi-modal model over all cameras and sensors."],
      [["nvidia"], "Retail AI reference designs (smart checkout, loss prevention) on edge GPUs."],
      [["google", "microsoft"], "Smart carts and shelf cameras built on their cloud vision platforms: the same problems at a smaller scope."],
    ],
    a: {
      req: [
        "Enter with an app code, card or palm; take and put back items; groups can shop on one account; receipt and charge after leaving; disputes handled with evidence.",
        "Non-functional: very high receipt accuracy (wrong charges destroy trust); receipt within minutes is fine; no facial recognition; works when crowded; reasonable hardware cost per store.",
      ],
      scale: [
        "Per store (assume): 150–300 overhead cameras plus weight sensors on every shelf; 50 shoppers at peak.",
        "200 cameras × 15 frames/s = 3,000 frames/s per store → an on-site GPU cluster for latency and bandwidth; the cloud handles hard cases and retraining.",
        "Thousands of products, each with images from many angles and a known weight.",
      ],
      api: [
        "Internal events: entry {session_id, account, gate, ts}; shelf {shelf_id, slot, ts, weight_delta}; vision {track_id, ts, hand_in_shelf, item_candidates}; exit {session_id, ts}.",
        "Output: GET /receipts/{session}; POST /receipts/{id}/dispute {item} → review using the recorded evidence.",
      ],
      arch: [
        "Entry gates bind a shopping session to an account. Overhead cameras → person detection and multi-camera 3D tracking (anonymous 'shopper' tracks, no faces) → pose estimation to see arms and hands reach into shelves → product recognition (what is in the hand) → fusion with shelf weight changes and the planogram (which product should be where) → event reasoning (which shopper took which item) → a virtual cart per session.",
        "At exit: finalize the cart; low-confidence events go to more compute or human review before the receipt is sent.",
      ],
      flow: [
        "**Enter.** Scan at the gate; a session and a person track start.",
        "**Track.** Calibrated cameras keep the person's 3D position and appearance across views.",
        "**Pick.** A hand enters shelf slot 7; the weight sensor drops by 340 g, which matches product X's weight; the vision model sees X in the hand.",
        "**Attribute.** The nearest hand in 3D belongs to shopper track 12: add X to that cart. A put-back reverses it.",
        "**Exit.** Close the session; finalize the cart once every event is confident; charge and send the receipt.",
      ],
      data: [
        "Recorded sessions from test stores with ground-truth carts; product images from many angles; hard cases on purpose (look-alike flavours, crowds, children, groups, items moved to the wrong shelf); synthetic renders of people and shelves to cover rare situations; human annotation of uncertain events also becomes training data.",
      ],
      model: [
        "Person detection and re-identification embeddings (appearance without faces), 3D pose estimation, fine-grained product recognition (metric learning so new products need few images), action recognition (take, put back, hold), and a fusion model that combines camera, weight and planogram evidence.",
      ],
      deep: [
        "**Tracking without faces.** Calibrated cameras, 3D triangulation and appearance features; when two shoppers cross paths, identities can swap, which shows up as items charged to the wrong person.",
        "**Sensor fusion.** Weight alone cannot tell who took the item; vision alone confuses similar packages; together, plus the planogram prior, they are far more certain. Treat each as evidence with its own reliability.",
        "**Confidence and humans.** Charge only when confident; send uncertain events to more compute or human review; the business picks the trade-off between receipt delay and accuracy.",
        "**Store compute.** On-site GPUs because shipping 3,000 frames/s per store to the cloud is too costly; precise time sync across cameras and sensors (PTP) because fusion depends on timestamps.",
        "**Change.** New products need quick onboarding (few-shot embeddings); staff moving products requires planogram updates or automatic detection of the change.",
        "**Cost reality.** Camera-heavy stores are expensive: in 2024 Amazon moved its US Fresh grocery stores to smart carts while keeping Just Walk Out in smaller stores and venues.",
      ],
      serve: [
        "Redundant on-site compute; cloud reprocessing for hard sessions; replay tooling that re-runs any session for disputes and debugging.",
      ],
      eval: [
        "Share of receipts fully correct, item-level precision and recall, dispute rate, time to receipt, share of sessions needing human review, cost per store.",
        "Offline replay of recorded sessions with known carts, and stress tests (crowds, groups, look-alike items).",
      ],
      fail: [
        "Camera fails: a coverage gap; mark the area low-confidence (or close that aisle).",
        "Uplink down: processing continues on site; receipts may be delayed.",
        "Weight sensor drift: calibration checks and alerts.",
        "Ambiguous event: do not charge, or review first; the policy is a business decision.",
      ],
      trade: [
        "More cameras (accuracy) vs cost; shelf sensors + fewer cameras vs vision only; instant receipts vs accurate delayed ones; human review cost vs error rate.",
      ],
      look: [
        "A clean breakdown: tracking, interaction detection, product recognition, attribution.",
        "Sensor fusion reasoning and a confidence policy with a human in the loop.",
        "Edge compute math, privacy (no faces), and an honest view of cost.",
      ],
    },
    wk: ["49", "74"], v: ["kuQVCR8I44M", "PTypu6GqEd4", "L3BTG8ETY_Y", "UqJauYELn6c"], yv: ["S5t6aYhj6pU", "Lu4szyPjIGY"], yt: "Amazon Go Just Walk Out technology how it works computer vision sensor fusion" },

  { id: "ml-med-imaging", kind: "ml", grp: "cv", app: "Medical imaging triage", dom: ["vision", "science"], sw: ["cloud", "security"], rel: ["ml-labeling", "sd-eval"],
    t: "Medical imaging triage: flag urgent scans for radiologists first",
    q: "Design an AI system for a hospital network that reads every head CT and chest X-ray as it is taken and moves suspected emergencies (brain bleeds, collapsed lungs) to the top of the radiologists' worklist, with a heatmap, without ever replacing the radiologist's read.",
    var: [
      [["google", "deepmind"], "Google and DeepMind published studies on diabetic eye screening (2016) and breast cancer screening (2020): expect questions on validation and clinical deployment."],
      [["microsoft", "nvidia"], "Microsoft's Nuance radiology tools and NVIDIA's open-source MONAI framework: the integration and tooling side."],
      [["amazon", "ibm"], "Cloud medical imaging services: storage, de-identification and compliance at scale."],
    ],
    a: {
      req: [
        "Receive every eligible study automatically; flag suspected critical findings within minutes; raise the study's priority in the worklist and notify the on-call radiologist; show a heatmap or outline in the viewer.",
        "Non-functional: high sensitivity at an acceptable false-alarm rate; regulatory clearance (FDA, CE marking); patient privacy (HIPAA, GDPR); audit trail; works across scanner vendors; never fails silently; the radiologist always reads every study.",
      ],
      scale: [
        "Assume 20 hospitals × 1,000 studies a day = 20K studies a day (≈ 0.25/s on average, with peaks). A head CT is ~300–1,000 slices (~200–500 MB); an X-ray ~10–30 MB.",
        "A few GPUs are enough for throughput. The hard parts are integration, reliability, validation and regulation, not QPS.",
      ],
      api: [
        "In: DICOM from scanners or the image archive (PACS), via C-STORE or DICOMweb. Out: DICOM structured reports and secondary captures (heatmaps) back to PACS, and HL7 or FHIR messages to set worklist priority.",
        "Data: results(study_uid, model_version, finding, score, heatmap_ref, ts); an audit log of every study received, processed, skipped (and why) and every result sent.",
      ],
      arch: [
        "An AI gateway inside the hospital network (or a private cloud with a business associate agreement): receives studies → checks eligibility from DICOM tags (body part, protocol, contrast) → de-identifies if data leaves the hospital → preprocesses (CT windowing, resampling, normalization) → model inference (classification + localization or segmentation) → calibrated score and site-specific threshold → results to PACS and the worklist.",
        "Monitoring dashboard; a feedback loop that extracts the final diagnosis from the radiologist's report (NLP) to measure real-world performance per site and scanner.",
      ],
      flow: [
        "**Scan done.** The scanner or PACS forwards the study to the AI gateway.",
        "**Eligible?** Non-contrast head CT → yes; anything else is skipped with a logged reason.",
        "**Infer** (a minute or two).",
        "**Positive above threshold** → mark the study STAT in the worklist and notify the on-call radiologist.",
        "**Read.** The radiologist reads as always (heatmap optional) and writes the report.",
        "**Learn.** Report NLP extracts the true finding; dashboards track sensitivity and positive predictive value per site; clinical QA reviews misses.",
      ],
      data: [
        "Retrospective studies from many hospitals, scanner vendors, protocols and patient groups; labels from report NLP (noisy) for training, and expert annotations with several readers and adjudication for test sets.",
        "Split by patient (never the same patient in train and test); findings are rare (a few percent), so sample positives carefully; approvals from ethics boards and de-identification before research use.",
      ],
      model: [
        "2D or 3D CNNs or ViTs (UNet-style for segmentation), pretrained on natural or medical images (self-supervised); ensembles for robustness; temperature scaling for calibrated probabilities; an input-quality and out-of-distribution check that lets the model abstain.",
      ],
      deep: [
        "**Operating point.** Choose the threshold for sensitivity (say ≥ 95%), then read off specificity and, with real prevalence, the positive predictive value; too many false alarms and radiologists stop trusting the flag.",
        "**Validation and regulation.** Standalone performance on held-out multi-site data, reader studies (radiologists with and without AI), clearance before clinical use; changes after clearance need a plan (the FDA's predetermined change control plans) and post-market monitoring. Most FDA-cleared AI devices are in radiology.",
        "**Distribution shift.** New scanners, protocols, children, implants and artifacts; detect out-of-distribution inputs and abstain instead of guessing.",
        "**Shortcuts and subgroups.** Models can learn the wrong cue (published work showed pneumothorax models relying on chest drains, which appear after treatment); check performance by sex, age, ethnicity, site and scanner, and inspect what drives predictions.",
        "**Fits the workflow.** No extra clicks; results appear in the tools radiologists already use; a documented procedure for AI downtime.",
      ],
      serve: [
        "On-site GPU appliance with a hot standby, or private cloud; a queue with a minutes-level latency target; strict model versioning; complete audit logs.",
      ],
      eval: [
        "AUROC, sensitivity and specificity at the operating point with confidence intervals, PPV at real prevalence, calibration (expected calibration error), subgroup metrics.",
        "In deployment: time from scan to diagnosis for true positives (the real benefit), completeness (every eligible study got a result), drift in positive rate per site and scanner, agreement with final reports.",
      ],
      fail: [
        "AI down: the normal worklist continues; AI only re-orders, it never hides or removes a study.",
        "A study never reached the AI: completeness checks alarm on missing results.",
        "False negative: the radiologist still reads everything; misses are reviewed.",
        "Drift: alert when input statistics or the positive rate change.",
      ],
      trade: [
        "Sensitivity vs alert fatigue; on-site (data stays, more operations) vs cloud; heatmaps (helpful, but not a real explanation); a locked model (simpler regulation) vs continual learning (adapts to drift, needs a change-control plan).",
      ],
      look: [
        "You understand the clinical workflow and design for safe failure.",
        "Metrics that include prevalence (PPV), calibration and subgroups.",
        "A validation and regulatory plan, and a strategy for shift and shortcuts.",
      ],
    },
    wk: ["12", "49", "59"], v: ["3i_xzzNhmM4", "9KvngtchNww", "OE3XNTBy0hA", "AVBv0r9WFF0", "AunotauS5yI"], yt: "medical imaging AI deployment radiology triage PACS integration" },

  { id: "ml-defect", kind: "ml", grp: "cv", app: "Factory defect inspection", dom: ["vision", "ondevice", "mlinfra"], sw: ["embedded"], rel: ["ml-anomaly", "ml-video-analytics", "sw-ota"],
    t: "Factory defect inspection: find rare defects at line speed",
    q: "Design automated visual inspection for a production line that makes 10 parts a second: find scratches, dents, cracks and missing parts, reject bad parts within the line's time budget, and adapt quickly when a new product or a new kind of defect appears.",
    var: [
      [["tesla", "apple"], "Factory and assembly quality: cosmetic and structural defects at high line speeds, tied to root-cause analysis."],
      [["nvidia", "intel", "amd", "qualcomm", "arm"], "Semiconductor inspection: tiny, rare defects in very large wafer and die images."],
      [["google", "microsoft", "amazon"], "Cloud visual-inspection offerings for manufacturers: train in the cloud, run at the edge."],
    ],
    a: {
      req: [
        "Inspect every part; reject bad parts through the line controller (PLC) within ~100 ms; classify the defect type for root-cause analysis; operators review borderline parts; new products set up in days, not months.",
        "Non-functional: very low miss rate (escapes reaching customers are expensive), acceptable false-reject rate (scrap and re-inspection cost), predictable latency, runs at the edge, understandable by operators.",
      ],
      scale: [
        "Per line: 10 parts/s × 4 cameras × 5 MP ≈ 40 images/s ≈ 200 MB/s raw. 20 lines ≈ 4 GB/s: process at the line, keep defects plus a sample of good parts.",
        "Assume a defect rate of 0.5%: 50 defective parts per 10,000, and brand-new defect types are rarer still. Severe class imbalance is the normal state.",
      ],
      api: [
        "Trigger (sensor or encoder) → cameras capture → inspect(images) → {pass | fail, defect_type, score, boxes} → reject signal to the PLC (digital I/O or OPC UA).",
        "Operator station: review queue with confirm or override. MLOps: POST /models/deploy {line, version} (shadow first); POST /samples {image, label}.",
      ],
      arch: [
        "At the line: controlled lighting and industrial cameras triggered by the conveyor encoder → edge GPU or industrial PC → align the image to a reference ('golden') part → regions of interest → models: an anomaly detector trained on good parts only (PatchCore-style memory bank of normal patch features) and a supervised detector or segmenter for known defect classes → decision logic with per-class thresholds → reject actuator.",
        "Plant side: defect images and statistics → review stations → labelled data → retraining in the cloud → validated model → staged deployment back to the line.",
      ],
      flow: [
        "**Trigger.** A part reaches the station; the strobe fires and the cameras capture.",
        "**Align** the images to the reference part.",
        "**Score.** Anomaly map + defect classifier within ~50 ms.",
        "**Act.** Fail → the reject actuator fires exactly when the part reaches it (timed with the encoder).",
        "**Review.** Rejects and a random sample of passes go to operators; they confirm, override, and name new defect types.",
        "**Improve.** Retrain weekly; a new model runs in shadow mode on the live line (decisions logged, not acted on) before it takes over.",
      ],
      data: [
        "Many good parts, few defects: start with anomaly detection on good parts only; add synthetic defects (augmentation, copy-paste, generative models) to train supervised models; write labelling rules with quality engineers (what counts as a defect, and how severe).",
        "Lighting or camera changes shift the data: keep a golden test set per product and re-check after any hardware change.",
      ],
      model: [
        "Anomaly detection (PatchCore, student-teacher or autoencoder methods, benchmarked on MVTec AD) for unknown defects; UNet segmentation or YOLO detection for known classes; small quantized backbones (ResNet, EfficientNet, MobileNet); classical vision (template matching, edge measurement) for dimensions.",
      ],
      deep: [
        "**Thresholds from costs.** A missed defect that reaches a customer costs far more than a false reject: set thresholds per defect class to hit a target escape rate, with a middle band that goes to human review.",
        "**Imaging before models.** Lighting (diffuse, dark-field for scratches), polarizers, resolution (the smallest defect should cover several pixels), short exposure or strobes against motion blur. Fixing the optics often beats a bigger model.",
        "**New products and defects.** Anomaly models trained on good parts can be ready in hours; transfer learning and few-shot methods for named defects.",
        "**Drift.** Dirty lenses, ageing lights, a new material supplier: monitor image statistics and the anomaly scores of passing parts.",
        "**Real-time guarantees.** No cloud in the decision loop; a watchdog: if the model does not answer in time, divert the part to manual inspection (fail safe).",
      ],
      serve: [
        "Edge GPU per line, containerized and versioned models, offline operation, training in the cloud.",
      ],
      eval: [
        "Escape rate (recall on defects) and false-reject rate per defect class on held-out labelled sets; pixel-level AUROC or PRO for anomaly localization.",
        "On the line: first-pass yield, scrap cost, manual re-inspection load; shadow-mode comparison with human inspectors; drift dashboards.",
      ],
      fail: [
        "Camera or light failure: image-quality checks (brightness, focus) stop the line or divert parts.",
        "Model timeout: divert to manual inspection.",
        "New defect type: the anomaly model catches the unknown; operators label it.",
        "False-reject spike after a supplier change: alert; adjust thresholds only with quality-engineering sign-off.",
      ],
      trade: [
        "Anomaly detection (finds the unknown, less precise) vs supervised models (precise, needs labels); edge vs cloud; higher resolution (smaller defects) vs throughput; automatic reject vs human review.",
      ],
      look: [
        "Thresholds set from business costs, and imaging physics taken seriously.",
        "Imbalance and unknown defects handled, with deterministic real-time integration.",
        "A data feedback loop and shadow deployment before go-live.",
      ],
    },
    wk: ["12", "49", "59"], v: ["r73fsl1G44Q", "9KvngtchNww", "kuQVCR8I44M", "Wb61KRyNViI", "0VdNflU08yA"], yv: ["zMWBhBm0gSU"], yt: "visual inspection anomaly detection PatchCore manufacturing deep learning" },

  { id: "ml-ar-lenses", kind: "ml", grp: "cv", app: "Snapchat AR lenses", dom: ["vision", "ondevice", "gen"], sw: ["mobile", "gpu"], rel: ["ml-ondevice", "ml-genmedia", "ml-faceid"],
    t: "AR lenses: real-time face tracking and effects on any phone",
    q: "Design real-time camera effects like Snapchat Lenses: track faces and bodies, segment people, hair and sky, and render 3D effects at 30–60 frames per second on cheap and expensive phones, with models small enough to download, plus a platform for outside creators.",
    var: [
      [["snap"], "Snapchat Lenses: Lens Studio for creators and SnapML so creators can bring their own models; Snap reports hundreds of millions of daily AR users."],
      [["meta"], "Instagram and Facebook camera effects and Ray-Ban Meta glasses: the same on-device tracking with an even tighter power budget on glasses."],
      [["apple", "google"], "ARKit and ARCore face and body tracking; Google's open-source MediaPipe (BlazeFace detector, 468-point Face Mesh)."],
      [["bytedance"], "TikTok effects (Effect House): same stack, tied to the video editor."],
    ],
    a: {
      req: [
        "Face detection, landmarks and a dense face mesh; body and hand tracking; segmentation (person, hair, sky); 3D effects anchored to the face or the world; stylized and generative effects.",
        "Non-functional: 30–60 fps on mid- and low-end phones (≤ 33 ms per frame at 30 fps for everything, including rendering), smooth (no jitter), small downloads, low battery and heat, all processing on the device (no face data uploaded).",
      ],
      scale: [
        "Hundreds of millions of daily users, each running the models on their own phone: per-frame inference costs no server money but is limited by phone hardware.",
        "Servers handle the lens catalog: assume a lens bundle of 1–10 MB served from a CDN, lens ranking for the carousel, creator uploads and moderation.",
        "Device spread: thousands of phone models with very different GPUs and neural engines.",
      ],
      api: [
        "Client: GET /lenses/carousel → ranked lens ids; GET /lenses/{id}/bundle (CDN, versioned: models, scripts, textures).",
        "Creators: POST /lenses (upload a bundle) → automated performance and policy checks → review → publish.",
        "On device: camera frame → ML graph (MediaPipe-style) → renderer.",
      ],
      arch: [
        "Per frame on device: camera → GPU preprocessing (resize, rotate) → face detector (only every N frames, or when tracking is lost) → landmark and mesh model on the face crop (the crop comes from the previous frame's landmarks, so it is cheap) → segmentation model (low resolution, upsampled with an edge-aware filter) → effect logic (scripts) → GPU renderer → screen.",
        "Work is scheduled across CPU, GPU and neural engine; model formats per platform (TFLite, Core ML); quality tiers per device class. Server side: lens store, CDN, creator tools, moderation, analytics, lens ranking.",
      ],
      flow: [
        "**Open the camera.** Bundles for the top lenses in the carousel are already prefetched.",
        "**Pick a lens.** Load the bundle from cache and warm up its models.",
        "**Each frame.** Track the face (re-detect every ~10 frames or after loss) → 468-point mesh → segmentation if the lens needs it → render the effect anchored to the mesh, smoothed over time (One Euro filter).",
        "**Adapt.** If the frame takes longer than its budget, lower the input resolution or run segmentation every other frame.",
        "**Capture** a photo or video with the effect.",
      ],
      data: [
        "Face landmark and mesh data across skin tones, ages, lighting, glasses and hands in front of faces; synthetic rendered faces for dense labels; segmentation masks; video clips to train and test temporal stability; fairness checks across groups.",
      ],
      model: [
        "Tiny detectors (BlazeFace-style), landmark regression networks, small UNet or DeepLab-lite segmenters, distilled few-step generative models for stylization; INT8 or FP16 quantization, pruning and distillation from big teacher models.",
      ],
      deep: [
        "**Frame budget.** At 30 fps everything shares 33 ms: for example face mesh ~3–5 ms, segmentation ~5–8 ms, rendering ~10 ms. Pipelining (inference on frame t while rendering t−1) raises throughput but adds a frame of latency.",
        "**Stability.** Jitter ruins effects: smoothing filters, tracking from the previous frame's crop, temporal consistency losses for segmentation.",
        "**Device fragmentation.** Benchmark devices into tiers and ship model variants per tier; GPU delegate with a CPU fallback; watch for thermal throttling during long sessions.",
        "**Download size.** Shared base models inside the app, small per-lens add-ons downloaded on demand.",
        "**Generative effects.** Full diffusion per frame is too slow on phones: use few-step distilled models on device, or server-side generation for photos (seconds of latency), with safety filters.",
        "**Creator platform.** Outside creators upload their own models (SnapML), so enforce performance limits, sandbox scripts and review content.",
      ],
      serve: [
        "CDN for bundles, lens ranking (a recommender), per-device telemetry of frame times, crashes and battery.",
      ],
      eval: [
        "Landmark error (normalized mean error), segmentation IoU, a temporal jitter metric; frames per second, latency and crash rate per device tier; battery drain; fairness across skin tones and lighting.",
        "Online: lens engagement and shares; model updates A/B tested per device tier.",
      ],
      fail: [
        "Low-end phone misses the frame rate: lower quality or turn segmentation off.",
        "Tracking lost (fast motion): re-detect.",
        "Model fails to load: show a fallback lens.",
        "Phone heats up: reduce frame rate.",
        "A lens crashes on some devices: kill switch per lens and device.",
      ],
      trade: [
        "Model accuracy vs latency and battery; on-device (private, free per frame) vs server (bigger models, network latency); one model for all phones vs variants per tier; pipelining (throughput) vs latency.",
      ],
      look: [
        "A frame-time budget, and mobile efficiency techniques (quantization, distillation, tracking from the last crop).",
        "A device-fragmentation strategy and temporal stability.",
        "On-device privacy, and the platform risks of outside creators.",
      ],
    },
    wk: ["12", "39", "49", "50"], v: ["Wb61KRyNViI", "JIPaWplqj_A", "0VdNflU08yA", "9KvngtchNww", "SVs-naO2KEA"], yt: "Snapchat lenses AR real-time face tracking on-device ML MediaPipe" }
);
