# Order flow

1. Customer selects cakes and quantities.
2. Basket state is stored in the browser for continuity across navigation.
3. Customer enters name, phone, email, Friday delivery date, address, payment preference, and optional note.
4. `POST /api/orders` validates every field and recalculates pricing from the server catalogue.
5. A serializable PostgreSQL transaction checks the aggregate cake quantity for that Friday and persists the order only if capacity remains.
6. API returns a unique human-readable reference and a WhatsApp URL containing the full order summary.
7. Optional Resend email sends a customer confirmation.
8. Admin reviews and updates order status at `/admin`.

The weekly limit counts cakes, not customers or order records. A customer ordering 3 cakes consumes 3 of the 20 weekly cakes.
