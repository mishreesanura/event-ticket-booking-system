# Eventora architecture

The React/Vite frontend stores the short-lived JWT in session storage and calls the Express REST API through `VITE_API_BASE_URL`. Public event discovery works without a session; booking history, ticket booking, and admin actions require JWTs. The backend validates input with Zod, applies role checks, and persists User, Event, and Booking documents through Mongoose.

```mermaid
flowchart LR
 Browser[React SPA] -->|HTTPS JSON + JWT| API[Express API]
 API --> Auth[JWT and bcrypt]
 API --> Mongo[(MongoDB Atlas)]
 API --> Rules[Booking rules]
```

Booking uses a MongoDB transaction. A conditional seat decrement requiring sufficient inventory and the booking document commit together. Cancellation changes a confirmed booking to cancelled and restores its ticket count in the same transaction. Events are archived with `isArchived`, preserving historical booking references. Prices are copied to `ticketPriceAtBooking` and `totalPrice`.
