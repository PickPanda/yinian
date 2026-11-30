import { SidebarFooter } from "./SidebarFooter";
import { SidebarNav } from "./SidebarNav";
import { wrapper } from "./style";

export function Sidebar() {
  return (
    <aside className={wrapper({ hidden: false })}>
      <SidebarNav />
      <SidebarFooter />
    </aside>
  );
}
