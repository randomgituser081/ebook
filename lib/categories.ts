// Shelf categories, shared by the store filters and the book forms (safe in client code).
export const CATEGORIES = [
  "Business",
  "Technology",
  "Personal growth",
  "Finance",
  "Marketing",
  "Leadership",
  "Health",
  "Faith",
  "Fiction",
  "Education",
  "Law",
  "Other",
] as const;

export type BookStatus = "draft" | "pending" | "approved" | "rejected";

export const BOOK_STATUS_LABEL: Record<BookStatus, string> = {
  draft: "Draft",
  pending: "In review",
  approved: "Approved",
  rejected: "Changes needed",
};
