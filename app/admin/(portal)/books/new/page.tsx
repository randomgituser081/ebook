import { BookEditor } from "@/component/BookEditor";
import { PageTitle } from "@/component/ui";

export default function AdminNewBook() {
  return (
    <div className="dash-in">
      <PageTitle title="Add a Maekandex book" text="Books added here belong to Maekandex (100% of sales) and go on sale straight away." />
      <BookEditor mode="admin" />
    </div>
  );
}
