import { BookEditor } from "@/component/BookEditor";
import { PageTitle } from "@/component/ui";
import { authorPage } from "@/lib/authorPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Publish a book" };

export default async function NewAuthorBookPage() {
  const { profile } = await authorPage("/author/books/new");
  return (
    <div className="dash-in">
      <PageTitle title="Publish a book" text="Upload your PDF and set a price. Our team reviews every book, usually within a day." />
      <BookEditor mode="author" commissionPercent={profile.commissionBps / 100} penName={profile.penName} />
    </div>
  );
}
