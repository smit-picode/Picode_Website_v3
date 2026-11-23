import { permanentRedirect } from "next/navigation";

/** /blogs → /blog */
export default function BlogsAlias() {
  permanentRedirect("/blog");
}
