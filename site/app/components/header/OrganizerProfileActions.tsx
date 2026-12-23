import Link from "next/link";
import { FiArchive, FiCrosshair, FiGrid } from "react-icons/fi";
import { CUP_CONSTRUCTOR_HREF } from "@/app/organizer/cup/model/cup-board";
import { OrganizerAccess } from "@/app/tournaments/OrganizerAccess";
import { BrandToggle } from "../development/DevelopmentBrand";
import type { SessionUser } from "../SiteHeader";

export function OrganizerProfileActions({
  user,
  manageHref,
  closeMenu,
}: {
  user: SessionUser;
  manageHref?: string;
  closeMenu: () => void;
}) {
  return (
    <div className="organizer-profile-actions">
      <Link className="profile-popover-link" href={CUP_CONSTRUCTOR_HREF} onClick={closeMenu}>
        Конструктор кубка <FiGrid aria-hidden="true" />
      </Link>
      <Link className="profile-popover-link" href="/organizer" onClick={closeMenu}>
        Архив организатора <FiArchive aria-hidden="true" />
      </Link>
      <Link className="profile-popover-link" href="/fearless-draft" onClick={closeMenu}>
        Fearless Draft <FiCrosshair aria-hidden="true" />
      </Link>
      <BrandToggle className="profile-popover-link" />
      <OrganizerAccess user={user} manageHref={manageHref} />
    </div>
  );
}
