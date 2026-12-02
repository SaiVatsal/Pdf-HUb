import Link from "next/link";
export default function Missing() {
  return (
    <div className="wrap">
      <h1>Page not found</h1>
      <Link className="textlink" href="/tools">
        Browse available tools
      </Link>
    </div>
  );
}
