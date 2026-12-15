import { type Contact, mockImplicitContact } from "@amami/core";
import { type AmamiStore, contactsActions, makeStore, networksActions } from "@amami/state";
import { GHOSTNET, mockContractAddress, mockImplicitAddress } from "@amami/tezos";

import { AddressBookView } from "./AddressBookView";
import { render, screen, userEvent, waitFor, within } from "../../mocks/testUtils";
import { ObjktLogosContext } from "../../providers/ObjktLogosProvider";

const contact1 = mockImplicitContact(1);
const contact2 = mockImplicitContact(2);
const contact3 = mockImplicitContact(3);

const contacts: Record<string, Contact> = {
  [contact3["pkh"]]: contact3,
  [contact2["pkh"]]: contact2,
  [contact1["pkh"]]: contact1,
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("AddressBookView", () => {
  it("renders the add contact icon at 18px", () => {
    render(<AddressBookView />, { store });

    const icon = screen.getByRole("button", { name: "Add contact" }).querySelector("svg");

    expect(icon).toHaveAttribute("width", "18px");
    expect(icon).toHaveAttribute("height", "18px");
  });

  it("adds a new contact and displays it", async () => {
    const user = userEvent.setup();
    const newAddress = mockImplicitAddress(5).pkh;
    render(<AddressBookView />, { store });

    await user.click(screen.getByRole("button", { name: "Add contact" }));
    await user.type(screen.getByLabelText("Name"), "New contact");
    await user.type(screen.getByLabelText("Address"), newAddress);
    await user.tab();
    await waitFor(() => expect(screen.getByTestId("confirmation-button")).toBeEnabled());
    await user.click(screen.getByTestId("confirmation-button"));

    await waitFor(() =>
      expect(store.getState().contacts).toEqual({
        [newAddress]: { name: "New contact", pkh: newAddress },
      })
    );
    const nameCell = screen.getByTestId("contact-row-name");
    expect(nameCell).toHaveTextContent("New contact");
    expect(within(nameCell).getByTestId("identicon")).toHaveStyle({
      width: "30px",
      height: "30px",
    });
    const copyIcon = screen.getByTestId("contact-row-pkh").querySelector("svg");
    expect(copyIcon).toHaveAttribute("width", "16");
    expect(copyIcon).toHaveAttribute("height", "16");
    expect(screen.getByTestId("contact-row").getAttribute("style")).toContain("radial-gradient");
  });

  describe("with contacts", () => {
    beforeEach(() =>
      Object.values(contacts).forEach(contact => store.dispatch(contactsActions.upsert(contact)))
    );

    it("hides empty state message", () => {
      render(<AddressBookView />, { store });

      expect(screen.queryByTestId("empty-state-message")).not.toBeInTheDocument();
    });

    it("displays all sorted implicit contacts", () => {
      render(<AddressBookView />, { store });

      expect(screen.getAllByTestId("contact-row")).toHaveLength(3);
      expect(screen.getAllByTestId("identicon")).toHaveLength(3);
      const names = screen.getAllByTestId("contact-row-name");
      const pkhs = screen.getAllByTestId("contact-row-pkh");
      expect(names[0]).toHaveTextContent(contact1["name"]);
      expect(pkhs[0]).toHaveTextContent(contact1["pkh"]);
      expect(names[1]).toHaveTextContent(contact2["name"]);
      expect(pkhs[1]).toHaveTextContent(contact2["pkh"]);
      expect(names[2]).toHaveTextContent(contact3["name"]);
      expect(pkhs[2]).toHaveTextContent(contact3["pkh"]);
    });

    it("uses the objkt profile logo when available", () => {
      const logo = "https://assets.objkt.media/file/assets-004/h/tz1/logo";

      render(
        <ObjktLogosContext.Provider value={{ [contact1.pkh]: logo }}>
          <AddressBookView />
        </ObjktLogosContext.Provider>,
        { store }
      );

      const row = screen.getAllByTestId("contact-row")[0];
      expect(within(row).getByTestId("identicon")).toHaveAttribute("src", logo);
    });

    it("displays sorted contract contacts for every network", () => {
      const contractPkh1 = mockContractAddress(0).pkh;
      const contractPkh2 = mockContractAddress(1).pkh;
      const contractPkh3 = mockContractAddress(2).pkh;

      store.dispatch(networksActions.setCurrent(GHOSTNET));
      store.dispatch(contactsActions.reset());
      store.dispatch(contactsActions.upsert({ name: "Label 2", pkh: contractPkh1 }));
      store.dispatch(contactsActions.upsert({ name: "Label 1", pkh: contractPkh2 }));
      store.dispatch(contactsActions.upsert({ name: "Label 0", pkh: contractPkh3 }));

      render(<AddressBookView />, { store });

      expect(screen.getAllByTestId("contact-row")).toHaveLength(3);
      const names = screen.getAllByTestId("contact-row-name");
      const pkhs = screen.getAllByTestId("contact-row-pkh");

      expect(names[0]).toHaveTextContent("Label 0");
      expect(pkhs[0]).toHaveTextContent(contractPkh3);
      expect(names[1]).toHaveTextContent("Label 1");
      expect(pkhs[1]).toHaveTextContent(contractPkh2);
      expect(names[2]).toHaveTextContent("Label 2");
      expect(pkhs[2]).toHaveTextContent(contractPkh1);
    });
  });
});
