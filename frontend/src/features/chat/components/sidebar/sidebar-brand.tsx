import { paths } from "@/app/constants";
import { Link } from "react-router";

export function SidebarBrand() {
  return (
    <Link
      to={paths.home}
      className="font-heading text-xl font-bold leading-7 text-foreground"
    >
      Chats
    </Link>
  );
}
