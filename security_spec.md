# Firestore Security Specification - Tiệm Nhà Mị

## 1. Data Invariants
- An `InventoryItem` must belong to a valid `Product`.
- A `RentalOrder` must have a valid `Customer` (relational sync).
- Price and Deposit fields must always be non-negative.
- Status fields must follow predefined enums.
- Timestamps for creation and update must be server-controlled.

## 2. The "Dirty Dozen" Payloads (Denial Tests)
1. **Identity Spoofing**: Attempt to create an order with `staffName` set to someone else or `request.auth.uid` injected where it doesn't belong.
2. **Price Poisoning**: Create a product with `rentalPrice: -100000`.
3. **State Shortcutting**: Update an order status directly to 'Hoàn tất' without going through intermediate states (e.g., from 'Mới tạo').
4. **ID Poisoning**: Attempt to create a document with a 2KB ID string containing injection characters.
5. **PII Leak**: An unauthenticated user attempts to list all customers.
6. **Orphaned Write**: Create an inventory item for a `productId` that does not exist.
7. **Resource Exhaustion**: Send an array of 5000 images in a product creation payload.
8. **Shadow Field Injection**: Add `isAdmin: true` to a user's own profile.
9. **Update Gap**: Modify the `rentalPrice` of an existing product without proper permissions or validation.
10. **Query Scraping**: Attempt to list orders without providing a `userId` filter (if applicable).
11. **Timestamp Spoofing**: Provide a `createdAt` date from the past in a create payload.
12. **Status Lock Break**: Attempt to update a 'Hoàn tất' order.

## 3. Test Runner Concept
The `firestore.rules.test.ts` will verify (using `@firebase/rules-unit-testing` or similar logic in spirit) that:
- `get` on a customer by a non-owner/staff is denied.
- `create` of a product with negative price is denied.
- `update` of immutable fields like `createdAt` is denied.
- `list` of orders without auth is denied.
