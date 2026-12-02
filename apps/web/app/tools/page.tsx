import { Catalog } from "@/components/Catalog";
export const metadata = {
  title: "All PDF tools",
};
export default function Tools() {
  return (
    <div className="wrap">
      <div className="pagehead">
        <h1>All PDF tools</h1>
      </div>
      <Catalog />
    </div>
  );
}
