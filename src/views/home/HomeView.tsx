import { AccountListWithDrawer } from "./AccountListWithDrawer";

export const HomeView = () => (
  <div className="flex flex-col block-full">
    <div className="flex flex-1 min-block-1">
      <div className="me-3 flex flex-1 flex-col pbe-3">
        <div className="flex-1 overflow-hidden rounded-lg">
          <AccountListWithDrawer />
        </div>
      </div>
    </div>
  </div>
);
