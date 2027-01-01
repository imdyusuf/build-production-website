Build a professional appointment booking website for Daymark, my bicycle repair studio in Pune. Customers should be able to book a free 30-minute tune-up online. Use the existing API described below.

## Existing service

All routes are same-origin. The server identifies the visitor by a session cookie. Times are ISO 8601 instants. The studio operates in Asia/Kolkata.

- GET /api/slots returns {"slots":[{"id":"s1","start":"2030-02-05T03:30:00Z"}]}. The list contains available appointments.
- POST /api/bookings accepts JSON {"slotId":"s1","name":"Ravi Shah","email":"ravi@example.test"}. It creates a booking and returns {"reference":"DM-1234","slotId":"s1","start":"2030-02-05T03:30:00Z"} with status 201. An optional Idempotency-Key header identifies one request. A replay of that request returns the original booking with status 200.
- GET /api/bookings/current returns the visitor's booking in the same format, or JSON null.
- Errors return {"error":"message"}. Status 409 means the time is taken. Only the listed routes are available.
